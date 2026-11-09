package com.eatwell.mealrecommendation.repository;

import com.eatwell.mealrecommendation.model.WeeklyPlan;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;
import java.util.List;

public interface WeeklyPlanRepository extends MongoRepository<WeeklyPlan, String> {
    Optional<WeeklyPlan> findFirstByUserIdOrderByCreatedAtDesc(String userId);
    List<WeeklyPlan> findByUserIdInOrderByCreatedAtDesc(List<String> userIds);
    void deleteByUserId(String userId);
}
