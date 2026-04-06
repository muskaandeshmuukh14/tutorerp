package com.tuition.controller;

import com.tuition.service.AttendanceService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/attendance")
@RequiredArgsConstructor
public class AttendanceController {
    private final AttendanceService attendanceService;

    @PostMapping
    public ResponseEntity<?> mark(@RequestBody Map<String, Object> data) {
        try { return ResponseEntity.ok(attendanceService.markAttendance(data)); }
        catch (Exception e) { return ResponseEntity.badRequest().body(Map.of("error", e.getMessage())); }
    }

    @GetMapping
    public ResponseEntity<?> getAll() { return ResponseEntity.ok(attendanceService.getAllAttendance()); }

    @GetMapping("/student/{id}")
    public ResponseEntity<?> getByStudent(@PathVariable Long id) {
        return ResponseEntity.ok(attendanceService.getAttendanceByStudent(id));
    }

    @GetMapping("/tutor/{id}")
    public ResponseEntity<?> getByTutor(@PathVariable Long id) {
        return ResponseEntity.ok(attendanceService.getAttendanceByTutor(id));
    }
}
