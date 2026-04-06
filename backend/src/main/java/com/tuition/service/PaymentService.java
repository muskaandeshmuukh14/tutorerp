package com.tuition.service;

import com.tuition.model.*;
import com.tuition.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final BookingRepository bookingRepository;
    private final NotificationRepository notificationRepository;

    @Transactional
    public Payment createPayment(Map<String, Object> data) {
        Booking booking = bookingRepository.findById(Long.valueOf(data.get("bookingId").toString()))
                .orElseThrow(() -> new RuntimeException("Booking not found"));
        Payment payment = Payment.builder()
                .booking(booking).student(booking.getStudent()).tutor(booking.getTutor())
                .amount(new BigDecimal(data.get("amount").toString()))
                .paymentMethod(data.containsKey("paymentMethod")
                        ? Payment.PaymentMethod.valueOf((String) data.get("paymentMethod"))
                        : Payment.PaymentMethod.ONLINE)
                .description(data.containsKey("description") ? (String) data.get("description") : null)
                .dueDate(data.containsKey("dueDate") ? LocalDate.parse((String) data.get("dueDate")) : null)
                .build();
        payment = paymentRepository.save(payment);

        notificationRepository.save(Notification.builder()
                .user(booking.getStudent()).type(Notification.Type.PAYMENT)
                .title("Payment Due")
                .message("A payment of ₹" + payment.getAmount() + " is due for your " + booking.getSubject() + " sessions.")
                .referenceId(payment.getId()).build());
        return payment;
    }

    @Transactional
    public Payment markAsPaid(Long paymentId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new RuntimeException("Payment not found"));
        payment.setStatus(Payment.Status.PAID);
        payment.setTransactionId("TXN-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        payment.setPaidAt(LocalDateTime.now());
        payment = paymentRepository.save(payment);

        notificationRepository.save(Notification.builder()
                .user(payment.getTutor()).type(Notification.Type.PAYMENT)
                .title("Payment Received ✓")
                .message("₹" + payment.getAmount() + " received from " + payment.getStudent().getName()
                        + ". Transaction ID: " + payment.getTransactionId())
                .referenceId(payment.getId()).build());
        return payment;
    }

    public List<Payment> getPaymentsByStudent(Long studentId) {
        return paymentRepository.findByStudentIdOrderByCreatedAtDesc(studentId);
    }

    public List<Payment> getPaymentsByTutor(Long tutorId) {
        return paymentRepository.findByTutorIdOrderByCreatedAtDesc(tutorId);
    }

    public List<Payment> getAllPayments() {
        return paymentRepository.findAllByOrderByCreatedAtDesc();
    }

    public BigDecimal getTutorEarnings(Long tutorId) {
        return paymentRepository.sumPaidByTutorId(tutorId);
    }

    public BigDecimal getTotalRevenue() {
        return paymentRepository.totalRevenue();
    }
}
