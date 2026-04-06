import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from '../components/common/Sidebar';
import { TopBar, PageShell, StatCard, Badge, Alert, EmptyState, Modal, StarRating, formatDate, formatTime, formatCurrency } from '../components/common/UI';
import { useAuth } from '../context/AuthContext';
import {
  getApprovedTutors, createBooking, getBookingsByStudent, cancelBooking,
  getAttendanceByStudent, getPaymentsByStudent, markPaymentPaid,
  getNotifications, markAllNotifRead, markNotifRead,
  getStudentProfile, updateStudentProfile,
  getUnreadCount, createReview, getReviewsByTutor
} from '../services/api';

const TAB_TITLES = {
  home: 'Overview', tutors: 'Find Tutors', bookings: 'My Bookings',
  attendance: 'Attendance', payments: 'Payments', notifications: 'Notifications', profile: 'My Profile'
};

export default function StudentDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('home');
  const [tutors, setTutors] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [profile, setProfile] = useState({});
  const [unreadCount, setUnreadCount] = useState(0);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  // Booking modal state
  const [bookingModal, setBookingModal] = useState(false);
  const [selectedTutor, setSelectedTutor] = useState(null);
  const [bookingForm, setBookingForm] = useState({ subject: '', scheduleDate: '', startTime: '', endTime: '', notes: '', sessionType: 'HOME' });

  // Review modal
  const [reviewModal, setReviewModal] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });

  // Tutor detail modal
  const [tutorDetailModal, setTutorDetailModal] = useState(null);
  const [tutorReviews, setTutorReviews] = useState([]);

  const showMsg = (type, text) => { setMsg({ type, text }); setTimeout(() => setMsg({ type: '', text: '' }), 4000); };

  const loadUnread = useCallback(() => {
    getUnreadCount(user.id).then(r => setUnreadCount(r.data.count)).catch(() => {});
  }, [user.id]);

  useEffect(() => {
    loadUnread();
    const interval = setInterval(loadUnread, 30000);
    return () => clearInterval(interval);
  }, [loadUnread]);

  useEffect(() => {
    const id = user.id;
    if (tab === 'tutors')        getApprovedTutors().then(r => setTutors(r.data));
    if (tab === 'bookings')      getBookingsByStudent(id).then(r => setBookings(r.data));
    if (tab === 'attendance')    getAttendanceByStudent(id).then(r => setAttendance(r.data));
    if (tab === 'payments')      getPaymentsByStudent(id).then(r => setPayments(r.data));
    if (tab === 'notifications') getNotifications(id).then(r => { setNotifications(r.data); loadUnread(); });
    if (tab === 'profile')       getStudentProfile(id).then(r => setProfile(r.data)).catch(() => {});
    if (tab === 'home') {
      getBookingsByStudent(id).then(r => setBookings(r.data));
      getPaymentsByStudent(id).then(r => setPayments(r.data));
      getAttendanceByStudent(id).then(r => setAttendance(r.data));
    }
  }, [tab, user.id, loadUnread]);

  const openBookingModal = (tutor) => {
    setSelectedTutor(tutor);
    setBookingForm({ subject: '', scheduleDate: '', startTime: '', endTime: '', notes: '', sessionType: 'HOME' });
    setBookingModal(true);
  };

  const submitBooking = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await createBooking({ ...bookingForm, studentId: user.id, tutorId: selectedTutor.user?.id });
      setBookingModal(false);
      showMsg('success', `Booking request sent to ${selectedTutor.user?.name}!`);
      if (tab === 'bookings') getBookingsByStudent(user.id).then(r => setBookings(r.data));
    } catch (err) {
      showMsg('error', err.response?.data?.error || 'Failed to send booking.');
    } finally { setLoading(false); }
  };

  const handleCancel = async (bookingId) => {
    if (!window.confirm('Cancel this booking?')) return;
    try {
      await cancelBooking(bookingId, user.id);
      getBookingsByStudent(user.id).then(r => setBookings(r.data));
      showMsg('success', 'Booking cancelled.');
    } catch (err) { showMsg('error', 'Failed to cancel.'); }
  };

  const handlePay = async (paymentId) => {
    setLoading(true);
    try {
      await markPaymentPaid(paymentId);
      getPaymentsByStudent(user.id).then(r => setPayments(r.data));
      showMsg('success', 'Payment successful! 🎉');
    } catch { showMsg('error', 'Payment failed.'); }
    finally { setLoading(false); }
  };

  const handleMarkAllRead = async () => {
    await markAllNotifRead(user.id);
    setNotifications(n => n.map(x => ({ ...x, isRead: true })));
    setUnreadCount(0);
  };

  const handleNotifClick = async (notif) => {
    if (!notif.isRead) {
      await markNotifRead(notif.id);
      setNotifications(n => n.map(x => x.id === notif.id ? { ...x, isRead: true } : x));
      setUnreadCount(c => Math.max(0, c - 1));
    }
  };

  const openTutorDetail = async (tutor) => {
    setTutorDetailModal(tutor);
    const reviews = await getReviewsByTutor(tutor.user?.id).catch(() => ({ data: [] }));
    setTutorReviews(reviews.data);
  };

  const submitReview = async e => {
    e.preventDefault();
    try {
      await createReview({ ...reviewForm, studentId: user.id, bookingId: reviewModal.id });
      setReviewModal(null);
      showMsg('success', 'Review submitted! Thank you.');
      getBookingsByStudent(user.id).then(r => setBookings(r.data));
    } catch (err) { showMsg('error', err.response?.data?.error || 'Failed to submit review.'); }
  };

  const saveProfile = async e => {
    e.preventDefault();
    try {
      await updateStudentProfile(user.id, profile);
      showMsg('success', 'Profile updated successfully!');
    } catch { showMsg('error', 'Failed to update profile.'); }
  };

  const presentCount    = attendance.filter(a => a.status === 'PRESENT').length;
  const absentCount     = attendance.filter(a => a.status === 'ABSENT').length;
  const pendingPayments = payments.filter(p => p.status === 'PENDING').length;
  const totalPaid       = payments.filter(p => p.status === 'PAID').reduce((s, p) => s + Number(p.amount), 0);

  return (
    <PageShell
      sidebar={<Sidebar activeTab={tab} setActiveTab={setTab} unreadCount={unreadCount} />}
      topbar={<TopBar title={TAB_TITLES[tab]} subtitle={`Welcome, ${user.name}`} />}
    >
      {msg.text && <Alert type={msg.type}>{msg.text}</Alert>}

      {/* ── HOME ── */}
      {tab === 'home' && (
        <>
          <div className="welcome-banner mb-24">
            <div className="welcome-greeting">Good to see you 👋</div>
            <div className="welcome-name">{user.name}</div>
            <div className="welcome-desc">Here's a summary of your learning journey.</div>
          </div>

          <div className="stat-grid">
            <StatCard icon="📅" value={bookings.length}    label="Total Bookings"   color="gold" />
            <StatCard icon="✅" value={presentCount}        label="Classes Attended" color="green" />
            <StatCard icon="❌" value={absentCount}         label="Classes Missed"   color="red" />
            <StatCard icon="💳" value={formatCurrency(totalPaid)} label="Total Paid" color="purple" />
            <StatCard icon="⏳" value={pendingPayments}    label="Pending Payments" color="blue" />
            <StatCard icon="📚" value={bookings.filter(b => b.status === 'ACCEPTED').length} label="Active Sessions" color="green" />
          </div>

          <div className="grid-2" style={{ marginTop: 8 }}>
            <div className="card">
              <div className="card-header">
                <div><div className="card-title">Recent Bookings</div><div className="card-subtitle">Last 5 sessions</div></div>
                <button className="btn btn-ghost btn-sm" onClick={() => setTab('bookings')}>View All →</button>
              </div>
              {bookings.length === 0
                ? <EmptyState icon="📅" title="No bookings yet" desc="Find a tutor to get started" />
                : <div className="table-wrapper"><table>
                    <thead><tr><th>Tutor</th><th>Subject</th><th>Date</th><th>Status</th></tr></thead>
                    <tbody>{bookings.slice(0, 5).map(b => (
                      <tr key={b.id}>
                        <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{b.tutor?.name}</td>
                        <td>{b.subject}</td>
                        <td>{formatDate(b.scheduleDate)}</td>
                        <td><Badge status={b.status} /></td>
                      </tr>
                    ))}</tbody>
                  </table></div>
              }
            </div>

            <div className="card">
              <div className="card-header">
                <div><div className="card-title">Pending Payments</div><div className="card-subtitle">Pay to unlock sessions</div></div>
                <button className="btn btn-ghost btn-sm" onClick={() => setTab('payments')}>View All →</button>
              </div>
              {payments.filter(p => p.status === 'PENDING').length === 0
                ? <EmptyState icon="💳" title="All paid up!" desc="No pending payments" />
                : payments.filter(p => p.status === 'PENDING').slice(0, 4).map(p => (
                  <div key={p.id} className="flex-between" style={{ padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: '0.875rem' }}>{p.tutor?.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(p.createdAt)}</div>
                    </div>
                    <div className="flex-center gap-8">
                      <span style={{ fontWeight: 700, color: 'var(--accent)' }}>{formatCurrency(p.amount)}</span>
                      <button className="btn btn-success btn-sm" onClick={() => handlePay(p.id)} disabled={loading}>Pay</button>
                    </div>
                  </div>
                ))
              }
            </div>
          </div>
        </>
      )}

      {/* ── FIND TUTORS ── */}
      {tab === 'tutors' && (
        <>
          <div className="section-header">
            <div>
              <div className="section-title">Find Tutors</div>
              <div className="section-subtitle">{tutors.length} approved tutor{tutors.length !== 1 ? 's' : ''} available</div>
            </div>
          </div>

          {tutors.length === 0
            ? <EmptyState icon="🔍" title="No tutors available" desc="Check back soon for approved tutors" />
            : <div className="grid-auto">
                {tutors.map(t => (
                  <div key={t.id} className="tutor-card" onClick={() => openTutorDetail(t)}>
                    <div className="tutor-card-header">
                      <div className="tutor-avatar">{t.user?.avatarInitials || t.user?.name?.slice(0,2).toUpperCase()}</div>
                      <div>
                        <div className="tutor-card-name">{t.user?.name}</div>
                        <div className="tutor-card-qual">{t.qualification || 'Tutor'}</div>
                        <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <StarRating rating={t.rating} />
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>({t.totalSessions} sessions)</span>
                        </div>
                      </div>
                    </div>

                    <div className="tutor-tags">
                      {(t.subjects || '').split(',').filter(Boolean).map((s, i) => (
                        <span key={i} className="tag">{s.trim()}</span>
                      ))}
                    </div>

                    <div className="tutor-meta">
                      <div className="tutor-meta-item">📍 <strong>{t.location || 'N/A'}</strong></div>
                      <div className="tutor-meta-item">💰 <strong>{formatCurrency(t.hourlyRate)}/hr</strong></div>
                      <div className="tutor-meta-item">📅 <strong>{t.experienceYears} yrs exp</strong></div>
                      <div className="tutor-meta-item">🖥 <strong>{t.teachingMode || 'BOTH'}</strong></div>
                    </div>

                    {t.bio && <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 12, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{t.bio}</p>}

                    <button
                      className="btn btn-primary btn-full"
                      onClick={e => { e.stopPropagation(); openBookingModal(t); }}
                    >
                      Book Session
                    </button>
                  </div>
                ))}
              </div>
          }
        </>
      )}

      {/* ── BOOKINGS ── */}
      {tab === 'bookings' && (
        <>
          <div className="section-header">
            <div><div className="section-title">My Bookings</div><div className="section-subtitle">{bookings.length} total bookings</div></div>
            <button className="btn btn-primary" onClick={() => setTab('tutors')}>+ New Booking</button>
          </div>
          <div className="card">
            {bookings.length === 0
              ? <EmptyState icon="📅" title="No bookings yet" desc="Book a tutor session to get started" />
              : <div className="table-wrapper"><table>
                  <thead><tr><th>#</th><th>Tutor</th><th>Subject</th><th>Date</th><th>Time</th><th>Mode</th><th>Status</th><th>Action</th></tr></thead>
                  <tbody>{bookings.map(b => (
                    <tr key={b.id}>
                      <td style={{ color: 'var(--text-muted)' }}>#{b.id}</td>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{b.tutor?.name}</td>
                      <td>{b.subject}</td>
                      <td>{formatDate(b.scheduleDate)}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatTime(b.startTime)} – {formatTime(b.endTime)}</td>
                      <td><span className="tag" style={{ fontSize: '0.7rem' }}>{b.sessionType || 'HOME'}</span></td>
                      <td><Badge status={b.status} /></td>
                      <td>
                        <div className="action-row">
                          {b.status === 'PENDING' && (
                            <button className="btn btn-danger btn-sm" onClick={() => handleCancel(b.id)}>Cancel</button>
                          )}
                          {b.status === 'COMPLETED' && (
                            <button className="btn btn-purple btn-sm" onClick={() => setReviewModal(b)}>Review</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}</tbody>
                </table></div>
            }
          </div>
        </>
      )}

      {/* ── ATTENDANCE ── */}
      {tab === 'attendance' && (
        <>
          <div className="section-title mb-24">Attendance Record</div>
          <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <StatCard icon="✅" value={presentCount}                  label="Present"          color="green" />
            <StatCard icon="❌" value={absentCount}                   label="Absent"           color="red" />
            <StatCard icon="📊" value={attendance.length > 0 ? Math.round(presentCount / attendance.length * 100) + '%' : '—'} label="Attendance Rate" color="gold" />
          </div>
          <div className="card">
            {attendance.length === 0
              ? <EmptyState icon="✅" title="No attendance records" desc="Records appear after tutor marks attendance" />
              : <div className="table-wrapper"><table>
                  <thead><tr><th>#</th><th>Tutor</th><th>Date</th><th>Duration</th><th>Status</th><th>Remarks</th></tr></thead>
                  <tbody>{attendance.map(a => (
                    <tr key={a.id}>
                      <td style={{ color: 'var(--text-muted)' }}>#{a.id}</td>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{a.tutor?.name}</td>
                      <td>{formatDate(a.date)}</td>
                      <td>{a.durationMinutes || 60} min</td>
                      <td><Badge status={a.status} /></td>
                      <td style={{ color: 'var(--text-muted)' }}>{a.remarks || '—'}</td>
                    </tr>
                  ))}</tbody>
                </table></div>
            }
          </div>
        </>
      )}

      {/* ── PAYMENTS ── */}
      {tab === 'payments' && (
        <>
          <div className="section-title mb-24">Payments</div>
          <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
            <StatCard icon="💳" value={formatCurrency(totalPaid)} label="Total Paid"       color="green" />
            <StatCard icon="⏳" value={pendingPayments}           label="Pending Payments" color="red" />
            <StatCard icon="🧾" value={payments.length}           label="Total Records"    color="gold" />
          </div>
          <div className="card">
            {payments.length === 0
              ? <EmptyState icon="💳" title="No payment records" desc="Payment records will appear here once created by admin" />
              : <div className="table-wrapper"><table>
                  <thead><tr><th>#</th><th>Tutor</th><th>Amount</th><th>Method</th><th>Status</th><th>Transaction</th><th>Paid On</th><th>Action</th></tr></thead>
                  <tbody>{payments.map(p => (
                    <tr key={p.id}>
                      <td style={{ color: 'var(--text-muted)' }}>#{p.id}</td>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{p.tutor?.name}</td>
                      <td style={{ fontWeight: 700, color: 'var(--accent)' }}>{formatCurrency(p.amount)}</td>
                      <td><span className="tag" style={{ fontSize: '0.7rem' }}>{p.paymentMethod}</span></td>
                      <td><Badge status={p.status} /></td>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{p.transactionId || '—'}</td>
                      <td>{formatDate(p.paidAt)}</td>
                      <td>{p.status === 'PENDING' && (
                        <button className="btn btn-success btn-sm" onClick={() => handlePay(p.id)} disabled={loading}>Pay Now</button>
                      )}</td>
                    </tr>
                  ))}</tbody>
                </table></div>
            }
          </div>
        </>
      )}

      {/* ── NOTIFICATIONS ── */}
      {tab === 'notifications' && (
        <>
          <div className="section-header mb-24">
            <div><div className="section-title">Notifications</div><div className="section-subtitle">{unreadCount} unread</div></div>
            {unreadCount > 0 && <button className="btn btn-ghost btn-sm" onClick={handleMarkAllRead}>Mark all as read</button>}
          </div>
          <div className="card">
            {notifications.length === 0
              ? <EmptyState icon="🔔" title="No notifications" desc="You're all caught up!" />
              : notifications.map(n => (
                <div key={n.id} className="notif-item" style={{ cursor: 'pointer' }} onClick={() => handleNotifClick(n)}>
                  <div className={`notif-dot${n.isRead ? ' read' : ''}`} />
                  <div style={{ flex: 1 }}>
                    <div className="notif-title">{n.title}</div>
                    <div className="notif-msg">{n.message}</div>
                    <div className="notif-time">{formatDate(n.createdAt)}</div>
                  </div>
                  <span className="tag" style={{ fontSize: '0.7rem', alignSelf: 'flex-start' }}>{n.type}</span>
                </div>
              ))
            }
          </div>
        </>
      )}

      {/* ── PROFILE ── */}
      {tab === 'profile' && (
        <>
          <div className="section-title mb-24">My Profile</div>
          <div className="grid-2">
            <div className="card">
              <div className="card-header"><div className="card-title">Account Info</div></div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 20 }}>
                <div className="user-avatar" style={{ width: 60, height: 60, fontSize: 22 }}>
                  {user.avatarInitials || user.name?.slice(0,2).toUpperCase()}
                </div>
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '1.1rem' }}>{user.name}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{user.email}</div>
                  <span className="badge badge-student" style={{ marginTop: 4 }}>Student</span>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><div className="card-title">Academic Profile</div></div>
              <form onSubmit={saveProfile}>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Grade / Class</label>
                    <input className="form-input" value={profile.grade || ''} onChange={e => setProfile({ ...profile, grade: e.target.value })} placeholder="e.g. 10th" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Board</label>
                    <input className="form-input" value={profile.board || ''} onChange={e => setProfile({ ...profile, board: e.target.value })} placeholder="CBSE / ICSE / SSC" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">School Name</label>
                  <input className="form-input" value={profile.schoolName || ''} onChange={e => setProfile({ ...profile, schoolName: e.target.value })} placeholder="Your school" />
                </div>
                <div className="form-group">
                  <label className="form-label">Subjects Needed</label>
                  <input className="form-input" value={profile.subjectsNeeded || ''} onChange={e => setProfile({ ...profile, subjectsNeeded: e.target.value })} placeholder="Math, Science, English" />
                </div>
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input className="form-input" value={profile.location || ''} onChange={e => setProfile({ ...profile, location: e.target.value })} placeholder="Pune, Maharashtra" />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Parent Name</label>
                    <input className="form-input" value={profile.parentName || ''} onChange={e => setProfile({ ...profile, parentName: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Parent Phone</label>
                    <input className="form-input" value={profile.parentPhone || ''} onChange={e => setProfile({ ...profile, parentPhone: e.target.value })} />
                  </div>
                </div>
                <button className="btn btn-primary" type="submit">Save Profile</button>
              </form>
            </div>
          </div>
        </>
      )}

      {/* Booking Modal */}
      {bookingModal && selectedTutor && (
        <Modal title={`Book ${selectedTutor.user?.name}`} onClose={() => setBookingModal(false)}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px', background: 'var(--bg-input)', borderRadius: 'var(--radius-md)', marginBottom: 20 }}>
            <div className="tutor-avatar" style={{ width: 44, height: 44, fontSize: 15 }}>{selectedTutor.user?.avatarInitials}</div>
            <div>
              <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{selectedTutor.user?.name}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{selectedTutor.subjects} • {formatCurrency(selectedTutor.hourlyRate)}/hr</div>
            </div>
          </div>
          <form onSubmit={submitBooking}>
            <div className="form-group">
              <label className="form-label">Subject</label>
              <input className="form-input" value={bookingForm.subject} onChange={e => setBookingForm({ ...bookingForm, subject: e.target.value })} placeholder="e.g. Mathematics" required />
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Date</label>
                <input className="form-input" type="date" value={bookingForm.scheduleDate} onChange={e => setBookingForm({ ...bookingForm, scheduleDate: e.target.value })} min={new Date().toISOString().split('T')[0]} required />
              </div>
              <div className="form-group">
                <label className="form-label">Session Mode</label>
                <select className="form-select" value={bookingForm.sessionType} onChange={e => setBookingForm({ ...bookingForm, sessionType: e.target.value })}>
                  <option value="HOME">Home Visit</option>
                  <option value="ONLINE">Online</option>
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Start Time</label>
                <input className="form-input" type="time" value={bookingForm.startTime} onChange={e => setBookingForm({ ...bookingForm, startTime: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">End Time</label>
                <input className="form-input" type="time" value={bookingForm.endTime} onChange={e => setBookingForm({ ...bookingForm, endTime: e.target.value })} required />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Notes (optional)</label>
              <textarea className="form-textarea" value={bookingForm.notes} onChange={e => setBookingForm({ ...bookingForm, notes: e.target.value })} placeholder="Any special instructions…" rows={2} />
            </div>
            <div className="flex-center gap-8" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setBookingModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : 'Send Request'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Tutor Detail Modal */}
      {tutorDetailModal && (
        <Modal title="Tutor Profile" onClose={() => setTutorDetailModal(null)}>
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <div className="tutor-avatar" style={{ width: 72, height: 72, fontSize: 26, margin: '0 auto 12px' }}>
              {tutorDetailModal.user?.avatarInitials}
            </div>
            <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)' }}>{tutorDetailModal.user?.name}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{tutorDetailModal.qualification}</div>
            <div style={{ marginTop: 6 }}><StarRating rating={tutorDetailModal.rating} size={18} /></div>
          </div>
          {tutorDetailModal.bio && <p style={{ textAlign: 'center', marginBottom: 20, fontSize: '0.875rem' }}>{tutorDetailModal.bio}</p>}
          <div style={{ marginBottom: 16 }}>
            {[['Subjects', tutorDetailModal.subjects], ['Experience', `${tutorDetailModal.experienceYears} years`], ['Rate', formatCurrency(tutorDetailModal.hourlyRate) + '/hr'], ['Location', tutorDetailModal.location], ['Mode', tutorDetailModal.teachingMode], ['Languages', tutorDetailModal.languages], ['Sessions', tutorDetailModal.totalSessions]].map(([k, v]) => (
              <div key={k} className="info-row"><span className="info-row-label">{k}</span><span className="info-row-value">{v || '—'}</span></div>
            ))}
          </div>
          {tutorReviews.length > 0 && (
            <div>
              <div style={{ fontWeight: 600, color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Recent Reviews</div>
              {tutorReviews.slice(0, 3).map(r => (
                <div key={r.id} style={{ padding: '10px 0', borderTop: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <StarRating rating={r.rating} size={13} />
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.student?.name}</span>
                  </div>
                  {r.comment && <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{r.comment}</div>}
                </div>
              ))}
            </div>
          )}
          <button className="btn btn-primary btn-full mt-16" onClick={() => { setTutorDetailModal(null); openBookingModal(tutorDetailModal); }}>Book This Tutor</button>
        </Modal>
      )}

      {/* Review Modal */}
      {reviewModal && (
        <Modal title="Leave a Review" onClose={() => setReviewModal(null)}>
          <p style={{ marginBottom: 16 }}>How was your session with <strong style={{ color: 'var(--text-primary)' }}>{reviewModal.tutor?.name}</strong> for {reviewModal.subject}?</p>
          <form onSubmit={submitReview}>
            <div className="form-group">
              <label className="form-label">Rating</label>
              <div style={{ display: 'flex', gap: 8 }}>
                {[1,2,3,4,5].map(n => (
                  <button key={n} type="button"
                    onClick={() => setReviewForm({ ...reviewForm, rating: n })}
                    style={{ fontSize: 28, background: 'none', border: 'none', cursor: 'pointer', color: n <= reviewForm.rating ? 'var(--accent)' : 'var(--border-light)' }}>★</button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Comment (optional)</label>
              <textarea className="form-textarea" value={reviewForm.comment} onChange={e => setReviewForm({ ...reviewForm, comment: e.target.value })} placeholder="Share your experience…" rows={3} />
            </div>
            <div className="flex-center gap-8" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setReviewModal(null)}>Skip</button>
              <button type="submit" className="btn btn-primary">Submit Review</button>
            </div>
          </form>
        </Modal>
      )}
    </PageShell>
  );
}
