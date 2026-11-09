package com.eatwell.nutritiontracking.service;

import com.eatwell.nutritiontracking.model.TrackingEntry;
import com.eatwell.nutritiontracking.repository.TrackingRepository;
import org.springframework.stereotype.Service;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Comparator;
import java.util.Optional;

@Service
public class TrackingService {
    private final TrackingRepository entries;
    public TrackingService(TrackingRepository entries) { this.entries = entries; }
    public List<TrackingEntry> list(LocalDate date) { return entries.findByDateOrderByMealAsc(date); }
    public List<TrackingEntry> listForUser(String userId, LocalDate date) {
        return entries.findByUserIdAndDateOrderByMealAsc(userId, date);
    }
    public List<TrackingEntry> listAll(LocalDate date) {
        return (date == null ? entries.findAll() : list(date)).stream()
                .sorted(Comparator.comparing(TrackingEntry::getDate,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }
    public synchronized SaveResult add(TrackingEntry entry) {
        validate(entry);
        return saveValidated(entry);
    }
    public synchronized SaveResult addCustom(TrackingEntry entry) {
        entry.setRecipeId(null);
        validate(entry);
        return saveValidated(entry);
    }
    private SaveResult saveValidated(TrackingEntry entry) {
        Optional<TrackingEntry> duplicate = findDuplicate(entry);
        if (duplicate.isPresent()) return new SaveResult(duplicate.get(), false);
        entry.setId(null);
        return new SaveResult(entries.save(entry), true);
    }
    public TrackingEntry update(String id, String userId, TrackingEntry entry) {
        TrackingEntry existing = entries.findByIdAndUserId(id, userId).orElseThrow(() -> new EntryNotFoundException(id));
        if (existing.getRecipeId() != null) {
            throw new IllegalArgumentException("Meal plan entries cannot be edited.");
        }
        validateNutrition(entry);
        existing.setMeal(validateMeal(entry.getMeal()));
        existing.setCalories(entry.getCalories());
        existing.setProtein(entry.getProtein());
        existing.setCarbs(entry.getCarbs());
        existing.setFat(entry.getFat());
        return entries.save(existing);
    }
    public TrackingEntry deleteForUser(String id, String userId) {
        TrackingEntry entry = entries.findByIdAndUserId(id, userId).orElseThrow(() -> new EntryNotFoundException(id));
        entries.delete(entry);
        return entry;
    }
    public void delete(String id) {
        if (!entries.existsById(id)) throw new EntryNotFoundException(id);
        entries.deleteById(id);
    }
    public Map<String, Double> totals(LocalDate date) {
        return list(date).stream().reduce(
                Map.of("calories",0d,"protein",0d,"carbs",0d,"fat",0d),
                (a,e) -> Map.of("calories",a.get("calories")+e.getCalories(),
                        "protein",a.get("protein")+e.getProtein(),"carbs",a.get("carbs")+e.getCarbs(),
                        "fat",a.get("fat")+e.getFat()),
                (a,b) -> Map.of("calories",a.get("calories")+b.get("calories"),
                        "protein",a.get("protein")+b.get("protein"),"carbs",a.get("carbs")+b.get("carbs"),
                        "fat",a.get("fat")+b.get("fat")));
    }
    public Map<String, Double> totalsForUser(String userId, LocalDate date) {
        return listForUser(userId, date).stream().reduce(
                Map.of("calories",0d,"protein",0d,"carbs",0d,"fat",0d),
                (a,e) -> Map.of("calories",a.get("calories")+e.getCalories(),
                        "protein",a.get("protein")+e.getProtein(),"carbs",a.get("carbs")+e.getCarbs(),
                        "fat",a.get("fat")+e.getFat()),
                (a,b) -> Map.of("calories",a.get("calories")+b.get("calories"),
                        "protein",a.get("protein")+b.get("protein"),"carbs",a.get("carbs")+b.get("carbs"),
                        "fat",a.get("fat")+b.get("fat")));
    }
    private void validate(TrackingEntry e) {
        if (e.getDate() == null) e.setDate(LocalDate.now());
        if (e.getFood() == null || e.getFood().isBlank()) throw new IllegalArgumentException("Food name is required.");
        e.setFood(e.getFood().trim());
        if (e.getMeal() != null) e.setMeal(validateMeal(e.getMeal()));
        if (e.getRecipeId() != null) {
            e.setRecipeId(e.getRecipeId().trim());
            if (e.getRecipeId().isBlank()) e.setRecipeId(null);
        }
        if (e.getUserId() == null || e.getUserId().isBlank()) throw new IllegalArgumentException("A signed-in user is required.");
        validateNutrition(e);
    }
    private void validateNutrition(TrackingEntry e) {
        if (!Double.isFinite(e.getCalories()) || !Double.isFinite(e.getProtein())
                || !Double.isFinite(e.getCarbs()) || !Double.isFinite(e.getFat())
                || e.getCalories() < 0 || e.getProtein() < 0 || e.getCarbs() < 0 || e.getFat() < 0) {
            throw new IllegalArgumentException("Nutrition values must be finite and cannot be negative.");
        }
    }
    private String validateMeal(String meal) {
        if (meal == null || meal.isBlank()) throw new IllegalArgumentException("Meal type is required.");
        String normalized = meal.trim();
        if (!List.of("Breakfast", "Lunch", "Dinner", "Snack").stream()
                .anyMatch(type -> type.equalsIgnoreCase(normalized))) {
            throw new IllegalArgumentException("Meal type must be Breakfast, Lunch, Dinner, or Snack.");
        }
        return normalized;
    }
    private Optional<TrackingEntry> findDuplicate(TrackingEntry entry) {
        Optional<TrackingEntry> byRecipe = entry.getRecipeId() == null
                ? Optional.empty()
                : entries.findFirstByUserIdAndDateAndRecipeId(entry.getUserId(), entry.getDate(), entry.getRecipeId());
        return byRecipe.isPresent() ? byRecipe : entries.findFirstByUserIdAndDateAndMealIgnoreCaseAndFoodIgnoreCase(
                entry.getUserId(), entry.getDate(), entry.getMeal() == null ? "" : entry.getMeal(), entry.getFood());
    }

    public record SaveResult(TrackingEntry entry, boolean created) { }

    public static class EntryNotFoundException extends RuntimeException {
        public EntryNotFoundException(String id) { super("Tracking entry not found: " + id); }
    }
}
