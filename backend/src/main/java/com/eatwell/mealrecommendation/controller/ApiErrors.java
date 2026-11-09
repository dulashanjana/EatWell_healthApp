package com.eatwell.mealrecommendation.controller;

import com.eatwell.nutritiontracking.service.TrackingService;
import com.eatwell.mealrecommendation.service.RecommendationService;
import com.eatwell.usermanagement.service.UserService;
import com.eatwell.recipemanagement.service.RecipeService;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestControllerAdvice
public class ApiErrors {
    @ExceptionHandler(MethodArgumentNotValidException.class) @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String,String> validation(MethodArgumentNotValidException e) {
        String message = e.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getDefaultMessage())
                .filter(java.util.Objects::nonNull)
                .findFirst()
                .orElse("Request validation failed.");
        return Map.of("error", message);
    }

    @ExceptionHandler(IllegalArgumentException.class) @ResponseStatus(HttpStatus.BAD_REQUEST)
    public Map<String,String> badRequest(IllegalArgumentException e) { return Map.of("error",e.getMessage()); }

    @ExceptionHandler(UserService.InvalidCredentialsException.class) @ResponseStatus(HttpStatus.UNAUTHORIZED)
    public Map<String,String> unauthorized(UserService.InvalidCredentialsException e) { return Map.of("error",e.getMessage()); }

    @ExceptionHandler({UserService.UserNotFoundException.class, RecipeService.RecipeNotFoundException.class,
            TrackingService.EntryNotFoundException.class}) @ResponseStatus(HttpStatus.NOT_FOUND)
    public Map<String,String> notFound(RuntimeException e) { return Map.of("error",e.getMessage()); }

    @ExceptionHandler(RecommendationService.NoMatchingSwapException.class) @ResponseStatus(HttpStatus.CONFLICT)
    public Map<String,String> noMatchingSwap(RecommendationService.NoMatchingSwapException e) {
        return Map.of("error", e.getMessage());
    }

    @ExceptionHandler(IllegalStateException.class) @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
    public Map<String,String> serverError(IllegalStateException e) { return Map.of("error",e.getMessage()); }
}
