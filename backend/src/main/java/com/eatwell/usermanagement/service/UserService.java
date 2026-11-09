package com.eatwell.usermanagement.service;

import com.eatwell.usermanagement.model.User;
import com.eatwell.usermanagement.model.UserRequest;
import com.eatwell.usermanagement.model.ProfileUpdateRequest;
import com.eatwell.usermanagement.repository.UserRepository;
import com.eatwell.mealrecommendation.repository.WeeklyPlanRepository;
import com.eatwell.nutritiontracking.repository.TrackingRepository;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Locale;
import java.util.regex.Pattern;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.ArrayList;
import java.util.Map;
import java.util.List;
import com.eatwell.usermanagement.model.AuthResponse;
import com.eatwell.usermanagement.model.LoginRequest;
import com.eatwell.usermanagement.model.UserResponse;

@Service
public class UserService {
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private final UserRepository users;
    private final WeeklyPlanRepository weeklyPlans;
    private final TrackingRepository trackingEntries;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder();
    private final Map<String, String> sessions = new ConcurrentHashMap<>();

    public UserService(UserRepository users, WeeklyPlanRepository weeklyPlans, TrackingRepository trackingEntries) {
        this.users = users;
        this.weeklyPlans = weeklyPlans;
        this.trackingEntries = trackingEntries;
    }

    public User register(UserRequest request) {
        validate(request);
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmailIgnoreCase(email)) throw new IllegalArgumentException("Email is already registered.");
        User user = new User();
        update(user, request);
        user.setEmail(email);
        user.setMobileNumber(request.mobileNumber().trim());
        user.setPasswordHash(passwords.encode(request.password()));
        return users.save(user);
    }

    public AuthResponse login(LoginRequest request) {
        if (request == null || request.email() == null || !EMAIL.matcher(request.email().trim()).matches()
                || request.password() == null || request.password().isBlank()) {
            throw new IllegalArgumentException("Enter a valid email and password.");
        }
        User user = users.findByEmailIgnoreCase(request.email().trim())
                .filter(candidate -> passwords.matches(request.password(), candidate.getPasswordHash()))
                .filter(User::isActive)
                .orElseThrow(() -> new InvalidCredentialsException());
        String token = UUID.randomUUID().toString();
        sessions.put(token, user.getId());
        return new AuthResponse(token, UserResponse.from(user));
    }

    public User profile(String token) {
        String userId = token == null ? null : sessions.get(token);
        if (userId == null) throw new InvalidCredentialsException();
        return get(userId);
    }

    public User updateProfile(String token, ProfileUpdateRequest request) {
        if (request == null || request.name() == null || request.name().isBlank() || request.name().trim().length() > 80)
            throw new IllegalArgumentException("Name is required and must be at most 80 characters.");
        if (request.mobileNumber() == null || request.mobileNumber().isBlank() || request.mobileNumber().trim().length() > 24)
            throw new IllegalArgumentException("Enter a mobile number of at most 24 characters.");
        User user = profile(token);
        user.setName(request.name().trim());
        user.setMobileNumber(request.mobileNumber().trim());
        return users.save(user);
    }

    public List<String> favoriteRecipeIds(String token) {
        return List.copyOf(profile(token).getFavoriteRecipeIds());
    }

    public List<String> addFavoriteRecipe(String token, String recipeId) {
        User user = profile(token);
        String id = validateFavoriteRecipeId(recipeId);
        List<String> favorites = new ArrayList<>(user.getFavoriteRecipeIds());
        if (!favorites.contains(id)) favorites.add(id);
        user.setFavoriteRecipeIds(favorites);
        return List.copyOf(users.save(user).getFavoriteRecipeIds());
    }

    public List<String> removeFavoriteRecipe(String token, String recipeId) {
        User user = profile(token);
        String id = validateFavoriteRecipeId(recipeId);
        List<String> favorites = new ArrayList<>(user.getFavoriteRecipeIds());
        favorites.remove(id);
        user.setFavoriteRecipeIds(favorites);
        return List.copyOf(users.save(user).getFavoriteRecipeIds());
    }

    public void logout(String token) {
        if (token != null && !token.isBlank()) sessions.remove(token);
    }

    public void deleteProfile(String token) {
        User user = profile(token);
        deleteUserData(user);
    }

    public List<User> listForAdmin() {
        return users.findAll();
    }

    public User findForAdmin(String id) {
        return get(id);
    }

    public User setActiveForAdmin(String id, boolean active) {
        User user = get(id);
        user.setActive(active);
        User saved = users.save(user);
        if (!active) sessions.entrySet().removeIf(session -> session.getValue().equals(id));
        return saved;
    }

    public void deleteForAdmin(String id) {
        deleteUserData(get(id));
    }

    private void deleteUserData(User user) {
        String userId = user.getId();
        trackingEntries.deleteByUserId(userId);
        weeklyPlans.deleteByUserId(userId);
        users.deleteById(userId);
        sessions.entrySet().removeIf(session -> session.getValue().equals(userId));
    }

    private User get(String id) {
        return users.findById(id).orElseThrow(() -> new UserNotFoundException(id));
    }

    private String validateFavoriteRecipeId(String recipeId) {
        if (recipeId == null || recipeId.isBlank() || recipeId.trim().length() > 128) {
            throw new IllegalArgumentException("A valid recipe ID is required.");
        }
        return recipeId.trim();
    }

    private void update(User user, UserRequest request) {
        user.setName(request.name().trim());
        user.setMobileNumber(request.mobileNumber().trim());
    }

    private void validate(UserRequest r) {
        if (r == null || r.name() == null || r.name().isBlank() || r.name().trim().length() > 80)
            throw new IllegalArgumentException("Name is required and must be at most 80 characters.");
        if (r.email() == null || !EMAIL.matcher(r.email().trim()).matches()) throw new IllegalArgumentException("Enter a valid email.");
        if (r.password() == null || r.password().length() < 8)
            throw new IllegalArgumentException("Password must contain at least 8 characters.");
        if (r.mobileNumber() == null || !r.mobileNumber().matches("^[0-9]{10}$"))
            throw new IllegalArgumentException("Mobile number must be exactly 10 digits");
    }

    public static class UserNotFoundException extends RuntimeException {
        public UserNotFoundException(String id) { super("User not found: " + id); }
    }

    public static class InvalidCredentialsException extends RuntimeException {
        public InvalidCredentialsException() { super("The email or password is incorrect, or the session has expired."); }
    }
}
