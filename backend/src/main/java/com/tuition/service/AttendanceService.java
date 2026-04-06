package com.tuition.service;

import com.tuition.model.*;
import com.tuition.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final BookingRepository bookingRepository;
    private final TutorProfileRepository tutorProfileRepository;

    @Transactional
    public Attendance markAttendance(Map<String, Object> data) {
        Booking booking = bookingRepository.findById(Long.valueOf(data.get("bookingId").toString()))
                .orElseThrow(() -> new RuntimeException("Booking not found"));

        Attendance.Status status = Attendance.Status.valueOf((String) data.get("status"));
        int duration = data.containsKey("durationMinutes")
                ? ((Number) data.get("durationMinutes")).intValue() : 60;

        Attendance att = Attendance.builder()
                .booking(booking).student(booking.getStudent()).tutor(booking.getTutor())
                .date(LocalDate.parse((String) data.get("date")))
                .status(status).remarks((String) data.getOrDefault("remarks", ""))
                .durationMinutes(duration).build();
        att = attendanceRepository.save(att);

        if (status == Attendance.Status.PRESENT) {
            tutorProfileRepository.findByUserId(booking.getTutor().getId()).ifPresent(profile -> {
                profile.setTotalSessions(profile.getTotalSessions() + 1);
                tutorProfileRepository.save(profile);
            });
        }
        return att;
    }

    public List<Attendance> getAttendanceByStudent(Long studentId) {
        return attendanceRepository.findByStudentIdOrderByDateDesc(studentId);
    }

    public List<Attendance> getAttendanceByTutor(Long tutorId) {
        return attendanceRepository.findByTutorIdOrderByDateDesc(tutorId);
    }

    public List<Attendance> getAllAttendance() {
        return attendanceRepository.findAllByOrderByDateDesc();
    }
}
