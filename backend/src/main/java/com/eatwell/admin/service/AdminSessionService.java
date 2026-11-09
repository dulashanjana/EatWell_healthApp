package com.eatwell.admin.service;

import com.eatwell.usermanagement.service.UserService;
import org.springframework.stereotype.Service;

import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AdminSessionService {
    private final Set<String> sessions = ConcurrentHashMap.newKeySet();

    public String login(String email, String password) {
        if (!"admin@eatwell.com".equalsIgnoreCase(email == null ? "" : email.trim())
                || !"admin123".equals(password)) {
            throw new UserService.InvalidCredentialsException();
        }
        String token = UUID.randomUUID().toString();
        sessions.add(token);
        return token;
    }

    public void requireAdmin(String authorization) {
        if (authorization == null || !authorization.regionMatches(true, 0, "Bearer ", 0, 7)
                || !sessions.contains(authorization.substring(7).trim())) {
            throw new UserService.InvalidCredentialsException();
        }
    }

    public void logout(String authorization) {
        if (authorization != null && authorization.regionMatches(true, 0, "Bearer ", 0, 7)) {
            sessions.remove(authorization.substring(7).trim());
        }
    }
}
