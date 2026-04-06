package com.tuition.service;

import com.tuition.model.*;
import com.tuition.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class BookingService {

    private final BookingRepository bookingRepository;
    private final UserRepository userRepository;
    private final NotificationRepository notificationRepository;

    @Transactional
    public Booking createBooking(Long studentId, Map<String, Object> data) {
        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new RuntimeException("Student not found"));
        User tutor = userRepository.findById(Long.valueOf(data.get("tutorId").toString()))
                .orElseThrow(() -> new RuntimeException("Tutor not found"));

        LocalTime start = LocalTime.parse((String) data.get("startTime"));
        LocalTime end   = LocalTime.parse((String) data.get("endTime"));
        long minutes    = ChronoUnit.MINUTES.between(start, end);
        BigDecimal hours = BigDecimal.valueOf(minutes).divide(BigDecimal.valueOf(60), 2, java.math.RoundingMode.HALF_UP);

        Booking booking = Booking.builder()
                .student(student).tutor(tutor)
                .subject((String) data.get("subject"))
                .scheduleDate(LocalDate.parse((String) data.get("scheduleDate")))
                .startTime(start).endTime(end)
                .totalHours(hours)
                .notes((String) data.getOrDefault("notes", ""))
                .sessionType(data.containsKey("sessionType")
                        ? Booking.SessionType.valueOf((String) data.get("sessionType"))
                        : Booking.SessionType.HOME)
                .build();
        booking = bookingRepository.save(booking);

        notificationRepository.save(Notification.builder()
                .user(tutor).type(Notification.Type.BOOKING)
                .title("New Booking Request")
                .message(student.getName() + " wants to book you for " + booking.getSubject())
                .referenceId(booking.getId()).build());
        return booking;
    }

    public List<Booking> getBookingsByStudent(Long studentId) {
        return bookingRepository.findByStudentIdOrderByCreatedAtDesc(studentId);
    }

    public List<Booking> getBookingsByTutor(Long tutorId) {
        return bookingRepository.findByTutorIdOrderByCreatedAtDesc(tutorId);
    }

    public List<Booking> getAllBookings() {
        return bookingRepository.findAllByOrderByCreatedAtDesc();
    }

    @Transactional
    public Booking updateStatus(Long bookingId, String status, String reason) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));
        Booking.Status newStatus = Booking.Status.valueOf(status.toUpperCase());
        booking.setStatus(newStatus);
        if (reason != null && !reason.isBlank()) booking.setRejectionReason(reason);
        booking = bookingRepository.save(booking);

        String notifTitle = "Booking " + status.charAt(0) + status.substring(1).toLowerCase();
        String notifMsg;
        if (newStatus == Booking.Status.ACCEPTED)
            notifMsg = "Great news! Your booking for " + booking.getSubject() + " has been accepted by " + booking.getTutor().getName();
        else if (newStatus == Booking.Status.REJECTED)
            notifMsg = "Your booking for " + booking.getSubject() + " was not accepted." + (reason != null ? " Reason: " + reason : "");
        else if (newStatus == Booking.Status.COMPLETED)
            notifMsg = "Your session for " + booking.getSubject() + " has been marked as completed.";
        else
            notifMsg = "Your booking for " + booking.getSubject() + " status updated to " + status.toLowerCase();

        notificationRepository.save(Notification.builder()
                .user(booking.getStudent()).type(Notification.Type.BOOKING)
                .title(notifTitle).message(notifMsg)
                .referenceId(booking.getId()).build());
        return booking;
    }

    @Transactional
    public Booking cancelBooking(Long bookingId, Long requesterId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));
        if (!booking.getStudent().getId().equals(requesterId))
            throw new RuntimeException("Not authorized to cancel this booking");
        booking.setStatus(Booking.Status.CANCELLED);
        return bookingRepository.save(booking);
    }
}
