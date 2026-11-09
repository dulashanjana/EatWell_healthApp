package com.eatwell.mealrecommendation.model;

import java.util.List;
public record PlanRequest(
        Integer calories,
        String dietType,
        List<String> allergies,
        List<String> dietary,
        QuizRequest quizInputs
) {}
