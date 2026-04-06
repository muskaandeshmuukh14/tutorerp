package com.tuition.controller;

import com.tuition.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {
    private final PaymentService paymentService;

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Map<String, Object> data) {
        try { return ResponseEntity.ok(paymentService.createPayment(data)); }
        catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @GetMapping
    public ResponseEntity<?> getAll() { return ResponseEntity.ok(paymentService.getAllPayments()); }

    @GetMapping("/student/{id}")
    public ResponseEntity<?> getByStudent(@PathVariable Long id) {
        return ResponseEntity.ok(paymentService.getPaymentsByStudent(id));
    }

    @GetMapping("/tutor/{id}")
    public ResponseEntity<?> getByTutor(@PathVariable Long id) {
        return ResponseEntity.ok(paymentService.getPaymentsByTutor(id));
    }

    @PutMapping("/{id}/pay")
    public ResponseEntity<?> markPaid(@PathVariable Long id) {
        try { return ResponseEntity.ok(paymentService.markAsPaid(id)); }
        catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @GetMapping("/tutor/{id}/earnings")
    public ResponseEntity<?> tutorEarnings(@PathVariable Long id) {
        return ResponseEntity.ok(Map.of("earnings", paymentService.getTutorEarnings(id)));
    }

    @GetMapping("/admin/revenue")
    public ResponseEntity<?> totalRevenue() {
        return ResponseEntity.ok(Map.of("revenue", paymentService.getTotalRevenue()));
    }
}
