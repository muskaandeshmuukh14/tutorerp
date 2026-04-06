import axios from 'axios';

const API = axios.create({ baseURL: '/api' });

API.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

API.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// Auth
export const register = (data)    => API.post('/auth/register', data);
export const login    = (data)    => API.post('/auth/login', data);

// Users
export const getAllUsers          = ()         => API.get('/users');
export const getUserById          = (id)       => API.get(`/users/${id}`);
export const toggleUserStatus     = (id)       => API.put(`/users/${id}/toggle-status`);
export const getApprovedTutors    = ()         => API.get('/users/tutors/approved');
export const approveTutor         = (userId)   => API.put(`/users/tutors/${userId}/approve`);
export const toggleFeaturedTutor  = (userId)   => API.put(`/users/tutors/${userId}/toggle-featured`);
export const getTutorProfile      = (userId)   => API.get(`/users/tutor-profile/${userId}`);
export const updateTutorProfile   = (userId, d)=> API.put(`/users/tutor-profile/${userId}`, d);
export const getStudentProfile    = (userId)   => API.get(`/users/student-profile/${userId}`);
export const updateStudentProfile = (userId, d)=> API.put(`/users/student-profile/${userId}`, d);

// Bookings
export const createBooking        = (data)       => API.post('/bookings', data);
export const getAllBookings        = ()           => API.get('/bookings');
export const getBookingsByStudent = (id)         => API.get(`/bookings/student/${id}`);
export const getBookingsByTutor   = (id)         => API.get(`/bookings/tutor/${id}`);
export const updateBookingStatus  = (id, status, reason) => API.put(`/bookings/${id}/status`, { status, reason });
export const cancelBooking        = (id, requesterId) => API.put(`/bookings/${id}/cancel`, { requesterId });

// Attendance
export const markAttendance       = (data) => API.post('/attendance', data);
export const getAllAttendance      = ()     => API.get('/attendance');
export const getAttendanceByStudent = (id) => API.get(`/attendance/student/${id}`);
export const getAttendanceByTutor   = (id) => API.get(`/attendance/tutor/${id}`);

// Payments
export const createPayment        = (data) => API.post('/payments', data);
export const getAllPayments        = ()     => API.get('/payments');
export const getPaymentsByStudent = (id)   => API.get(`/payments/student/${id}`);
export const getPaymentsByTutor   = (id)   => API.get(`/payments/tutor/${id}`);
export const markPaymentPaid      = (id)   => API.put(`/payments/${id}/pay`);
export const getTutorEarnings     = (id)   => API.get(`/payments/tutor/${id}/earnings`);
export const getTotalRevenue      = ()     => API.get('/payments/admin/revenue');

// Notifications
export const getNotifications     = (userId) => API.get(`/notifications/user/${userId}`);
export const getUnreadCount       = (userId) => API.get(`/notifications/user/${userId}/unread-count`);
export const markNotifRead        = (id)     => API.put(`/notifications/${id}/read`);
export const markAllNotifRead     = (userId) => API.put(`/notifications/user/${userId}/read-all`);

// Reviews
export const createReview         = (data)    => API.post('/reviews', data);
export const getReviewsByTutor    = (tutorId) => API.get(`/reviews/tutor/${tutorId}`);
