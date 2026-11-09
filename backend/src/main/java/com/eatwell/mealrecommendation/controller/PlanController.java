package com.eatwell.mealrecommendation.controller;

import com.eatwell.mealrecommendation.model.*;
import com.eatwell.mealrecommendation.service.RecommendationService;
import com.eatwell.usermanagement.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class PlanController {
    private final RecommendationService recommendations;
    private final UserService users;
    public PlanController(RecommendationService recommendations, UserService users) {
        this.recommendations=recommendations;
        this.users=users;
    }

    @PostMapping("/meals/weekly-plan")
    public PlanResponse plan(@RequestBody PlanRequest request,
                             @RequestHeader(value = "Authorization", required = false) String authorization) {
        String userId = users.profile(bearerToken(authorization)).getId();
        return recommendations.generate(request, userId);
    }

    @GetMapping("/plan/user")
    public ResponseEntity<WeeklyPlan> userPlan(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        String userId = users.profile(bearerToken(authorization)).getId();
        return recommendations.findUserPlan(userId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @DeleteMapping("/plan/user")
    public ResponseEntity<Void> deleteUserPlan(
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        String userId = users.profile(bearerToken(authorization)).getId();
        recommendations.deleteUserPlan(userId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/plan/user/{userId}")
    public ResponseEntity<WeeklyPlan> userPlan(
            @PathVariable String userId,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        String activeUserId = users.profile(bearerToken(authorization)).getId();
        if (!activeUserId.equals(userId)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only access your own meal plan.");
        }
        return recommendations.findUserPlan(activeUserId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/plan/swap")
    public PlanResponse.PlannedMeal swapMeal(
            @RequestBody SwapRequest request,
            @RequestHeader(value = "Authorization", required = false) String authorization) {
        if (request == null || request.day() == null) {
            throw new IllegalArgumentException("Day and meal type are required.");
        }
        String userId = users.profile(bearerToken(authorization)).getId();
        return recommendations.swapMeal(userId, request.day(), request.mealType());
    }

    public record SwapRequest(Integer day, String mealType) {}

    private String bearerToken(String authorization) {
        if (authorization == null || !authorization.regionMatches(true, 0, "Bearer ", 0, 7)) {
            throw new UserService.InvalidCredentialsException();
        }
        return authorization.substring(7).trim();
    }

    @PostMapping("/quiz/calculate")
    public Map<String,Object> calculate(@RequestBody QuizRequest r) {
        if (r == null || r.age()==null || r.age()<18 || r.age()>100
                || r.height()==null || !Double.isFinite(r.height()) || r.height()<100 || r.height()>250
                || r.weight()==null || !Double.isFinite(r.weight()) || r.weight()<30 || r.weight()>300
                || r.gender()==null || !java.util.Set.of("male", "female").contains(r.gender().toLowerCase())
                || r.activity()==null || !java.util.Set.of("sedentary","light","moderate","active","very_active").contains(r.activity())
                || r.goal()==null || !java.util.Set.of("lose","gain","maintain").contains(r.goal()))
            throw new IllegalArgumentException("Provide valid age, gender, height, weight, activity and goal values.");
        double bmr = r.gender().equalsIgnoreCase("female")
                ? 447.593+9.247*r.weight()+3.098*r.height()-4.330*r.age()
                : 88.362+13.397*r.weight()+4.799*r.height()-5.677*r.age();
        double activity = switch (r.activity()==null ? "moderate" : r.activity().toLowerCase()) {
            case "sedentary" -> 1.2; case "light" -> 1.375; case "active" -> 1.725; case "very_active" -> 1.9; default -> 1.55;
        };
        int kcal = (int)Math.max(1200,Math.round(bmr*activity+(r.goal().equals("lose")?-500:r.goal().equals("gain")?400:0)));
        return Map.of("profile",r,"nutrition",Map.of("bmr",Math.round(bmr),"calories",kcal,
                "macros",Map.of("protein",Math.round(kcal*.3/4),"fat",Math.round(kcal*.3/9),"carbs",Math.round(kcal*.4/4))));
    }
}
