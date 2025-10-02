import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface NavigationHeaderProps {
  title: string;
  showBackButton?: boolean;
  backTo?: string;
}

const NavigationHeader: React.FC<NavigationHeaderProps> = ({ 
  title, 
  showBackButton = true, 
  backTo 
}) => {
  const navigate = useNavigate();
  const { profile, logout } = useAuth();

  const handleBack = () => {
    if (backTo) {
      navigate(backTo);
    } else {
      navigate(-1);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="navigation-header">
      <div className="nav-left">
        {showBackButton && (
          <button onClick={handleBack} className="back-button">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M19 12H5M12 19L5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            Back
          </button>
        )}
      </div>
      
      <div className="nav-center">
        <div className="system-title">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="header-logo">
            <path d="M12 3L1 9L12 15L21 11.09V17H23V9L12 3ZM5 13.18V17.18L12 21L19 17.18V13.18L12 17L5 13.18Z" fill="currentColor"/>
          </svg>
          <h1>{title}</h1>
        </div>
        {profile && (
          <div className={`role-badge role-${profile.role}`}>
            {profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
          </div>
        )}
      </div>
      
      <div className="nav-right">
        <div className="user-info">
          <span className="user-name">{profile?.name}</span>
          <span className="user-email">{profile?.email}</span>
        </div>
        <button onClick={handleLogout} className="logout-button">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M9 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V5C3 4.46957 3.21071 3.96086 3.58579 3.58579C3.96086 3.21071 4.46957 3 5 3H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M16 17L21 12L16 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          Sign Out
        </button>
      </div>
    </header>
  );
};

export default NavigationHeader;