import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from '../components/common/Sidebar';
import { TopBar, PageShell, StatCard, Badge, Alert, EmptyState, Modal, formatDate, formatTime, formatCurrency } from '../components/common/UI';
import { useAuth } from '../context/AuthContext';
import {
  getAllUsers, toggleUserStatus, approveTutor, toggleFeaturedTutor,
  getAllBookings, updateBookingStatus,
  getAllAttendance, getAllPayments,
  createPayment, markPaymentPaid, getTotalRevenue,
  getTutorProfile, getReviewsByTutor
} from '../services/api';

const TAB_TITLES = {
  home: 'Admin Dashboard', users: 'User Management', tutors: 'Tutor Management',
  bookings: 'All Bookings', attendance: 'All Attendance', payments: 'Payment Management'
};

export default function AdminDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('home');
  const [users, setUsers] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [payments, setPayments] = useState([]);
  const [revenue, setRevenue] = useState(0);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);
  const [payModal, setPayModal] = useState(false);
  const [payForm, setPayForm] = useState({ bookingId: '', amount: '', paymentMethod: 'ONLINE', description: '', dueDate: '' });
  const [tutorDetailModal, setTutorDetailModal] = useState(null);
  const [tutorProfileData, setTutorProfileData] = useState(null);
  const [tutorReviews, setTutorReviews] = useState([]);
  const [userSearchTerm, setUserSearchTerm] = useState('');

  const showMsg = (type, text) => { setMsg({ type, text }); setTimeout(() => setMsg({ type: '', text: '' }), 4000); };

  const load = useCallback((t) => {
    if (t === 'home' || t === 'users')       getAllUsers().then(r => setUsers(r.data));
    if (t === 'home' || t === 'bookings')    getAllBookings().then(r => setBookings(r.data));
    if (t === 'home' || t === 'attendance')  getAllAttendance().then(r => setAttendance(r.data));
    if (t === 'home' || t === 'payments') {
      getAllPayments().then(r => setPayments(r.data));
      getTotalRevenue().then(r => setRevenue(r.data.revenue || 0)).catch(() => {});
    }
    if (t === 'tutors') getAllUsers().then(r => setUsers(r.data));
  }, []);

  useEffect(() => { load(tab); }, [tab, load]);

  const handleToggleStatus = async (id) => {
    await toggleUserStatus(id);
    load('users');
    showMsg('success', 'User status updated.');
  };

  const handleApprove = async (userId) => {
    setLoading(true);
    try {
      await approveTutor(userId);
      load('tutors');
      showMsg('success', 'Tutor approved! They can now receive bookings.');
    } catch { showMsg('error', 'Failed to approve tutor.'); }
    finally { setLoading(false); }
  };

  const handleToggleFeatured = async (userId) => {
    await toggleFeaturedTutor(userId);
    load('tutors');
  };

  const handleBookingStatus = async (id, status) => {
    await updateBookingStatus(id, status);
    load('bookings');
    showMsg('success', `Booking ${status.toLowerCase()}.`);
  };

  const submitPayment = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await createPayment({ ...payForm, bookingId: Number(payForm.bookingId), amount: Number(payForm.amount) });
      setPayModal(false);
      setPayForm({ bookingId: '', amount: '', paymentMethod: 'ONLINE', description: '', dueDate: '' });
      load('payments');
      showMsg('success', 'Payment record created successfully!');
    } catch (err) { showMsg('error', err.response?.data?.error || 'Failed to create payment.'); }
    finally { setLoading(false); }
  };

  const handleMarkPaid = async (id) => {
    try {
      await markPaymentPaid(id);
      load('payments');
      showMsg('success', 'Payment marked as paid.');
    } catch { showMsg('error', 'Failed.'); }
  };

  const openTutorDetail = async (tutorUser) => {
    setTutorDetailModal(tutorUser);
    try {
      const [profile, reviews] = await Promise.all([
        getTutorProfile(tutorUser.id),
        getReviewsByTutor(tutorUser.id)
      ]);
      setTutorProfileData(profile.data);
      setTutorReviews(reviews.data);
    } catch { setTutorProfileData(null); setTutorReviews([]); }
  };

  const tutors    = users.filter(u => u.role === 'TUTOR');
  const students  = users.filter(u => u.role === 'STUDENT');
  const pendingB  = bookings.filter(b => b.status === 'PENDING');
  const paidP     = payments.filter(p => p.status === 'PAID');
  const acceptedBookings = bookings.filter(b => b.status === 'ACCEPTED' || b.status === 'COMPLETED');

  const filteredUsers = users.filter(u =>
    u.name?.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
    u.email?.toLowerCase().includes(userSearchTerm.toLowerCase())
  );

  return (
    <PageShell
      sidebar={<Sidebar activeTab={tab} setActiveTab={setTab} />}
      topbar={<TopBar title={TAB_TITLES[tab]} subtitle={`Admin — ${user.name}`} />}
    >
      {msg.text && <Alert type={msg.type}>{msg.text}</Alert>}

      {/* ── HOME ── */}
      {tab === 'home' && (
        <>
          <div className="welcome-banner mb-24">
            <div className="welcome-greeting">Admin Overview 🛡️</div>
            <div className="welcome-name">Control Centre</div>
            <div className="welcome-desc">Full platform overview — users, bookings, attendance, payments.</div>
          </div>

          <div className="stat-grid">
            <StatCard icon="🎒" value={students.length}    label="Students"           color="blue" />
            <StatCard icon="🎓" value={tutors.length}      label="Tutors"             color="purple" />
            <StatCard icon="📅" value={bookings.length}    label="Total Bookings"     color="gold" />
            <StatCard icon="⏳" value={pendingB.length}    label="Pending Bookings"   color="red" />
            <StatCard icon="💰" value={formatCurrency(revenue)} label="Total Revenue" color="green" />
            <StatCard icon="💳" value={paidP.length}       label="Paid Transactions"  color="gold" />
          </div>

          <div className="grid-2">
            <div className="card">
              <div className="card-header">
                <div><div className="card-title">Recent Bookings</div></div>
                <button className="btn btn-ghost btn-sm" onClick={() => setTab('bookings')}>View All →</button>
              </div>
              {bookings.length === 0
                ? <EmptyState icon="📅" title="No bookings yet" />
                : <div className="table-wrapper"><table>
                    <thead><tr><th>Student</th><th>Tutor</th><th>Subject</th><th>Status</th></tr></thead>
                    <tbody>{bookings.slice(0, 6).map(b => (
                      <tr key={b.id}>
                        <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{b.student?.name}</td>
                        <td>{b.tutor?.name}</td>
                        <td>{b.subject}</td>
                        <td><Badge status={b.status} /></td>
                      </tr>
                    ))}</tbody>
                  </table></div>
              }
            </div>

            <div className="card">
              <div className="card-header">
                <div><div className="card-title">Revenue Overview</div></div>
              </div>
              <div className="earnings-card" style={{ marginBottom: 16 }}>
                <div style={{ position: 'relative', zIndex: 1 }}>
                  <div className="earnings-label">Platform Revenue</div>
                  <div className="earnings-amount">{formatCurrency(revenue)}</div>
                  <div style={{ marginTop: 8, fontSize: '0.8rem', color: 'var(--text-muted)' }}>{paidP.length} transactions</div>
                </div>
              </div>
              <div className="flex-between">
                <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Pending collection</span>
                <span style={{ fontWeight: 700, color: 'var(--warning)' }}>
                  {formatCurrency(payments.filter(p => p.status === 'PENDING').reduce((s, p) => s + Number(p.amount), 0))}
                </span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── USERS ── */}
      {tab === 'users' && (
        <>
          <div className="section-header mb-24">
            <div><div className="section-title">All Users</div><div className="section-subtitle">{users.length} total</div></div>
            <div className="search-bar" style={{ width: 260 }}>
              <span className="search-icon">🔍</span>
              <input className="form-input" placeholder="Search users…" value={userSearchTerm} onChange={e => setUserSearchTerm(e.target.value)} />
            </div>
          </div>
          <div className="card">
            <div className="table-wrapper"><table>
              <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Joined</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>{filteredUsers.map(u => (
                <tr key={u.id}>
                  <td style={{ color: 'var(--text-muted)' }}>#{u.id}</td>
                  <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="user-avatar" style={{ width: 28, height: 28, fontSize: 11 }}>{u.avatarInitials || u.name?.slice(0,2).toUpperCase()}</div>
                      {u.name}
                    </div>
                  </td>
                  <td>{u.email}</td>
                  <td>{u.phone || '—'}</td>
                  <td><Badge status={u.role} /></td>
                  <td>{formatDate(u.createdAt)}</td>
                  <td><span className={`badge badge-${u.isActive ? 'active' : 'inactive'}`}>{u.isActive ? 'Active' : 'Inactive'}</span></td>
                  <td>{u.role !== 'ADMIN' && (
                    <button className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-success'}`} onClick={() => handleToggleStatus(u.id)}>
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  )}</td>
                </tr>
              ))}</tbody>
            </table></div>
          </div>
        </>
      )}

      {/* ── TUTORS ── */}
      {tab === 'tutors' && (
        <>
          <div className="section-header mb-24">
            <div><div className="section-title">Tutor Management</div><div className="section-subtitle">{tutors.length} tutors registered</div></div>
          </div>
          <div className="grid-auto">
            {tutors.length === 0
              ? <EmptyState icon="🎓" title="No tutors yet" desc="Tutors will appear here after registration" />
              : tutors.map(t => (
                <div key={t.id} className="card" style={{ cursor: 'pointer' }} onClick={() => openTutorDetail(t)}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                    <div className="user-avatar" style={{ width: 44, height: 44, fontSize: 16 }}>{t.avatarInitials || t.name?.slice(0,2).toUpperCase()}</div>
                    <div>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{t.name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t.email}</div>
                    </div>
                  </div>
                  <div className="flex-between mb-16">
                    <span className={`badge ${t.isActive ? 'badge-active' : 'badge-inactive'}`}>{t.isActive ? 'Active' : 'Inactive'}</span>
                  </div>
                  <div className="action-row" onClick={e => e.stopPropagation()}>
                    <button className="btn btn-success btn-sm" onClick={() => handleApprove(t.id)} disabled={loading}>Approve</button>
                    <button className="btn btn-purple btn-sm" onClick={() => handleToggleFeatured(t.id)}>⭐ Feature</button>
                    <button className={`btn btn-sm ${t.isActive ? 'btn-danger' : 'btn-ghost'}`} onClick={() => handleToggleStatus(t.id)}>
                      {t.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </div>
              ))
            }
          </div>
        </>
      )}

      {/* ── BOOKINGS ── */}
      {tab === 'bookings' && (
        <>
          <div className="section-header mb-24">
            <div><div className="section-title">All Bookings</div><div className="section-subtitle">{bookings.length} total</div></div>
          </div>
          <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(5,1fr)', marginBottom: 20 }}>
            {['PENDING','ACCEPTED','REJECTED','COMPLETED','CANCELLED'].map(s => (
              <StatCard key={s} icon={s === 'ACCEPTED' ? '✅' : s === 'REJECTED' ? '❌' : s === 'COMPLETED' ? '🎯' : s === 'CANCELLED' ? '🚫' : '⏳'}
                value={bookings.filter(b => b.status === s).length} label={s.charAt(0) + s.slice(1).toLowerCase()}
                color={s === 'ACCEPTED' ? 'green' : s === 'REJECTED' || s === 'CANCELLED' ? 'red' : s === 'COMPLETED' ? 'blue' : 'gold'} />
            ))}
          </div>
          <div className="card">
            {bookings.length === 0
              ? <EmptyState icon="📅" title="No bookings" />
              : <div className="table-wrapper"><table>
                  <thead><tr><th>#</th><th>Student</th><th>Tutor</th><th>Subject</th><th>Date</th><th>Mode</th><th>Status</th><th>Actions</th></tr></thead>
                  <tbody>{bookings.map(b => (
                    <tr key={b.id}>
                      <td style={{ color: 'var(--text-muted)' }}>#{b.id}</td>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{b.student?.name}</td>
                      <td>{b.tutor?.name}</td>
                      <td>{b.subject}</td>
                      <td>{formatDate(b.scheduleDate)}</td>
                      <td><span className="tag" style={{ fontSize: '0.7rem' }}>{b.sessionType}</span></td>
                      <td><Badge status={b.status} /></td>
                      <td>
                        <div className="action-row">
                          {b.status === 'PENDING' && <>
                            <button className="btn btn-success btn-sm" onClick={() => handleBookingStatus(b.id, 'ACCEPTED')}>Accept</button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleBookingStatus(b.id, 'REJECTED')}>Reject</button>
                          </>}
                          {b.status === 'ACCEPTED' && (
                            <button className="btn btn-ghost btn-sm" onClick={() => handleBookingStatus(b.id, 'COMPLETED')}>Complete</button>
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
            <div><div className="section-title">All Attendance</div><div className="section-subtitle">{attendance.length} records</div></div>
          </div>
          <div className="card">
            {attendance.length === 0
              ? <EmptyState icon="✅" title="No attendance records" />
              : <div className="table-wrapper"><table>
                  <thead><tr><th>#</th><th>Student</th><th>Tutor</th><th>Date</th><th>Duration</th><th>Status</th><th>Remarks</th></tr></thead>
                  <tbody>{attendance.map(a => (
                    <tr key={a.id}>
                      <td style={{ color: 'var(--text-muted)' }}>#{a.id}</td>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{a.student?.name}</td>
                      <td>{a.tutor?.name}</td>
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

      {/* ── PAYMENTS ── */}
      {tab === 'payments' && (
        <>
          <div className="section-header mb-24">
            <div><div className="section-title">Payment Management</div><div className="section-subtitle">{payments.length} records</div></div>
            <button className="btn btn-primary" onClick={() => setPayModal(true)}>+ Create Payment</button>
          </div>

          <div className="earnings-card mb-24">
            <div style={{ position: 'relative', zIndex: 1 }}>
              <div className="earnings-label">Platform Revenue</div>
              <div className="earnings-amount">{formatCurrency(revenue)}</div>
              <div style={{ marginTop: 8, fontSize: '0.8rem', color: 'var(--text-muted)' }}>{paidP.length} completed transactions</div>
            </div>
          </div>

          <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 20 }}>
            <StatCard icon="💰" value={formatCurrency(revenue)} label="Collected"     color="green" />
            <StatCard icon="⏳" value={payments.filter(p=>p.status==='PENDING').length} label="Pending" color="red" />
            <StatCard icon="💳" value={paidP.length}              label="Paid"          color="gold" />
            <StatCard icon="🔄" value={payments.filter(p=>p.status==='REFUNDED').length} label="Refunded" color="purple" />
          </div>

          <div className="card">
            {payments.length === 0
              ? <EmptyState icon="💳" title="No payment records" desc="Create payment records for completed bookings" />
              : <div className="table-wrapper"><table>
                  <thead><tr><th>#</th><th>Student</th><th>Tutor</th><th>Amount</th><th>Method</th><th>Status</th><th>Transaction</th><th>Paid</th><th>Action</th></tr></thead>
                  <tbody>{payments.map(p => (
                    <tr key={p.id}>
                      <td style={{ color: 'var(--text-muted)' }}>#{p.id}</td>
                      <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{p.student?.name}</td>
                      <td>{p.tutor?.name}</td>
                      <td style={{ fontWeight: 700, color: 'var(--accent)' }}>{formatCurrency(p.amount)}</td>
                      <td><span className="tag" style={{ fontSize: '0.7rem' }}>{p.paymentMethod}</span></td>
                      <td><Badge status={p.status} /></td>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: 'var(--text-muted)' }}>{p.transactionId || '—'}</td>
                      <td>{formatDate(p.paidAt)}</td>
                      <td>{p.status === 'PENDING' && (
                        <button className="btn btn-success btn-sm" onClick={() => handleMarkPaid(p.id)}>Mark Paid</button>
                      )}</td>
                    </tr>
                  ))}</tbody>
                </table></div>
            }
          </div>
        </>
      )}

      {/* Create Payment Modal */}
      {payModal && (
        <Modal title="Create Payment Record" onClose={() => setPayModal(false)}>
          <form onSubmit={submitPayment}>
            <div className="form-group">
              <label className="form-label">Booking</label>
              <select className="form-select" value={payForm.bookingId} onChange={e => setPayForm({ ...payForm, bookingId: e.target.value })} required>
                <option value="">— Select a booking —</option>
                {acceptedBookings.map(b => (
                  <option key={b.id} value={b.id}>#{b.id} · {b.student?.name} → {b.tutor?.name} · {b.subject}</option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Amount (₹)</label>
                <input className="form-input" type="number" min={1} value={payForm.amount} onChange={e => setPayForm({ ...payForm, amount: e.target.value })} placeholder="500" required />
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <select className="form-select" value={payForm.paymentMethod} onChange={e => setPayForm({ ...payForm, paymentMethod: e.target.value })}>
                  <option value="ONLINE">Online</option>
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Description</label>
                <input className="form-input" value={payForm.description} onChange={e => setPayForm({ ...payForm, description: e.target.value })} placeholder="e.g. May session fees" />
              </div>
              <div className="form-group">
                <label className="form-label">Due Date</label>
                <input className="form-input" type="date" value={payForm.dueDate} onChange={e => setPayForm({ ...payForm, dueDate: e.target.value })} />
              </div>
            </div>
            <div className="flex-center gap-8" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setPayModal(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? <span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> : 'Create Payment'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Tutor Detail Modal */}
      {tutorDetailModal && (
        <Modal title="Tutor Details" onClose={() => { setTutorDetailModal(null); setTutorProfileData(null); }}>
          <div style={{ textAlign: 'center', marginBottom: 20 }}>
            <div className="user-avatar" style={{ width: 64, height: 64, fontSize: 22, margin: '0 auto 12px' }}>
              {tutorDetailModal.avatarInitials || tutorDetailModal.name?.slice(0,2).toUpperCase()}
            </div>
            <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)' }}>{tutorDetailModal.name}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{tutorDetailModal.email}</div>
          </div>
          {tutorProfileData && (
            <div style={{ marginBottom: 16 }}>
              {[
                ['Subjects', tutorProfileData.subjects],
                ['Qualification', tutorProfileData.qualification],
                ['Experience', `${tutorProfileData.experienceYears} years`],
                ['Rate', formatCurrency(tutorProfileData.hourlyRate) + '/hr'],
                ['Location', tutorProfileData.location],
                ['Mode', tutorProfileData.teachingMode],
                ['Rating', tutorProfileData.rating ? `${tutorProfileData.rating}/5.0` : 'No ratings'],
                ['Sessions', tutorProfileData.totalSessions],
                ['Approved', tutorProfileData.isApproved ? '✅ Yes' : '❌ No'],
                ['Featured', tutorProfileData.isFeatured ? '⭐ Yes' : 'No'],
              ].map(([k, v]) => (
                <div key={k} className="info-row">
                  <span className="info-row-label">{k}</span>
                  <span className="info-row-value">{v || '—'}</span>
                </div>
              ))}
            </div>
          )}
          {tutorReviews.length > 0 && (
            <div>
              <div style={{ fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Reviews ({tutorReviews.length})</div>
              {tutorReviews.slice(0, 3).map(r => (
                <div key={r.id} style={{ padding: '8px 0', borderTop: '1px solid var(--border)', fontSize: '0.8rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-primary)' }}>{r.student?.name}</span>
                    <span style={{ color: 'var(--accent)' }}>{'★'.repeat(r.rating)}</span>
                  </div>
                  {r.comment && <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>{r.comment}</div>}
                </div>
              ))}
            </div>
          )}
          <div className="action-row mt-16">
            <button className="btn btn-success" onClick={() => { handleApprove(tutorDetailModal.id); setTutorDetailModal(null); }}>Approve Tutor</button>
            <button className="btn btn-purple" onClick={() => { handleToggleFeatured(tutorDetailModal.id); setTutorDetailModal(null); }}>Toggle Featured</button>
          </div>
        </Modal>
      )}
    </PageShell>
  );
}
