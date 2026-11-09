package com.eatwell.mealrecommendation.model;

import java.util.List;

public record QuizRequest(
        Integer age,
        String ageRange,
        String gender,
        Double height,
        Double weight,
        Double targetWeight,
        String unitSystem,
        String activity,
        String goal,
        List<String> goals,
        String bodyType,
        String dreamBodyGoal,
        String dietType,
        List<String> dietary,
        List<String> allergies,
        String planMode
) {}
