package com.tuition.repository;

import com.tuition.model.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByStudentIdOrderByDateDesc(Long studentId);
    List<Attendance> findByTutorIdOrderByDateDesc(Long tutorId);
    List<Attendance> findAllByOrderByDateDesc();
    long countByStudentIdAndStatus(Long studentId, Attendance.Status status);
}
