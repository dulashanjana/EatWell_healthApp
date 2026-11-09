package com.eatwell.mealrecommendation.service;

import com.eatwell.mealrecommendation.model.PlanRequest;
import com.eatwell.mealrecommendation.model.PlanResponse;
import com.eatwell.mealrecommendation.model.WeeklyPlan;
import com.eatwell.mealrecommendation.repository.WeeklyPlanRepository;
import com.eatwell.nutritiontracking.repository.TrackingRepository;
import com.eatwell.recipemanagement.model.Recipe;
import com.eatwell.recipemanagement.repository.RecipeRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

@Service
public class RecommendationService {
    private static final List<String> MEAL_TYPES = List.of("Breakfast", "Lunch", "Dinner", "Snacks");
    private static final double MIN_DAILY_TARGET_COVERAGE = 0.95d;
    private static final double DAILY_TARGET_COVERAGE = 0.975d;

    private final RecipeRepository recipes;
    private final WeeklyPlanRepository weeklyPlans;
    private final TrackingRepository trackingEntries;

    public RecommendationService(
            RecipeRepository recipes,
            WeeklyPlanRepository weeklyPlans,
            TrackingRepository trackingEntries) {
        this.recipes = recipes;
        this.weeklyPlans = weeklyPlans;
        this.trackingEntries = trackingEntries;
    }

    public PlanResponse generate(PlanRequest request) {
        return generate(request, null);
    }

    public PlanResponse generate(PlanRequest request, String userId) {
        if (request == null || request.calories() == null || request.calories() < 800 || request.calories() > 10000) {
            throw new IllegalArgumentException("Calories must be between 800 and 10000.");
        }

        List<Recipe> catalog = recipes.findAll();
        if (catalog.isEmpty()) {
            throw new IllegalStateException("No recipes are available in the Recipe Management catalog.");
        }

        List<PlanResponse.Day> days = new ArrayList<>();
        Set<String> selectedRecipeIds = new HashSet<>();
        for (int day = 1; day <= 7; day++) {
            List<Recipe> selectedRecipes = new ArrayList<>();
            for (String type : MEAL_TYPES) {
                List<Recipe> matches = catalog.stream()
                        .filter(recipe -> mealTypeMatches(recipe.getMealType(), type))
                        .filter(recipe -> dietMatches(recipe.getDietType(), request.dietType()))
                        .filter(recipe -> Collections.disjoint(lower(recipe.getAllergies()), lower(request.allergies())))
                        .toList();
                if (matches.isEmpty()) {
                    throw new IllegalArgumentException("No " + type.toLowerCase(Locale.ROOT)
                            + " recipes match the selected diet and allergy preferences.");
                }

                int mealTarget = mealCalorieTarget(request.calories(), type);
                Recipe pick = selectRecipe(matches, selectedRecipeIds, mealTarget, type);
                if (pick.getId() != null) selectedRecipeIds.add(pick.getId());
                selectedRecipes.add(pick);
            }

            List<PlanResponse.PlannedMeal> meals = selectedRecipes.stream()
                    .map(this::toPlannedMeal)
                    .toList();
            days.add(new PlanResponse.Day(day, scaleServingsToDailyTarget(meals, request.calories())));
        }

        PlanResponse plan = new PlanResponse(request.calories(), days);
        List<String> dietaryPreferences = request.dietary() == null || request.dietary().isEmpty()
                ? splitDietType(request.dietType())
                : List.copyOf(request.dietary());
        List<String> allergies = request.allergies() == null ? List.of() : List.copyOf(request.allergies());
        if (userId != null && !userId.isBlank()) {
            trackingEntries.deleteByUserId(userId);
            weeklyPlans.deleteByUserId(userId);
        }
        weeklyPlans.save(new WeeklyPlan(
                Instant.now(),
                request.calories(),
                request.dietType(),
                dietaryPreferences,
                allergies,
                request.quizInputs(),
                plan,
                userId
        ));
        return plan;
    }

    private Recipe selectRecipe(
            List<Recipe> matches,
            Set<String> selectedRecipeIds,
            int mealTarget,
            String mealType) {
        List<Recipe> validMatches = matches.stream()
                .filter(recipe -> recipe.getCalories() > 0)
                .toList();
        if (validMatches.isEmpty()) {
            throw new IllegalArgumentException("No " + mealType.toLowerCase(Locale.ROOT)
                    + " recipes with valid calorie data match the selected diet and allergy preferences.");
        }

        List<Recipe> availableRecipes = validMatches.stream()
                .filter(recipe -> recipe.getId() == null || !selectedRecipeIds.contains(recipe.getId()))
                .collect(java.util.stream.Collectors.toCollection(ArrayList::new));
        List<Recipe> candidates = availableRecipes.isEmpty() ? new ArrayList<>(validMatches) : availableRecipes;
        Collections.shuffle(candidates);
        return candidates.stream()
                .min((first, second) -> Long.compare(
                        calorieDistance(first.getCalories(), mealTarget),
                        calorieDistance(second.getCalories(), mealTarget)))
                .orElseThrow();
    }

