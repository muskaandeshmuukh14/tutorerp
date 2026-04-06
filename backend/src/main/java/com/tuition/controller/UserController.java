package com.tuition.controller;

import com.tuition.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {
    private final UserService userService;

    @GetMapping
    public ResponseEntity<?> getAll() { return ResponseEntity.ok(userService.getAllUsers()); }

    @GetMapping("/role/{role}")
    public ResponseEntity<?> getByRole(@PathVariable String role) {
        return ResponseEntity.ok(userService.getUsersByRole(role));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getById(@PathVariable Long id) {
        try { return ResponseEntity.ok(userService.getUserById(id)); }
        catch (Exception e) { return ResponseEntity.notFound().build(); }
    }

    @PutMapping("/{id}/toggle-status")
    public ResponseEntity<?> toggleStatus(@PathVariable Long id) {
        userService.toggleUserStatus(id);
        return ResponseEntity.ok(Map.of("message", "Status updated"));
    }

    @GetMapping("/tutors/approved")
    public ResponseEntity<?> getApprovedTutors() {
        return ResponseEntity.ok(userService.getApprovedTutors());
    }

    @PutMapping("/tutors/{userId}/approve")
    public ResponseEntity<?> approveTutor(@PathVariable Long userId) {
        try { return ResponseEntity.ok(userService.approveTutor(userId)); }
        catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @PutMapping("/tutors/{userId}/toggle-featured")
    public ResponseEntity<?> toggleFeatured(@PathVariable Long userId) {
        try { return ResponseEntity.ok(userService.toggleFeatured(userId)); }
        catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @GetMapping("/tutor-profile/{userId}")
    public ResponseEntity<?> getTutorProfile(@PathVariable Long userId) {
        try { return ResponseEntity.ok(userService.getTutorProfile(userId)); }
        catch (Exception e) { return ResponseEntity.notFound().build(); }
    }

    @PutMapping("/tutor-profile/{userId}")
    public ResponseEntity<?> updateTutorProfile(@PathVariable Long userId, @RequestBody Map<String, Object> data) {
        try { return ResponseEntity.ok(userService.updateTutorProfile(userId, data)); }
        catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @GetMapping("/student-profile/{userId}")
    public ResponseEntity<?> getStudentProfile(@PathVariable Long userId) {
        try { return ResponseEntity.ok(userService.getStudentProfile(userId)); }
        catch (Exception e) { return ResponseEntity.notFound().build(); }
    }

    @PutMapping("/student-profile/{userId}")
    public ResponseEntity<?> updateStudentProfile(@PathVariable Long userId, @RequestBody Map<String, Object> data) {
        try { return ResponseEntity.ok(userService.updateStudentProfile(userId, data)); }
        catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }
}
