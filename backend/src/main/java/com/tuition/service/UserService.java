package com.tuition.service;

import com.tuition.model.*;
import com.tuition.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final TutorProfileRepository tutorProfileRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final ReviewRepository reviewRepository;

    public List<User> getAllUsers() { return userRepository.findAll(); }

    public List<User> getUsersByRole(String role) {
        return userRepository.findByRole(User.Role.valueOf(role.toUpperCase()));
    }

    public User getUserById(Long id) {
        return userRepository.findById(id).orElseThrow(() -> new RuntimeException("User not found"));
    }

    @Transactional
    public void toggleUserStatus(Long id) {
        User user = getUserById(id);
        user.setIsActive(!Boolean.TRUE.equals(user.getIsActive()));
        userRepository.save(user);
    }

    public TutorProfile getTutorProfile(Long userId) {
        return tutorProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Tutor profile not found"));
    }

    @Transactional
    public TutorProfile updateTutorProfile(Long userId, Map<String, Object> data) {
        TutorProfile profile = tutorProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Profile not found"));
        if (data.containsKey("subjects"))        profile.setSubjects((String) data.get("subjects"));
        if (data.containsKey("qualification"))   profile.setQualification((String) data.get("qualification"));
        if (data.containsKey("experienceYears")) profile.setExperienceYears(((Number) data.get("experienceYears")).intValue());
        if (data.containsKey("hourlyRate"))      profile.setHourlyRate(new BigDecimal(data.get("hourlyRate").toString()));
        if (data.containsKey("location"))        profile.setLocation((String) data.get("location"));
        if (data.containsKey("bio"))             profile.setBio((String) data.get("bio"));
        if (data.containsKey("languages"))       profile.setLanguages((String) data.get("languages"));
        if (data.containsKey("teachingMode"))    profile.setTeachingMode(TutorProfile.TeachingMode.valueOf((String) data.get("teachingMode")));
        return tutorProfileRepository.save(profile);
    }

    public StudentProfile getStudentProfile(Long userId) {
        return studentProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Student profile not found"));
    }

    @Transactional
    public StudentProfile updateStudentProfile(Long userId, Map<String, Object> data) {
        StudentProfile profile = studentProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Profile not found"));
        if (data.containsKey("grade"))          profile.setGrade((String) data.get("grade"));
        if (data.containsKey("subjectsNeeded")) profile.setSubjectsNeeded((String) data.get("subjectsNeeded"));
        if (data.containsKey("location"))       profile.setLocation((String) data.get("location"));
        if (data.containsKey("parentName"))     profile.setParentName((String) data.get("parentName"));
        if (data.containsKey("parentPhone"))    profile.setParentPhone((String) data.get("parentPhone"));
        if (data.containsKey("board"))          profile.setBoard((String) data.get("board"));
        if (data.containsKey("schoolName"))     profile.setSchoolName((String) data.get("schoolName"));
        return studentProfileRepository.save(profile);
    }

    public List<TutorProfile> getApprovedTutors() {
        return tutorProfileRepository.findByIsApproved(true);
    }

    @Transactional
    public TutorProfile approveTutor(Long userId) {
        TutorProfile profile = tutorProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Tutor profile not found"));
        profile.setIsApproved(true);
        return tutorProfileRepository.save(profile);
    }

    @Transactional
    public TutorProfile toggleFeatured(Long userId) {
        TutorProfile profile = tutorProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("Tutor profile not found"));
        profile.setIsFeatured(!Boolean.TRUE.equals(profile.getIsFeatured()));
        return tutorProfileRepository.save(profile);
    }

    @Transactional
    public void recalculateTutorRating(Long tutorId) {
        tutorProfileRepository.findByUserId(tutorId).ifPresent(profile -> {
            Double avg = reviewRepository.avgRatingByTutorId(tutorId);
            profile.setRating(BigDecimal.valueOf(avg != null ? avg : 0).setScale(2, RoundingMode.HALF_UP));
            tutorProfileRepository.save(profile);
        });
    }
}
