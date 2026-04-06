package com.tuition.repository;

import com.tuition.model.TutorProfile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface TutorProfileRepository extends JpaRepository<TutorProfile, Long> {
    Optional<TutorProfile> findByUserId(Long userId);
    List<TutorProfile> findByIsApproved(Boolean isApproved);
    List<TutorProfile> findByIsApprovedAndIsFeatured(Boolean isApproved, Boolean isFeatured);
}
