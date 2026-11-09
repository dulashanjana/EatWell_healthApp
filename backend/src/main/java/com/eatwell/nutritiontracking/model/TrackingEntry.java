package com.eatwell.nutritiontracking.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.LocalDate;

@Document("tracking_entries")
public class TrackingEntry {
    @Id private String id;
    private LocalDate date;
    private String meal;
    private String food;
    private double calories;
    private double protein;
    private double carbs;
    private double fat;
    private String userId;
    private String recipeId;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }
    public String getMeal() { return meal; }
    public void setMeal(String meal) { this.meal = meal; }
    public String getFood() { return food; }
    public void setFood(String food) { this.food = food; }
    public double getCalories() { return calories; }
    public void setCalories(double calories) { this.calories = calories; }
    public double getProtein() { return protein; }
    public void setProtein(double protein) { this.protein = protein; }
    public double getCarbs() { return carbs; }
    public void setCarbs(double carbs) { this.carbs = carbs; }
    public double getFat() { return fat; }
    public void setFat(double fat) { this.fat = fat; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getRecipeId() { return recipeId; }
    public void setRecipeId(String recipeId) { this.recipeId = recipeId; }
}
