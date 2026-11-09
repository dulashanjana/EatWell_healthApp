package com.eatwell.admin.controller;

import com.eatwell.admin.service.AdminSessionService;
import com.eatwell.mealrecommendation.model.PlanResponse;
import com.eatwell.mealrecommendation.model.WeeklyPlan;
import com.eatwell.mealrecommendation.repository.WeeklyPlanRepository;
import com.eatwell.nutritiontracking.model.TrackingEntry;
import com.eatwell.nutritiontracking.repository.TrackingRepository;
import com.eatwell.nutritiontracking.service.TrackingService;
import com.eatwell.usermanagement.model.User;
import com.eatwell.usermanagement.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.DayOfWeek;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin/tracking")
public class AdminTrackingController {
    private final AdminSessionService sessions;
    private final TrackingService tracking;
    private final TrackingRepository trackingEntries;
    private final UserRepository users;
    private final WeeklyPlanRepository weeklyPlans;

    public AdminTrackingController(AdminSessionService sessions, TrackingService tracking,
                                   TrackingRepository trackingEntries, UserRepository users,
                                   WeeklyPlanRepository weeklyPlans) {
        this.sessions = sessions;
        this.tracking = tracking;
        this.trackingEntries = trackingEntries;
        this.users = users;
        this.weeklyPlans = weeklyPlans;
    }

    @GetMapping
    public List<AdminTrackingEntry> list(@RequestParam(required = false) LocalDate date,
                                         @RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        Map<String, User> usersById = users.findAll().stream()
                .collect(Collectors.toMap(User::getId, Function.identity(), (first, ignored) -> first));
        return tracking.listAll(date).stream().map(entry -> {
            User user = usersById.get(entry.getUserId());
            return AdminTrackingEntry.from(entry, user);
        }).toList();
    }

    @GetMapping("/adherence")
    public AdherenceOverview adherence(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        LocalDate today = LocalDate.now();
        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate weekEnd = weekStart.plusDays(6);
        List<User> registeredUsers = users.findAll();
        List<String> userIds = registeredUsers.stream().map(User::getId).toList();
        if (userIds.isEmpty()) {
            return new AdherenceOverview(weekStart, weekEnd, today, List.of());
        }

        Map<String, WeeklyPlan> latestPlans = new HashMap<>();
        weeklyPlans.findByUserIdInOrderByCreatedAtDesc(userIds).forEach(plan ->
                latestPlans.putIfAbsent(plan.getUserId(), plan));
        Map<String, List<TrackingEntry>> entriesByUser = trackingEntries
                .findByDateBetweenOrderByDateAsc(weekStart, weekEnd).stream()
                .filter(entry -> entry.getUserId() != null)
                .collect(Collectors.groupingBy(TrackingEntry::getUserId));

        List<UserAdherence> summaries = registeredUsers.stream()
                .map(user -> buildUserAdherence(user, latestPlans.get(user.getId()),
                        entriesByUser.getOrDefault(user.getId(), List.of()), weekStart, today))
                .toList();
        return new AdherenceOverview(weekStart, weekEnd, today, summaries);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id,
                       @RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        tracking.delete(id);
    }

    private UserAdherence buildUserAdherence(User user, WeeklyPlan weeklyPlan, List<TrackingEntry> entries,
                                             LocalDate weekStart, LocalDate today) {
        PlanResponse plan = weeklyPlan == null ? null : weeklyPlan.getPlan();
        int targetCalories = weeklyPlan == null ? 0 : weeklyPlan.getTargetCalories();
        if (targetCalories <= 0 && plan != null) targetCalories = plan.targetCalories();
        MacroTargets targets = macroTargets(targetCalories);
        List<DayAdherence> days = new ArrayList<>(7);
        int scheduledMeals = 0;
        int loggedMeals = 0;

        for (int offset = 0; offset < 7; offset++) {
            LocalDate date = weekStart.plusDays(offset);
            List<PlanResponse.PlannedMeal> scheduled = scheduledMealsForDate(plan, date);
            List<TrackingEntry> loggedOnDate = entries.stream()
                    .filter(entry -> date.equals(entry.getDate()))
                    .toList();
            Set<String> matchedEntryIds = new HashSet<>();
            List<MealAdherence> meals = scheduled.stream().map(meal -> {
                TrackingEntry matched = loggedOnDate.stream()
                        .filter(entry -> !matchedEntryIds.contains(entry.getId()))
                        .filter(entry -> matchesMeal(entry, meal))
                        .findFirst().orElse(null);
                if (matched != null) matchedEntryIds.add(matched.getId());
                return new MealAdherence(meal.mealType(), meal.title(),
                        matched == null ? null : matched.getId(),
                        matched != null,
                        matched == null && !date.isAfter(today),
                        meal.calories());
            }).toList();
            int dayScheduled = scheduled.size();
            int dayLogged = (int) meals.stream().filter(MealAdherence::logged).count();
            int dayMissed = (int) meals.stream().filter(MealAdherence::missed).count();
            scheduledMeals += dayScheduled;
            loggedMeals += dayLogged;

            List<TrackingEntry> dayEntries = loggedOnDate;
            NutritionTotals consumed = nutritionTotals(dayEntries);
            days.add(new DayAdherence(date, date.getDayOfWeek().toString(), dayScheduled, dayLogged,
                    dayMissed, consumed.calories(), targetCalories,
                    percentage(consumed.calories(), targetCalories),
                    consumed.protein(), targets.protein(), consumed.carbs(), targets.carbs(),
                    consumed.fat(), targets.fat(), meals));
        }

        double todayCalories = entries.stream()
                .filter(entry -> today.equals(entry.getDate()))
                .mapToDouble(TrackingEntry::getCalories).sum();
        return new UserAdherence(user.getId(), user.getName(), user.getEmail(), targetCalories,
                todayCalories, percentage(todayCalories, targetCalories), scheduledMeals, loggedMeals,
                scheduledMeals == 0 ? 0 : (int) Math.round(loggedMeals * 100.0 / scheduledMeals), days);
    }

