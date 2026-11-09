package com.eatwell.usermanagement.model;

import java.time.Instant;
public record UserResponse(String id, String name, String email, String mobileNumber, Instant createdAt) {
    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getMobileNumber(),
                user.getCreatedAt());
    }
}
