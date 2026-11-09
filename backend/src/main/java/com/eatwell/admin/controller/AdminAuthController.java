package com.eatwell.admin.controller;

import com.eatwell.admin.service.AdminSessionService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class AdminAuthController {
    private final AdminSessionService sessions;

    public AdminAuthController(AdminSessionService sessions) {
        this.sessions = sessions;
    }

    @PostMapping("/login")
    public AdminLoginResponse login(@RequestBody AdminLoginRequest request) {
        String token = sessions.login(request == null ? null : request.email(),
                request == null ? null : request.password());
        return new AdminLoginResponse(token, "ROLE_ADMIN");
    }

    @GetMapping("/session")
    public AdminLoginStatus session(@RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.requireAdmin(authorization);
        return new AdminLoginStatus("ROLE_ADMIN");
    }

    @PostMapping("/logout")
    public void logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
        sessions.logout(authorization);
    }

    public record AdminLoginRequest(String email, String password) {}
    public record AdminLoginResponse(String token, String role) {}
    public record AdminLoginStatus(String role) {}
}
