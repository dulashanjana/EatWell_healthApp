package com.eatwell.usermanagement.model;

public record AuthResponse(String token, UserResponse user) {}
