package com.tuition.controller;

import com.tuition.service.ReviewService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/reviews")
@RequiredArgsConstructor
public class ReviewController {
    private final ReviewService reviewService;

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Map<String, Object> data) {
        try {
            Long studentId = Long.valueOf(data.get("studentId").toString());
            return ResponseEntity.ok(reviewService.createReview(studentId, data));
        } catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @GetMapping("/tutor/{tutorId}")
    public ResponseEntity<?> getByTutor(@PathVariable Long tutorId) {
        return ResponseEntity.ok(reviewService.getReviewsByTutor(tutorId));
    }
}
