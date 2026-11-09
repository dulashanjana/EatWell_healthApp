package com.eatwell.recipemanagement.controller;

import com.eatwell.recipemanagement.model.Recipe;
import com.eatwell.recipemanagement.service.RecipeService;
import com.eatwell.usermanagement.service.UserService;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/recipes")
public class RecipeController {
    private final RecipeService recipes;
    private final UserService users;

    public RecipeController(RecipeService recipes, UserService users) {
        this.recipes = recipes;
        this.users = users;
    }

    @GetMapping
    public List<Recipe> list(@RequestHeader(value = "Authorization", required = false) String authorization) {
        requireAuthenticated(authorization);
        return recipes.list();
    }

    @GetMapping("/{id}")
    public Recipe get(@PathVariable String id,
                      @RequestHeader(value = "Authorization", required = false) String authorization) {
        requireAuthenticated(authorization);
        return recipes.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Recipe create(@RequestBody Recipe recipe,
                         @RequestHeader(value = "Authorization", required = false) String authorization) {
        requireAuthenticated(authorization);
        return recipes.create(recipe);
    }

    private void requireAuthenticated(String authorization) {
        if (authorization == null || !authorization.regionMatches(true, 0, "Bearer ", 0, 7)) {
            throw new UserService.InvalidCredentialsException();
        }
        users.profile(authorization.substring(7).trim());
    }
}