    private List<PlanResponse.PlannedMeal> scheduledMealsForDate(PlanResponse plan, LocalDate date) {
        if (plan == null || plan.days() == null) return List.of();
        int dayNumber = date.getDayOfWeek().getValue();
        return plan.days().stream()
                .filter(day -> day.day() == dayNumber)
                .findFirst()
                .map(PlanResponse.Day::meals)
                .orElse(List.of());
    }

    private boolean matchesMeal(TrackingEntry entry, PlanResponse.PlannedMeal meal) {
        if (entry.getRecipeId() != null && meal.id() != null
                && entry.getRecipeId().trim().equals(meal.id())) return true;
        return normalize(entry.getFood()).equals(normalize(meal.title()))
                && normalizeMealType(entry.getMeal()).equals(normalizeMealType(meal.mealType()));
    }

    private String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizeMealType(String value) {
        String normalized = normalize(value);
        return normalized.equals("snacks") ? "snack" : normalized;
    }

    private NutritionTotals nutritionTotals(List<TrackingEntry> entries) {
        return entries.stream().reduce(new NutritionTotals(0, 0, 0, 0),
                (total, entry) -> new NutritionTotals(
                        total.calories() + entry.getCalories(),
                        total.protein() + entry.getProtein(),
                        total.carbs() + entry.getCarbs(),
                        total.fat() + entry.getFat()),
                (left, right) -> new NutritionTotals(
                        left.calories() + right.calories(), left.protein() + right.protein(),
                        left.carbs() + right.carbs(), left.fat() + right.fat()));
    }

    private MacroTargets macroTargets(int calories) {
        return new MacroTargets(Math.round(calories * .3 / 4),
                Math.round(calories * .4 / 4), Math.round(calories * .3 / 9));
    }

    private int percentage(double consumed, int target) {
        return target <= 0 ? 0 : (int) Math.round(consumed * 100 / target);
    }

    public record AdminTrackingEntry(String id, LocalDate date, String meal, String food,
                                     double calories, double protein, double carbs, double fat,
                                     String userId, String userName, String userEmail) {
        static AdminTrackingEntry from(TrackingEntry entry, User user) {
            return new AdminTrackingEntry(entry.getId(), entry.getDate(), entry.getMeal(), entry.getFood(),
                    entry.getCalories(), entry.getProtein(), entry.getCarbs(), entry.getFat(),
                    entry.getUserId(), user == null ? null : user.getName(), user == null ? null : user.getEmail());
        }
    }

    public record AdherenceOverview(LocalDate weekStart, LocalDate weekEnd, LocalDate today,
                                    List<UserAdherence> users) {}
    public record UserAdherence(String userId, String userName, String userEmail, int calorieTarget,
                                double caloriesConsumedToday, int calorieGoalPercentage,
                                int scheduledMeals, int loggedMeals, int adherencePercentage,
                                List<DayAdherence> days) {}
    public record DayAdherence(LocalDate date, String dayName, int scheduledMeals, int loggedMeals,
                               int missedMeals, double caloriesConsumed, int calorieTarget,
                               int calorieGoalPercentage, double proteinConsumed, long proteinTarget,
                               double carbsConsumed, long carbsTarget, double fatConsumed, long fatTarget,
                               List<MealAdherence> meals) {}
    public record MealAdherence(String mealType, String title, String trackingEntryId, boolean logged,
                                boolean missed, int scheduledCalories) {}
    private record NutritionTotals(double calories, double protein, double carbs, double fat) {}
    private record MacroTargets(long protein, long carbs, long fat) {}
}
