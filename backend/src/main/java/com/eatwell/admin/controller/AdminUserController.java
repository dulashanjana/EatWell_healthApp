package com.eatwell.admin.controller;

import com.eatwell.admin.service.AdminSessionService;
import com.eatwell.mealrecommendation.model.QuizRequest;
import com.eatwell.mealrecommendation.model.WeeklyPlan;
import com.eatwell.mealrecommendation.repository.WeeklyPlanRepository;
import com.eatwell.usermanagement.model.User;
import com.eatwell.usermanagement.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {
    private final AdminSessionService sessions;
    private final UserService users;
    private final WeeklyPlanRepository weeklyPlans;

    public AdminUserController(AdminSessionService sessions, UserService users, WeeklyPlanRepository weeklyPlans) {
        this.sessions = sessions;
        this.users = users;
        this.weeklyPlans = weeklyPlans;
    }

    @GetMapping
    public List<AdminUser> list(@RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        List<User> registeredUsers = users.listForAdmin();
        List<String> userIds = registeredUsers.stream().map(User::getId).toList();
        Map<String, WeeklyPlan> latestPlansByUser = new HashMap<>();
        weeklyPlans.findByUserIdInOrderByCreatedAtDesc(userIds).forEach(plan ->
                latestPlansByUser.putIfAbsent(plan.getUserId(), plan));
        return registeredUsers.stream()
                .map(user -> AdminUser.from(user, latestPlansByUser.get(user.getId())))
                .toList();
    }

    @GetMapping("/{id}")
    public AdminUser get(@PathVariable String id,
                         @RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        User user = users.findForAdmin(id);
        WeeklyPlan latestPlan = weeklyPlans.findFirstByUserIdOrderByCreatedAtDesc(id).orElse(null);
        return AdminUser.from(user, latestPlan);
    }

    @PutMapping("/{id}/status")
    public AdminUser setStatus(@PathVariable String id, @RequestBody ActiveRequest request,
                               @RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        if (request == null || request.active() == null) {
            throw new IllegalArgumentException("Active status is required.");
        }
        User updatedUser = users.setActiveForAdmin(id, request.active());
        WeeklyPlan latestPlan = weeklyPlans.findFirstByUserIdOrderByCreatedAtDesc(id).orElse(null);
        return AdminUser.from(updatedUser, latestPlan);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id,
                       @RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        users.deleteForAdmin(id);
    }

    public record ActiveRequest(Boolean active) {}
    public record AdminUser(String id, String name, String email, String mobileNumber, Integer age,
                            String gender, Double height, Double weight, Double targetWeight,
                            List<String> goals, String dietType, String activityLevel, List<String> allergies,
                            Instant createdAt, boolean active) {
        static AdminUser from(User user, WeeklyPlan weeklyPlan) {
            QuizRequest quiz = weeklyPlan == null ? null : weeklyPlan.getQuizInputs();
            Integer age = user.getAge() != null ? user.getAge() : quiz == null ? null : quiz.age();
            String gender = user.getGender() != null ? user.getGender() : quiz == null ? null : quiz.gender();
            Double height = user.getHeight() != null ? user.getHeight() : quiz == null ? null : quiz.height();
            Double weight = user.getWeight() != null ? user.getWeight() : quiz == null ? null : quiz.weight();
            Double targetWeight = user.getTargetWeight() != null
                    ? user.getTargetWeight() : quiz == null ? null : quiz.targetWeight();
            List<String> goals = user.getGoals();
            if ((goals == null || goals.isEmpty()) && quiz != null) {
                goals = quiz.goals();
                if ((goals == null || goals.isEmpty()) && quiz.goal() != null && !quiz.goal().isBlank()) {
                    goals = List.of(quiz.goal());
                }
            }
            List<String> allergies = weeklyPlan == null ? null : weeklyPlan.getAllergies();
            if ((allergies == null || allergies.isEmpty()) && quiz != null) allergies = quiz.allergies();
            String dietType = weeklyPlan == null ? null : weeklyPlan.getDietType();
            if ((dietType == null || dietType.isBlank()) && quiz != null) dietType = quiz.dietType();
            return new AdminUser(user.getId(), user.getName(), user.getEmail(), user.getMobileNumber(),
                    age, gender, height, weight, targetWeight, goals,
                    dietType,
                    quiz == null ? null : quiz.activity(),
                    allergies,
                    user.getCreatedAt(), user.isActive());
        }
    }
}
