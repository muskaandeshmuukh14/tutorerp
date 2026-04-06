package com.tuition.repository;

import com.tuition.model.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BookingRepository extends JpaRepository<Booking, Long> {
    List<Booking> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    List<Booking> findByTutorIdOrderByCreatedAtDesc(Long tutorId);
    List<Booking> findAllByOrderByCreatedAtDesc();
    long countByStatus(Booking.Status status);
}
