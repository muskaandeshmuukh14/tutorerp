import React from 'react';
import { useAuth } from '../../context/AuthContext';

const STUDENT_NAV = [
  { key: 'home',          label: 'Overview',      icon: '⊞' },
  { key: 'tutors',        label: 'Find Tutors',   icon: '🔍' },
  { key: 'bookings',      label: 'My Bookings',   icon: '📅' },
  { key: 'attendance',    label: 'Attendance',    icon: '✅' },
  { key: 'payments',      label: 'Payments',      icon: '💳' },
  { key: 'notifications', label: 'Notifications', icon: '🔔' },
  { key: 'profile',       label: 'My Profile',    icon: '👤' },
];

const TUTOR_NAV = [
  { key: 'home',          label: 'Overview',      icon: '⊞' },
  { key: 'bookings',      label: 'Bookings',      icon: '📅' },
  { key: 'attendance',    label: 'Attendance',    icon: '✅' },
  { key: 'payments',      label: 'Earnings',      icon: '💰' },
  { key: 'notifications', label: 'Notifications', icon: '🔔' },
  { key: 'profile',       label: 'My Profile',    icon: '👤' },
];

const ADMIN_NAV = [
  { key: 'home',          label: 'Dashboard',     icon: '⊞' },
  { key: 'users',         label: 'Users',         icon: '👥' },
  { key: 'tutors',        label: 'Tutor Approval', icon: '🎓' },
  { key: 'bookings',      label: 'Bookings',      icon: '📅' },
  { key: 'attendance',    label: 'Attendance',    icon: '✅' },
  { key: 'payments',      label: 'Payments',      icon: '💳' },
];

const NAV_MAP = { STUDENT: STUDENT_NAV, TUTOR: TUTOR_NAV, ADMIN: ADMIN_NAV };

export default function Sidebar({ activeTab, setActiveTab, unreadCount = 0 }) {
  const { user, logoutUser } = useAuth();
  const navItems = NAV_MAP[user?.role] || [];

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-mark">
          <div className="logo-icon">🎓</div>
          <div className="logo-text">Tutor<span>ERP</span></div>
        </div>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4, paddingLeft: 2 }}>
          v2.0 — {user?.role?.charAt(0) + user?.role?.slice(1).toLowerCase()} Portal
        </div>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        <div className="nav-section-label">Main Menu</div>
        {navItems.map(item => (
          <button
            key={item.key}
            className={`nav-item${activeTab === item.key ? ' active' : ''}`}
            onClick={() => setActiveTab(item.key)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
            {item.key === 'notifications' && unreadCount > 0 && (
              <span className="nav-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
            )}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="sidebar-footer">
        <div className="user-chip">
          <div className="user-avatar">{user?.avatarInitials || user?.name?.slice(0, 2).toUpperCase()}</div>
          <div className="user-chip-info">
            <div className="user-chip-name">{user?.name}</div>
            <div className="user-chip-role">{user?.role?.toLowerCase()}</div>
          </div>
          <button className="logout-btn" onClick={logoutUser} title="Logout">⏻</button>
        </div>
      </div>
    </aside>
  );
}
