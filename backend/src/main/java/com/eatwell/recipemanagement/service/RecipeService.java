package com.eatwell.recipemanagement.service;

import com.eatwell.recipemanagement.model.Recipe;
import com.eatwell.recipemanagement.repository.RecipeRepository;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class RecipeService {
    private final RecipeRepository recipes;
    public RecipeService(RecipeRepository recipes) { this.recipes = recipes; }
    public List<Recipe> list() { return recipes.findAll(); }
    public Recipe get(String id) { return recipes.findById(id).orElseThrow(() -> new RecipeNotFoundException(id)); }
    public Recipe create(Recipe recipe) { validate(recipe); recipe.setId(null); return recipes.save(recipe); }
    public Recipe update(String id, Recipe recipe) {
        if (!recipes.existsById(id)) throw new RecipeNotFoundException(id);
        validate(recipe);
        recipe.setId(id);
        return recipes.save(recipe);
    }
    public void delete(String id) {
        if (!recipes.existsById(id)) throw new RecipeNotFoundException(id);
        recipes.deleteById(id);
    }
    private void validate(Recipe r) {
        if (r.getTitle() == null || r.getTitle().isBlank()) throw new IllegalArgumentException("Recipe title is required.");
        if (r.getMealType() == null || !List.of("Breakfast","Lunch","Dinner","Snack").contains(r.getMealType()))
            throw new IllegalArgumentException("Meal type must be Breakfast, Lunch, Dinner or Snack.");
        if (r.getCalories() <= 0) throw new IllegalArgumentException("Calories must be greater than zero.");
    }
    public static class RecipeNotFoundException extends RuntimeException {
        public RecipeNotFoundException(String id) { super("Recipe not found: " + id); }
    }
}
