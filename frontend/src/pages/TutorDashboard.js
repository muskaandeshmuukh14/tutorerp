import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from '../components/common/Sidebar';
import { TopBar, PageShell, StatCard, Badge, Alert, EmptyState, Modal, InfoRow, formatDate, formatTime, formatCurrency } from '../components/common/UI';
import { useAuth } from '../context/AuthContext';
import {
  getBookingsByTutor, updateBookingStatus,
  getAttendanceByTutor, markAttendance,
  getPaymentsByTutor,
  getNotifications, markAllNotifRead, markNotifRead,
  getTutorProfile, updateTutorProfile,
  getUnreadCount, getTutorEarnings, getReviewsByTutor
} from '../services/api';

const TAB_TITLES = {
  home: 'Overview', bookings: 'Bookings', attendance: 'Attendance',
  payments: 'Earnings', notifications: 'Notifications', profile: 'My Profile'
};

export default function TutorDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('home');
  const [bookings, setBookings] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [profile, setProfile] = useState({});
  const [earnings, setEarnings] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [attModal, setAttModal] = useState(false);
  const [attForm, setAttForm] = useState({ bookingId: '', date: new Date().toISOString().split('T')[0], status: 'PRESENT', remarks: '', durationMinutes: 60 });

  const showMsg = (type, text) => { setMsg({ type, text }); setTimeout(() => setMsg({ type: '', text: '' }), 4000); };

  const loadUnread = useCallback(() => {
    getUnreadCount(user.id).then(r => setUnreadCount(r.data.count)).catch(() => {});
  }, [user.id]);

  const load = useCallback((t) => {
    const id = user.id;
    if (t === 'bookings' || t === 'home') getBookingsByTutor(id).then(r => setBookings(r.data));
    if (t === 'attendance' || t === 'home') getAttendanceByTutor(id).then(r => setAttendance(r.data));
    if (t === 'payments' || t === 'home') {
      getPaymentsByTutor(id).then(r => setPayments(r.data));
      getTutorEarnings(id).then(r => setEarnings(r.data.earnings || 0)).catch(() => {});
    }
    if (t === 'notifications') { getNotifications(id).then(r => { setNotifications(r.data); loadUnread(); }); }
    if (t === 'profile') {
      getTutorProfile(id).then(r => setProfile(r.data)).catch(() => {});
      getReviewsByTutor(id).then(r => setReviews(r.data)).catch(() => {});
    }
  }, [user.id, loadUnread]);

  useEffect(() => { loadUnread(); const i = setInterval(loadUnread, 30000); return () => clearInterval(i); }, [loadUnread]);
  useEffect(() => { load(tab); }, [tab, load]);

  const handleStatus = async (id, status, reason) => {
    setLoading(true);
    try {
      await updateBookingStatus(id, status, reason);
      load('bookings');
      showMsg('success', `Booking ${status.toLowerCase()} successfully.`);
    } catch { showMsg('error', 'Failed to update booking.'); }
    finally { setLoading(false); }
  };

  const handleReject = async e => {
    e.preventDefault();
    await handleStatus(rejectModal.id, 'REJECTED', rejectReason);
    setRejectModal(null); setRejectReason('');
  };

  const submitAttendance = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await markAttendance(attForm);
      setAttModal(false);
      load('attendance');
      showMsg('success', 'Attendance marked successfully!');
    } catch (err) { showMsg('error', err.response?.data?.error || 'Failed to mark attendance.'); }
    finally { setLoading(false); }
  };

  const saveProfile = async e => {
    e.preventDefault();
    try {
      await updateTutorProfile(user.id, profile);
      showMsg('success', 'Profile saved successfully!');
    } catch { showMsg('error', 'Failed to save profile.'); }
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

  const pending   = bookings.filter(b => b.status === 'PENDING');
  const accepted  = bookings.filter(b => b.status === 'ACCEPTED');
  const completed = bookings.filter(b => b.status === 'COMPLETED');
  const paidCount = payments.filter(p => p.status === 'PAID').length;
  const presentCount = attendance.filter(a => a.status === 'PRESENT').length;
  const acceptedBookings = bookings.filter(b => b.status === 'ACCEPTED' || b.status === 'COMPLETED');

  return (
    <PageShell
      sidebar={<Sidebar activeTab={tab} setActiveTab={setTab} unreadCount={unreadCount} />}
      topbar={<TopBar title={TAB_TITLES[tab]} subtitle={`Tutor Portal — ${user.name}`} />}
    >
      {msg.text && <Alert type={msg.type}>{msg.text}</Alert>}

      {/* ── HOME ── */}
      {tab === 'home' && (
        <>
          <div className="welcome-banner mb-24">
            <div className="welcome-greeting">Hello, Teacher 👨‍🏫</div>
            <div className="welcome-name">{user.name}</div>
            <div className="welcome-desc">Here's your teaching dashboard for today.</div>
          </div>

          <div className="stat-grid">
            <StatCard icon="📅" value={bookings.length}   label="Total Bookings"    color="gold" />
            <StatCard icon="⏳" value={pending.length}    label="Pending Requests"  color="red" />
            <StatCard icon="✅" value={accepted.length}   label="Active Sessions"   color="green" />
            <StatCard icon="🎯" value={completed.length}  label="Completed"         color="blue" />
            <StatCard icon="💰" value={formatCurrency(earnings)} label="Total Earned" color="gold" />
            <StatCard icon="📊" value={presentCount}      label="Sessions Taught"   color="purple" />
          </div>

          {/* Earnings highlight */}
          <div className="earnings-card mb-24">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div className="earnings-label">Total Earnings</div>
              <div className="earnings-amount">{formatCurrency(earnings)}</div>
              <div style={{ marginTop: 8, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                {paidCount} payment{paidCount !== 1 ? 's' : ''} received
              </div>
            </div>
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <div><div className="card-title">Pending Requests</div><div className="card-subtitle">Requires your action</div></div>
                <button className="btn btn-ghost btn-sm" onClick={() => setTab('bookings')}>View All →</button>
              </div>
              {pending.length === 0
                ? <EmptyState icon="📭" title="No pending requests" desc="New booking requests will appear here" />
                : pending.map(b => (
                  <div key={b.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                    <div className="flex-between" style={{ marginBottom: 8 }}>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{b.student?.name}</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{b.subject} · {formatDate(b.scheduleDate)} · {formatTime(b.startTime)}</div>
                      </div>
                      <span className="tag" style={{ fontSize: '0.7rem' }}>{b.sessionType}</span>
                    </div>
                    <div className="action-row">
                      <button className="btn btn-success btn-sm" onClick={() => handleStatus(b.id, 'ACCEPTED')} disabled={loading}>Accept</button>
                      <button className="btn btn-danger btn-sm" onClick={() => setRejectModal(b)}>Reject</button>
                    </div>
                  </div>
                ))
              }
            </div>

            <div className="card">
              <div className="card-header">
                <div><div className="card-title">Recent Attendance</div><div className="card-subtitle">Last marked sessions</div></div>
                <button className="btn btn-primary btn-sm" onClick={() => setAttModal(true)}>+ Mark</button>
              </div>
              {attendance.length === 0
                ? <EmptyState icon="✅" title="No records yet" desc="Mark attendance after each session" />
                : attendance.slice(0, 5).map(a => (
                  <div key={a.id} className="flex-between" style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontWeight: 500, color: 'var(--text-primary)', fontSize: '0.875rem' }}>{a.student?.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{formatDate(a.date)}</div>
                    </div>
                    <Badge status={a.status} />
                  </div>
                ))
              }
            </div>
          </div>
        </>
      )}

      {/* ── BOOKINGS ── */}
      {tab === 'bookings' && (
        <>
          <div className="section-header mb-24">
            <div><div className="section-title">All Bookings</div><div className="section-subtitle">{bookings.length} total</div></div>
          </div>
          <div className="card">
            {bookings.length === 0
              ? <EmptyState icon="📅" title="No bookings yet" desc="Students will send booking requests here" />
              : <div className="table-wrapper"><table>
                  <thead><tr><th>#</th><th>Student</th><th>Subject</th><th>Date</th><th>Time</th><th>Mode</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>{bookings.map(b => (
                    <tr key={b.id}>
                      <td style={{ color: 'var(--text-muted)' }}>#{b.id}</td>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{b.student?.name}</td>
                      <td>{b.subject}</td>
                      <td>{formatDate(b.scheduleDate)}</td>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatTime(b.startTime)} – {formatTime(b.endTime)}</td>
                      <td><span className="tag" style={{ fontSize: '0.7rem' }}>{b.sessionType}</span></td>
                      <td><Badge status={b.status} /></td>
                      <td>
                        <div className="action-row">
                          {b.status === 'PENDING' && <>
                            <button className="btn btn-success btn-sm" onClick={() => handleStatus(b.id, 'ACCEPTED')} disabled={loading}>Accept</button>
                            <button className="btn btn-danger btn-sm" onClick={() => setRejectModal(b)}>Reject</button>
                          </>}
                          {b.status === 'ACCEPTED' && (
                            <button className="btn btn-ghost btn-sm" onClick={() => handleStatus(b.id, 'COMPLETED')} disabled={loading}>Complete</button>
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
          <div className="section-header mb-24">
            <div><div className="section-title">Attendance</div><div className="section-subtitle">{attendance.length} records</div></div>
            <button className="btn btn-primary" onClick={() => setAttModal(true)}>+ Mark Attendance</button>
          </div>
          <div className="card">
            {attendance.length === 0
              ? <EmptyState icon="✅" title="No attendance records" desc="Mark attendance after each completed session" />
              : <div className="table-wrapper"><table>
                  <thead><tr><th>#</th><th>Student</th><th>Date</th><th>Duration</th><th>Status</th><th>Remarks</th></tr></thead>
                  <tbody>{attendance.map(a => (
                    <tr key={a.id}>
                      <td style={{ color: 'var(--text-muted)' }}>#{a.id}</td>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{a.student?.name}</td>
                      <td>{formatDate(a.date)}</td>
                      <td>{a.durationMinutes} min</td>
                      <td><Badge status={a.status} /></td>
                      <td style={{ color: 'var(--text-muted)' }}>{a.remarks || '—'}</td>
                    </tr>
                  ))}</tbody>
                </table></div>
            }
          </div>
        </>
      )}

      {/* ── PAYMENTS / EARNINGS ── */}
      {tab === 'payments' && (
        <>
          <div className="section-title mb-24">Earnings & Payments</div>
          <div className="earnings-card mb-24">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div className="earnings-label">Total Earnings</div>
              <div className="earnings-amount">{formatCurrency(earnings)}</div>
              <div style={{ marginTop: 8, fontSize: '0.8rem', color: 'var(--text-muted)' }}>from {paidCount} paid transactions</div>
            </div>
          </div>
          <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 24 }}>
            <StatCard icon="💳" value={payments.length}  label="Total Payments"   color="gold" />
            <StatCard icon="✅" value={paidCount}         label="Received"         color="green" />
            <StatCard icon="⏳" value={payments.filter(p => p.status === 'PENDING').length} label="Pending" color="red" />
          </div>
          <div className="card">
            {payments.length === 0
              ? <EmptyState icon="💰" title="No payments yet" desc="Payments appear here when admin creates records" />
              : <div className="table-wrapper"><table>
                  <thead><tr><th>#</th><th>Student</th><th>Amount</th><th>Method</th><th>Status</th><th>Transaction</th><th>Date</th></tr></thead>
                  <tbody>{payments.map(p => (
                    <tr key={p.id}>
                      <td style={{ color: 'var(--text-muted)' }}>#{p.id}</td>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{p.student?.name}</td>
                      <td style={{ fontWeight: 700, color: 'var(--accent)' }}>{formatCurrency(p.amount)}</td>
                      <td><span className="tag" style={{ fontSize: '0.7rem' }}>{p.paymentMethod}</span></td>
                      <td><Badge status={p.status} /></td>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{p.transactionId || '—'}</td>
                      <td>{formatDate(p.paidAt || p.createdAt)}</td>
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
          <div className="section-title mb-24">Tutor Profile</div>
          <div className="grid-2">
            <div>
              <div className="card mb-24">
                <div className="card-header"><div className="card-title">Professional Info</div></div>
                <form onSubmit={saveProfile}>
                  <div className="form-group">
                    <label className="form-label">Subjects (comma separated)</label>
                    <input className="form-input" value={profile.subjects || ''} onChange={e => setProfile({ ...profile, subjects: e.target.value })} placeholder="Math, Physics, Chemistry" />
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Qualification</label>
                      <input className="form-input" value={profile.qualification || ''} onChange={e => setProfile({ ...profile, qualification: e.target.value })} placeholder="B.Sc Mathematics" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Experience (years)</label>
                      <input className="form-input" type="number" min={0} value={profile.experienceYears || 0} onChange={e => setProfile({ ...profile, experienceYears: Number(e.target.value) })} />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Hourly Rate (₹)</label>
                      <input className="form-input" type="number" min={0} value={profile.hourlyRate || 0} onChange={e => setProfile({ ...profile, hourlyRate: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Teaching Mode</label>
                      <select className="form-select" value={profile.teachingMode || 'BOTH'} onChange={e => setProfile({ ...profile, teachingMode: e.target.value })}>
                        <option value="HOME">Home Visit</option>
                        <option value="ONLINE">Online Only</option>
                        <option value="BOTH">Both</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Location</label>
                      <input className="form-input" value={profile.location || ''} onChange={e => setProfile({ ...profile, location: e.target.value })} placeholder="Pune" />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Languages</label>
                      <input className="form-input" value={profile.languages || ''} onChange={e => setProfile({ ...profile, languages: e.target.value })} placeholder="English, Marathi" />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Bio</label>
                    <textarea className="form-textarea" rows={3} value={profile.bio || ''} onChange={e => setProfile({ ...profile, bio: e.target.value })} placeholder="Tell students about yourself…" />
                  </div>
                  <button className="btn btn-primary" type="submit">Save Profile</button>
                </form>
              </div>
            </div>

            <div>
              <div className="card mb-24">
                <div className="card-header"><div className="card-title">Profile Stats</div></div>
                <InfoRow label="Status" value={profile.isApproved ? '✅ Approved' : '⏳ Pending Approval'} />
                <InfoRow label="Rating" value={profile.rating ? `${profile.rating}/5.0` : 'No ratings yet'} />
                <InfoRow label="Total Sessions" value={profile.totalSessions || 0} />
                <InfoRow label="Total Earnings" value={formatCurrency(earnings)} />
                {!profile.isApproved && (
                  <div className="alert alert-warning mt-16">
                    ⚠ Your profile is pending admin approval. You won't appear in searches until approved.
                  </div>
                )}
              </div>

              {reviews.length > 0 && (
                <div className="card">
                  <div className="card-header"><div className="card-title">Student Reviews</div><div className="card-subtitle">{reviews.length} review{reviews.length !== 1 ? 's' : ''}</div></div>
                  <div className="scroll-list">
                    {reviews.map(r => (
                      <div key={r.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                        <div className="flex-between" style={{ marginBottom: 4 }}>
                          <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--text-primary)' }}>{r.student?.name}</span>
                          <span style={{ display: 'flex', gap: 2, color: 'var(--accent)', fontSize: 13 }}>
                            {[1,2,3,4,5].map(i => <span key={i}>{i <= r.rating ? '★' : '☆'}</span>)}
                          </span>
                        </div>
                        {r.comment && <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{r.comment}</div>}
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>{formatDate(r.createdAt)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Reject Modal */}
      {rejectModal && (
        <Modal title="Reject Booking" onClose={() => setRejectModal(null)}>
          <p style={{ marginBottom: 16 }}>Rejecting booking from <strong style={{ color: 'var(--text-primary)' }}>{rejectModal.student?.name}</strong> for {rejectModal.subject}.</p>
          <form onSubmit={handleReject}>
            <div className="form-group">
              <label className="form-label">Reason (optional)</label>
              <textarea className="form-textarea" value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="e.g. Schedule conflict, subject not available…" rows={3} />
            </div>
            <div className="flex-center gap-8" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setRejectModal(null)}>Cancel</button>
              <button type="submit" className="btn btn-danger" disabled={loading}>Confirm Reject</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Mark Attendance Modal */}
      {attModal && (
        <Modal title="Mark Attendance" onClose={() => setAttModal(false)}>
          <form onSubmit={submitAttendance}>
            <div className="form-group">
              <label className="form-label">Select Booking</label>
              <select className="form-select" value={attForm.bookingId} onChange={e => setAttForm({ ...attForm, bookingId: e.target.value })} required>
                <option value="">— Select a booking —</option>
                {acceptedBookings.map(b => (
                  <option key={b.id} value={b.id}>#{b.id} · {b.student?.name} · {b.subject}</option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Date</label>
                <input className="form-input" type="date" value={attForm.date} onChange={e => setAttForm({ ...attForm, date: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Status</label>
                <select className="form-select" value={attForm.status} onChange={e => setAttForm({ ...attForm, status: e.target.value })}>
                  <option value="PRESENT">Present</option>
                  <option value="ABSENT">Absent</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Duration (minutes)</label>
                <input className="form-input" type="number" min={15} max={240} value={attForm.durationMinutes} onChange={e => setAttForm({ ...attForm, durationMinutes: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label className="form-label">Remarks</label>
                <input className="form-input" value={attForm.remarks} onChange={e => setAttForm({ ...attForm, remarks: e.target.value })} placeholder="Optional notes" />
              </div>
            </div>
            <div className="flex-center gap-8" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setAttModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : 'Mark Attendance'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </PageShell>
  );
}
