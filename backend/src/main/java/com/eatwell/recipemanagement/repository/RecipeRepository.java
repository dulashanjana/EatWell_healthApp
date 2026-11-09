package com.eatwell.recipemanagement.repository;

import com.eatwell.recipemanagement.model.Recipe;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface RecipeRepository extends MongoRepository<Recipe, String> {
    List<Recipe> findByMealTypeIgnoreCase(String mealType);
}
