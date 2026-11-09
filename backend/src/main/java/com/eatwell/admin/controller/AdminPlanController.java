package com.eatwell.admin.controller;

import com.eatwell.admin.service.AdminSessionService;
import com.eatwell.mealrecommendation.model.WeeklyPlan;
import com.eatwell.mealrecommendation.repository.WeeklyPlanRepository;
import com.eatwell.usermanagement.model.User;
import com.eatwell.usermanagement.repository.UserRepository;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin/plans")
public class AdminPlanController {
    private final AdminSessionService sessions;
    private final WeeklyPlanRepository plans;
    private final UserRepository users;

    public AdminPlanController(AdminSessionService sessions, WeeklyPlanRepository plans, UserRepository users) {
        this.sessions = sessions;
        this.plans = plans;
        this.users = users;
    }

    @GetMapping
    public List<AdminPlanOverview> list(@RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        Map<String, User> usersById = users.findAll().stream()
                .collect(Collectors.toMap(User::getId, Function.identity(), (first, ignored) -> first));
        return plans.findAll().stream()
                .sorted(Comparator.comparing(WeeklyPlan::getCreatedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .map(plan -> {
                    User user = usersById.get(plan.getUserId());
                    return new AdminPlanOverview(plan.getId(), plan.getUserId(),
                            user == null ? null : user.getName(), user == null ? null : user.getEmail(),
                            plan.getCreatedAt(), plan.getTargetCalories(), plan.getDietType(),
                            plan.getDietaryPreferences(), plan.getAllergies(), plan.getPlan());
                })
                .toList();
    }

    public record AdminPlanOverview(String id, String userId, String userName, String userEmail,
                                    Instant createdAt, int targetCalories, String dietType,
                                    List<String> dietaryPreferences, List<String> allergies,
                                    com.eatwell.mealrecommendation.model.PlanResponse plan) {}
}
