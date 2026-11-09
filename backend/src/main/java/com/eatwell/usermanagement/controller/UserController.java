package com.eatwell.usermanagement.controller;

import com.eatwell.usermanagement.model.UserRequest;
import com.eatwell.usermanagement.model.ProfileUpdateRequest;
import com.eatwell.usermanagement.model.UserResponse;
import com.eatwell.usermanagement.model.LoginRequest;
import com.eatwell.usermanagement.model.AuthResponse;
import com.eatwell.usermanagement.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@CrossOrigin(origins = {"https://theeatwell.netlify.app", "https://*.netlify.app", "http://localhost:5500"}, allowedHeaders = "*", methods = {RequestMethod.GET, RequestMethod.POST, RequestMethod.PUT, RequestMethod.DELETE, RequestMethod.OPTIONS})
@RestController
@RequestMapping("/api/users")
public class UserController {
    private final UserService users;
    public UserController(UserService users) { this.users = users; }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody UserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(UserResponse.from(users.register(request)));
    }
    @PostMapping("/login")
    public AuthResponse login(@RequestBody LoginRequest request) { return users.login(request); }
    @GetMapping("/profile")
    public UserResponse profile(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return UserResponse.from(users.profile(bearerToken(authorization)));
    }
    @GetMapping("/favorites")
    public List<String> favorites(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return users.favoriteRecipeIds(bearerToken(authorization));
    }
    @PostMapping("/favorites/{recipeId}")
    public List<String> addFavorite(@RequestHeader(value = "Authorization", required = false) String authorization,
                                    @PathVariable String recipeId) {
        return users.addFavoriteRecipe(bearerToken(authorization), recipeId);
    }
    @DeleteMapping("/favorites/{recipeId}")
    public List<String> removeFavorite(@RequestHeader(value = "Authorization", required = false) String authorization,
                                       @PathVariable String recipeId) {
        return users.removeFavoriteRecipe(bearerToken(authorization), recipeId);
    }
    @PutMapping("/profile")
    public UserResponse updateProfile(@RequestHeader(value = "Authorization", required = false) String authorization,
                                      @RequestBody ProfileUpdateRequest request) {
        return UserResponse.from(users.updateProfile(bearerToken(authorization), request));
    }
    @DeleteMapping("/profile")
    public ResponseEntity<Void> deleteProfile(@RequestHeader(value = "Authorization", required = false) String authorization) {
        users.deleteProfile(bearerToken(authorization));
        return ResponseEntity.noContent().build();
    }
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
        users.logout(bearerToken(authorization));
        return ResponseEntity.noContent().build();
    }
    private String bearerToken(String authorization) {
        if (authorization == null || !authorization.regionMatches(true, 0, "Bearer ", 0, 7)) return null;
        return authorization.substring(7).trim();
    }
}