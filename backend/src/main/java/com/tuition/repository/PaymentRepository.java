package com.tuition.repository;

import com.tuition.model.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.math.BigDecimal;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findByStudentIdOrderByCreatedAtDesc(Long studentId);
    List<Payment> findByTutorIdOrderByCreatedAtDesc(Long tutorId);
    List<Payment> findAllByOrderByCreatedAtDesc();
    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.tutor.id = :tutorId AND p.status = 'PAID'")
    BigDecimal sumPaidByTutorId(Long tutorId);
    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.status = 'PAID'")
    BigDecimal totalRevenue();
}
