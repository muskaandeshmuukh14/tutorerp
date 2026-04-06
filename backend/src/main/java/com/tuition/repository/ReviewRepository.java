package com.tuition.repository;

import com.tuition.model.Review;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByTutorIdOrderByCreatedAtDesc(Long tutorId);
    Optional<Review> findByBookingId(Long bookingId);
    @Query("SELECT COALESCE(AVG(r.rating), 0) FROM Review r WHERE r.tutor.id = :tutorId")
    Double avgRatingByTutorId(Long tutorId);
}
