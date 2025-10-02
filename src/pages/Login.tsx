import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

// Professional Icon Components
const AdminIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="tab-icon">
    <path d="M12 12C14.21 12 16 10.21 16 8C16 5.79 14.21 4 12 4C9.79 4 8 5.79 8 8C8 10.21 9.79 12 12 12ZM12 14C9.33 14 4 15.34 4 18V20H20V18C20 15.34 14.67 14 12 14Z" fill="currentColor"/>
    <path d="M18 8L20 10L23 7" stroke="currentColor" strokeWidth="2" fill="none"/>
  </svg>
);

const TeacherIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="tab-icon">
    <path d="M12 3L1 9L12 15L21 11.09V17H23V9L12 3ZM5 13.18V17.18L12 21L19 17.18V13.18L12 17L5 13.18Z" fill="currentColor"/>
  </svg>
);

const ParentIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="tab-icon">
    <path d="M16 4C18.21 4 20 5.79 20 8C20 10.21 18.21 12 16 12C13.79 12 12 10.21 12 8C12 5.79 13.79 4 16 4ZM8 4C10.21 4 12 5.79 12 8C12 10.21 10.21 12 8 12C5.79 12 4 10.21 4 8C4 5.79 5.79 4 8 4ZM8 14C5.33 14 0 15.34 0 18V20H16V18C16 15.34 10.67 14 8 14ZM16 14C15.71 14 15.38 14.02 15.03 14.05C16.19 14.89 17 16.4 17 18.05V20H24V18C24 15.34 18.67 14 16 14Z" fill="currentColor"/>
  </svg>
);

const StudentIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="tab-icon">
    <path d="M5 13.18V17.18L12 21L19 17.18V13.18L12 17L5 13.18ZM12 3L1 9L12 15L21 11.09V17H23V9L12 3Z" fill="currentColor"/>
    <circle cx="12" cy="8.5" r="1.5" fill="currentColor"/>
  </svg>
);

const getIcon = (iconType: string) => {
  switch (iconType) {
    case 'admin': return <AdminIcon />;
    case 'teacher': return <TeacherIcon />;
    case 'parent': return <ParentIcon />;
    case 'student': return <StudentIcon />;
    default: return null;
  }
};

const Login: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'admin' | 'teacher' | 'parent' | 'student'>('admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login, user, profile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user && profile) {
      switch (profile.role) {
        case 'admin':
          navigate('/admin-dashboard');
          break;
        case 'teacher':
          navigate('/teacher-dashboard');
          break;
        case 'parent':
          navigate('/parent-dashboard');
          break;
        case 'student':
          navigate('/student-dashboard');
          break;
        default:
          navigate('/login');
      }
    }
  }, [user, profile, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
    } catch (error: any) {
      setError(error.message || 'Failed to login');
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'admin', label: 'Administrator', icon: 'admin' },
    { id: 'teacher', label: 'Teacher', icon: 'teacher' },
    { id: 'parent', label: 'Parent', icon: 'parent' },
    { id: 'student', label: 'Student', icon: 'student' }
  ] as const;

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="school-logo">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" className="logo-icon">
              <path d="M12 3L1 9L12 15L21 11.09V17H23V9L12 3ZM5 13.18V17.18L12 21L19 17.18V13.18L12 17L5 13.18Z" fill="currentColor"/>
            </svg>
          </div>
          <h1>Millenium School</h1>
          <p>Management Information System</p>
        </div>

        <div className="tab-container">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {getIcon(tab.icon)}
              <span className="tab-label">{tab.label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={`Enter ${activeTab} email`}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          {error && <div className="error-message">{error}</div>}

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Signing in...' : `Sign in as ${activeTab}`}
          </button>
        </form>

        <div className="login-footer">
          <p>Welcome to Millenium School Management System</p>
          <p className="login-hint">Please contact your administrator for login credentials</p>
        </div>
      </div>
    </div>
  );
};

export default Login;