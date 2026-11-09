package com.eatwell.nutritiontracking.repository;

import com.eatwell.nutritiontracking.model.TrackingEntry;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TrackingRepository extends MongoRepository<TrackingEntry, String> {
    void deleteByUserId(String userId);
    List<TrackingEntry> findByDateOrderByMealAsc(LocalDate date);
    List<TrackingEntry> findByDateBetweenOrderByDateAsc(LocalDate start, LocalDate end);
    List<TrackingEntry> findByUserIdAndDateOrderByMealAsc(String userId, LocalDate date);
    Optional<TrackingEntry> findFirstByUserIdAndDateAndRecipeId(String userId, LocalDate date, String recipeId);
    Optional<TrackingEntry> findFirstByUserIdAndDateAndMealIgnoreCaseAndFoodIgnoreCase(
            String userId, LocalDate date, String meal, String food);
    Optional<TrackingEntry> findByIdAndUserId(String id, String userId);
}
