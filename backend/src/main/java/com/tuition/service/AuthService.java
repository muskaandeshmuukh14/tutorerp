package com.tuition.service;

import com.tuition.config.JwtUtil;
import com.tuition.model.*;
import com.tuition.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final TutorProfileRepository tutorProfileRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    @Transactional
    public Map<String, Object> register(Map<String, String> req) {
        String email = req.get("email");
        if (email == null || email.isBlank()) throw new RuntimeException("Email is required");
        if (userRepository.existsByEmail(email)) throw new RuntimeException("Email already registered");

        User user = User.builder()
                .name(req.get("name"))
                .email(email.toLowerCase().trim())
                .password(passwordEncoder.encode(req.get("password")))
                .phone(req.get("phone"))
                .role(User.Role.valueOf(req.getOrDefault("role", "STUDENT").toUpperCase()))
                .build();
        user.prePersist();
        userRepository.save(user);

        if (user.getRole() == User.Role.TUTOR) {
            tutorProfileRepository.save(TutorProfile.builder().user(user).build());
        } else if (user.getRole() == User.Role.STUDENT) {
            studentProfileRepository.save(StudentProfile.builder().user(user).build());
        }

        String token = jwtUtil.generateToken(user.getEmail(), user.getRole().name());
        Map<String, Object> result = new HashMap<>();
        result.put("token", token);
        result.put("user", buildUserMap(user));
        return result;
    }

    public Map<String, Object> login(Map<String, String> req) {
        User user = userRepository.findByEmail(req.get("email").toLowerCase().trim())
                .orElseThrow(() -> new RuntimeException("Invalid credentials"));
        if (!passwordEncoder.matches(req.get("password"), user.getPassword()))
            throw new RuntimeException("Invalid credentials");
        if (!Boolean.TRUE.equals(user.getIsActive()))
            throw new RuntimeException("Your account has been deactivated. Please contact admin.");

        String token = jwtUtil.generateToken(user.getEmail(), user.getRole().name());
        Map<String, Object> result = new HashMap<>();
        result.put("token", token);
        result.put("user", buildUserMap(user));
        return result;
    }

    private Map<String, Object> buildUserMap(User user) {
        Map<String, Object> m = new HashMap<>();
        m.put("id", user.getId());
        m.put("name", user.getName());
        m.put("email", user.getEmail());
        m.put("role", user.getRole());
        m.put("phone", user.getPhone());
        m.put("avatarInitials", user.getAvatarInitials());
        return m;
    }
}
