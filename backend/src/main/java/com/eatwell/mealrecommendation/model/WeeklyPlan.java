package com.eatwell.mealrecommendation.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;
import java.util.List;

@Document(collection = "weekly_plans")
public class WeeklyPlan {
    @Id
    private String id;
    private Instant createdAt;
    private int targetCalories;
    private String dietType;
    private List<String> dietaryPreferences;
    private List<String> allergies;
    private QuizRequest quizInputs;
    private PlanResponse plan;
    private String userId;

    public WeeklyPlan() {}

    public WeeklyPlan(
            Instant createdAt,
            int targetCalories,
            String dietType,
            List<String> dietaryPreferences,
            List<String> allergies,
            QuizRequest quizInputs,
            PlanResponse plan
    ) {
        this(createdAt, targetCalories, dietType, dietaryPreferences, allergies, quizInputs, plan, null);
    }

    public WeeklyPlan(
            Instant createdAt,
            int targetCalories,
            String dietType,
            List<String> dietaryPreferences,
            List<String> allergies,
            QuizRequest quizInputs,
            PlanResponse plan,
            String userId
    ) {
        this.createdAt = createdAt;
        this.targetCalories = targetCalories;
        this.dietType = dietType;
        this.dietaryPreferences = dietaryPreferences;
        this.allergies = allergies;
        this.quizInputs = quizInputs;
        this.plan = plan;
        this.userId = userId;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public int getTargetCalories() { return targetCalories; }
    public void setTargetCalories(int targetCalories) { this.targetCalories = targetCalories; }
    public String getDietType() { return dietType; }
    public void setDietType(String dietType) { this.dietType = dietType; }
    public List<String> getDietaryPreferences() { return dietaryPreferences; }
    public void setDietaryPreferences(List<String> dietaryPreferences) { this.dietaryPreferences = dietaryPreferences; }
    public List<String> getAllergies() { return allergies; }
    public void setAllergies(List<String> allergies) { this.allergies = allergies; }
    public QuizRequest getQuizInputs() { return quizInputs; }
    public void setQuizInputs(QuizRequest quizInputs) { this.quizInputs = quizInputs; }
    public PlanResponse getPlan() { return plan; }
    public void setPlan(PlanResponse plan) { this.plan = plan; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
}
