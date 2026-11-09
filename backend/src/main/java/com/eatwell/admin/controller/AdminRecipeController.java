package com.eatwell.admin.controller;

import com.eatwell.admin.service.AdminSessionService;
import com.eatwell.recipemanagement.model.Recipe;
import com.eatwell.recipemanagement.service.RecipeService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/recipes")
public class AdminRecipeController {
    private final AdminSessionService sessions;
    private final RecipeService recipes;

    public AdminRecipeController(AdminSessionService sessions, RecipeService recipes) {
        this.sessions = sessions;
        this.recipes = recipes;
    }

    @GetMapping
    public List<Recipe> list(@RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        return recipes.list();
    }

    @GetMapping("/{id}")
    public Recipe get(@PathVariable String id,
                      @RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        return recipes.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Recipe create(@RequestBody Recipe recipe,
                         @RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        return recipes.create(recipe);
    }

    @PutMapping("/{id}")
    public Recipe update(@PathVariable String id, @RequestBody Recipe recipe,
                         @RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        return recipes.update(id, recipe);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable String id,
                       @RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        recipes.delete(id);
    }
}
