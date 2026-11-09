package com.eatwell.mealrecommendation.model;

import java.util.List;
public record PlanResponse(int targetCalories, List<Day> days) {
    public record Day(int day, List<PlannedMeal> meals) {}
    public record PlannedMeal(String id, String title, String mealType, String dietType, int calories,
                              int protein, int carbs, int fat, String prepTime, List<String> ingredients, String image,
                              Double servings) {
        public PlannedMeal {
            if (servings == null || !Double.isFinite(servings) || servings <= 0) {
                servings = 1.0d;
            }
        }

        public PlannedMeal(String id, String title, String mealType, String dietType, int calories,
                           int protein, int carbs, int fat, String prepTime, List<String> ingredients, String image) {
            this(id, title, mealType, dietType, calories, protein, carbs, fat, prepTime, ingredients, image, 1.0d);
        }
    }
}