    public Optional<WeeklyPlan> findUserPlan(String userId) {
        return weeklyPlans.findFirstByUserIdOrderByCreatedAtDesc(userId);
    }

    public void deleteUserPlan(String userId) {
        trackingEntries.deleteByUserId(userId);
        weeklyPlans.deleteByUserId(userId);
    }

    public PlanResponse.PlannedMeal swapMeal(String userId, int dayNumber, String requestedMealType) {
        if (dayNumber < 1 || dayNumber > 7) {
            throw new IllegalArgumentException("Day must be between 1 and 7.");
        }
        String mealType = normalizeMealType(requestedMealType);
        WeeklyPlan weeklyPlan = findUserPlan(userId)
                .orElseThrow(() -> new IllegalArgumentException("No meal plan exists for this account."));
        PlanResponse plan = weeklyPlan.getPlan();
        if (plan == null || plan.days() == null || plan.days().size() != 7) {
            throw new IllegalStateException("The saved weekly plan is incomplete.");
        }

        PlanResponse.Day day = plan.days().get(dayNumber - 1);
        if (day == null || day.meals() == null) {
            throw new IllegalStateException("The selected day has no saved meals.");
        }
        int mealIndex = -1;
        for (int index = 0; index < day.meals().size(); index++) {
            if (mealTypeMatches(day.meals().get(index).mealType(), mealType)) {
                mealIndex = index;
                break;
            }
        }
        if (mealIndex < 0) {
            throw new IllegalStateException("The selected meal was not found in the saved plan.");
        }

        PlanResponse.PlannedMeal currentMeal = day.meals().get(mealIndex);
        List<Recipe> mealRecipes = mealType.equals("Snacks")
                ? combine(recipes.findByMealTypeIgnoreCase("Snack"), recipes.findByMealTypeIgnoreCase("Snacks"))
                : recipes.findByMealTypeIgnoreCase(mealType);
        List<String> quizDietary = weeklyPlan.getQuizInputs() == null
                ? null : weeklyPlan.getQuizInputs().dietary();
        List<String> dietaryPreferences = weeklyPlan.getDietaryPreferences() != null
                && !weeklyPlan.getDietaryPreferences().isEmpty()
                ? weeklyPlan.getDietaryPreferences()
                : quizDietary != null && !quizDietary.isEmpty() ? quizDietary : splitDietType(weeklyPlan.getDietType());
        List<String> quizAllergies = weeklyPlan.getQuizInputs() == null
                ? null : weeklyPlan.getQuizInputs().allergies();
        List<String> allergies = weeklyPlan.getAllergies() != null && !weeklyPlan.getAllergies().isEmpty()
                ? weeklyPlan.getAllergies() : quizAllergies == null ? List.of() : quizAllergies;
        int mealCalorieTarget = mealCalorieTarget(
                weeklyPlan.getTargetCalories() > 0 ? weeklyPlan.getTargetCalories() : plan.targetCalories(),
                mealType);
        Recipe replacement = mealRecipes.stream()
                .filter(recipe -> recipe.getId() != null && !recipe.getId().equals(currentMeal.id()))
                .filter(recipe -> dietMatchesStrict(recipe.getDietType(), dietaryPreferences))
                .filter(recipe -> Collections.disjoint(lower(recipe.getAllergies()), lower(allergies)))
                .filter(recipe -> recipe.getCalories() > 0)
                .min((first, second) -> Long.compare(
                        calorieDistance(first.getCalories(), mealCalorieTarget),
                        calorieDistance(second.getCalories(), mealCalorieTarget)))
                .orElseThrow(() -> new NoMatchingSwapException(
                        "No alternative " + mealType.toLowerCase(Locale.ROOT)
                                + " recipes match your dietary preferences and allergens."));

        double servings = currentMeal.servings() > 0 ? currentMeal.servings() : 1.0d;
        PlanResponse.PlannedMeal swappedMeal = withServings(toPlannedMeal(replacement), servings);
        List<PlanResponse.PlannedMeal> updatedMeals = new ArrayList<>(day.meals());
        updatedMeals.set(mealIndex, swappedMeal);
        List<PlanResponse.Day> updatedDays = new ArrayList<>(plan.days());
        updatedDays.set(dayNumber - 1, new PlanResponse.Day(day.day(), updatedMeals));
        weeklyPlan.setPlan(new PlanResponse(plan.targetCalories(), updatedDays));
        weeklyPlans.save(weeklyPlan);
        return swappedMeal;
    }

    private int mealCalorieTarget(int dailyTarget, String mealType) {
        int breakfast = (int) Math.round(dailyTarget * 0.25d);
        int lunch = (int) Math.round(dailyTarget * 0.35d);
        int dinner = (int) Math.round(dailyTarget * 0.30d);
        return switch (normalizeMealType(mealType)) {
            case "Breakfast" -> breakfast;
            case "Lunch" -> lunch;
            case "Dinner" -> dinner;
            case "Snacks" -> dailyTarget - breakfast - lunch - dinner;
            default -> throw new IllegalArgumentException("Unsupported meal type.");
        };
    }

