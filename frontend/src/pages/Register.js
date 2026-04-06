import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { register } from '../services/api';
import { useAuth } from '../context/AuthContext';

const ROLES = [
  { value: 'STUDENT', label: 'Student', icon: '🎒', desc: 'Find tutors & book sessions' },
  { value: 'TUTOR',   label: 'Tutor',   icon: '🎓', desc: 'Teach & manage students' },
];

export default function Register() {
  const { loginUser } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', role: 'STUDENT' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    if (form.password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setLoading(true);
    try {
      const { data } = await register(form);
      loginUser(data.user, data.token);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-box" style={{ maxWidth: 480 }}>
        <div className="auth-logo">
          <div className="logo-mark">
            <div className="logo-icon">🎓</div>
            <div className="logo-text" style={{ fontSize: '1.4rem' }}>Tutor<span>ERP</span></div>
          </div>
        </div>

        <div className="auth-card">
          <h2 className="auth-title">Create an account</h2>
          <p className="auth-subtitle">Join the TutorERP platform today</p>

          {error && <div className="alert alert-error">✕ {error}</div>}

          <form onSubmit={handleSubmit}>
            {/* Role Selector */}
            <div className="form-group">
              <label className="form-label">I am a…</label>
              <div className="role-selector">
                {ROLES.map(r => (
                  <div
                    key={r.value}
                    className={`role-option${form.role === r.value ? ' selected' : ''}`}
                    onClick={() => setForm({ ...form, role: r.value })}
                  >
                    <div className="role-option-icon">{r.icon}</div>
                    <div className="role-option-label">{r.label}</div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 2 }}>{r.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-input" placeholder="Rahul Sharma" value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" placeholder="you@email.com" value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input className="form-input" placeholder="9876543210" value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" placeholder="Min 6 characters" value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })} required />
            </div>

            <button className="btn btn-primary btn-full btn-lg" type="submit" disabled={loading}>
              {loading ? <><span className="spinner" style={{width:16,height:16,borderWidth:2}}/> Creating account…</> : 'Create Account'}
            </button>
          </form>

          {form.role === 'TUTOR' && (
            <div className="alert alert-warning mt-16">
              ⚠ Tutor accounts require admin approval before appearing in student searches.
            </div>
          )}
        </div>

        <div className="auth-footer">
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>Sign in</Link>
        </div>
      </div>
    </div>
  );
}
