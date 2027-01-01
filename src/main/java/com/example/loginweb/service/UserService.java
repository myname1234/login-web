package com.example.loginweb.service;

import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;
import java.util.Optional;

@Service
public class UserService {

    private final Map<String, String> users = Map.of(
            "demo", "123456",
            "admin", "admin123"
    );

    public Optional<String> authenticate(String username, String password) {
        if (username == null || password == null) {
            return Optional.empty();
        }
        String name = username.trim();
        String stored = users.get(name);
        if (stored == null || !constantTimeEquals(stored, password)) {
            return Optional.empty();
        }
        return Optional.of(name);
    }

    private boolean constantTimeEquals(String expected, String actual) {
        return MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                actual.getBytes(StandardCharsets.UTF_8));
    }
}
