package com.tuition.service;

import com.tuition.model.*;
import com.tuition.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final BookingRepository bookingRepository;
    private final UserService userService;

    @Transactional
    public Review createReview(Long studentId, Map<String, Object> data) {
        Long bookingId = Long.valueOf(data.get("bookingId").toString());
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Booking not found"));
        if (!booking.getStudent().getId().equals(studentId))
            throw new RuntimeException("Not authorized");
        if (booking.getStatus() != Booking.Status.COMPLETED)
            throw new RuntimeException("Can only review completed bookings");
        if (reviewRepository.findByBookingId(bookingId).isPresent())
            throw new RuntimeException("Already reviewed");

        Review review = Review.builder()
                .booking(booking).student(booking.getStudent()).tutor(booking.getTutor())
                .rating(((Number) data.get("rating")).intValue())
                .comment((String) data.getOrDefault("comment", ""))
                .build();
        review = reviewRepository.save(review);
        userService.recalculateTutorRating(booking.getTutor().getId());
        return review;
    }

    public List<Review> getReviewsByTutor(Long tutorId) {
        return reviewRepository.findByTutorIdOrderByCreatedAtDesc(tutorId);
    }
}