    private List<PlanResponse.PlannedMeal> scaleServingsToDailyTarget(
            List<PlanResponse.PlannedMeal> meals,
            int dailyTargetCalories) {
        long rawMealSubtotal = meals.stream()
                .mapToLong(PlanResponse.PlannedMeal::calories)
                .sum();
        if (rawMealSubtotal <= 0 || rawMealSubtotal >= dailyTargetCalories * MIN_DAILY_TARGET_COVERAGE) {
            return meals;
        }

        double servings = Math.round((dailyTargetCalories * DAILY_TARGET_COVERAGE / rawMealSubtotal) * 100d) / 100d;
        return meals.stream()
                .map(meal -> withServings(meal, servings))
                .toList();
    }

    private PlanResponse.PlannedMeal withServings(PlanResponse.PlannedMeal meal, double servings) {
        return new PlanResponse.PlannedMeal(
                meal.id(), meal.title(), meal.mealType(), meal.dietType(), meal.calories(),
                meal.protein(), meal.carbs(), meal.fat(), meal.prepTime(), meal.ingredients(),
                meal.image(), servings
        );
    }

    private long calorieDistance(int recipeCalories, int targetCalories) {
        return Math.abs((long) recipeCalories - targetCalories);
    }

    private PlanResponse.PlannedMeal toPlannedMeal(Recipe recipe) {
        return new PlanResponse.PlannedMeal(
                recipe.getId(), recipe.getTitle(), recipe.getMealType(), recipe.getDietType(),
                recipe.getCalories(), recipe.getProtein(), recipe.getCarbs(), recipe.getFat(),
                recipe.getPrepTime(), recipe.getIngredients(), recipe.getImage()
        );
    }

    private List<Recipe> combine(List<Recipe> first, List<Recipe> second) {
        List<Recipe> combined = new ArrayList<>(first);
        combined.addAll(second);
        return combined;
    }

    private String normalizeMealType(String mealType) {
        if (mealType == null) throw new IllegalArgumentException("Meal type is required.");
        return switch (mealType.trim().toLowerCase(Locale.ROOT)) {
            case "breakfast" -> "Breakfast";
            case "lunch" -> "Lunch";
            case "dinner" -> "Dinner";
            case "snack", "snacks" -> "Snacks";
            default -> throw new IllegalArgumentException("Meal type must be Breakfast, Lunch, Dinner, or Snacks.");
        };
    }

    private boolean dietMatchesStrict(String recipeDiet, List<String> preferences) {
        List<String> required = lower(preferences).stream()
                .filter(value -> !value.equals("non-veg"))
                .toList();
        if (required.isEmpty()) return true;
        if (recipeDiet == null || recipeDiet.isBlank()) return false;
        List<String> recipeTags = Arrays.stream(recipeDiet.split("[,/;]"))
                .map(value -> value.trim().toLowerCase(Locale.ROOT))
                .filter(value -> !value.isEmpty())
                .toList();
        return required.stream().allMatch(preference ->
                recipeTags.contains(preference)
                        || preference.equals("vegetarian") && recipeTags.contains("vegan"));
    }

    private boolean mealTypeMatches(String recipeType, String requestedType) {
        if (recipeType == null) return false;
        if (requestedType.equalsIgnoreCase("Snacks")) {
            return recipeType.equalsIgnoreCase("Snack") || recipeType.equalsIgnoreCase("Snacks");
        }
        return recipeType.equalsIgnoreCase(requestedType);
    }

    private boolean dietMatches(String recipeDiet, String diet) {
        if (recipeDiet == null || recipeDiet.isBlank() || diet == null || diet.isBlank()) return true;
        List<String> preferences = Arrays.stream(diet.split(","))
                .map(String::trim).filter(value -> !value.isEmpty()).toList();
        if (preferences.stream().anyMatch(value -> value.equalsIgnoreCase("Non-Veg"))) return true;
        return preferences.stream().anyMatch(value -> {
            if (value.equalsIgnoreCase("Vegan")) return recipeDiet.equalsIgnoreCase("Vegan");
            if (value.equalsIgnoreCase("Vegetarian")) return !recipeDiet.equalsIgnoreCase("Non-Veg");
            return recipeDiet.equalsIgnoreCase(value);
        });
    }

    private List<String> lower(List<String> values) {
        return values == null ? List.of() : values.stream()
                .filter(value -> value != null)
                .map(value -> value.trim().toLowerCase(Locale.ROOT))
                .toList();
    }

    private List<String> splitDietType(String dietType) {
        if (dietType == null || dietType.isBlank()) return List.of();
        return Arrays.stream(dietType.split(",")).map(String::trim).filter(value -> !value.isEmpty()).toList();
    }

    public static class NoMatchingSwapException extends RuntimeException {
        public NoMatchingSwapException(String message) { super(message); }
    }
}
