

import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../shared/Navbar';

// --- Imports for your ORIGINAL monitoring features ---
import ViewComponents from './ViewComponents';
import ViewRequests from './ViewRequests';
import ViewAnalytics from './ViewAnalytics';

// --- Imports for the NEW personal borrowing features ---
import BrowseComponents from './BrowseComponents';
import MyBorrowings from './MyBorrowings';
import MyFines from './MyFines';

// --- Import for Promotion Request feature ---
import PromotionRequests from '../admin/PromotionRequests';

function TeacherDashboard() {
  const { userRole } = useAuth();
  // Default active tab is 'components'
  const [activeTab, setActiveTab] = useState('components');

  
  const tabs = [
    
    { id: 'components', label: '📦 Components', icon: '📦' },
    { id: 'requests', label: '📋 Borrow Requests', icon: '📋' },
    { id: 'analytics', label: '📊 Analytics', icon: '📊' },
    
    { id: 'my_browse', label: '📖 Borrow For Myself', icon: '📖' },
    { id: 'my_borrowings', label: '📋 My Own Requests', icon: '📋' },
    { id: 'my_fines', label: '💰 My Fines', icon: '💰' },
    
    // --- NEW PROMOTION REQUEST TAB ---
    { id: 'promotion', label: '⬆️ Request Promotion', icon: '⬆️' }
  ];

  const renderContent = () => {
    switch (activeTab) {
      
      case 'components':
        return <ViewComponents />;
      case 'requests':
        return <ViewRequests isReadOnly={true} />; // isReadOnly is needed here
      case 'analytics':
        return <ViewAnalytics />;

      
      case 'my_browse':
        return <BrowseComponents />;
      case 'my_borrowings':
        return <MyBorrowings />;
      case 'my_fines':
        return <MyFines />;

      // --- NEW PROMOTION REQUEST CASE ---
      case 'promotion':
        return <PromotionRequests />;

      default:
        return <ViewComponents />;
    }
  };

  
  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--background)' }}>
      <Navbar />
      
      <div style={{ padding: '2rem' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          {/* Welcome Section (UNCHANGED) */}
          <div style={{ marginBottom: '2rem' }}>
            <h1 style={{ marginBottom: '0.5rem' }}>
              Welcome, {userRole?.name}! 👋
            </h1>
            <p className="text-muted">
              View lab components, monitor borrow requests, and track analytics.
            </p>
            
            {/* Info Banner for Non-Admin Teachers (UNCHANGED) */}
            <div style={{
              marginTop: '1rem',
              padding: '1rem',
              backgroundColor: '#fff3cd',
              border: '1px solid #ffc107',
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem'
            }}>
              <span style={{ fontSize: '1.5rem' }}>ℹ️</span>
              <div>
                <strong style={{ color: '#2C3E50' }}>Read-Only Access</strong>
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.875rem', color: '#4a4a4a' }}>
                  You're viewing in teacher mode. To manage components and approve requests, 
                  contact a Super Admin to promote you to Admin role.
                </p>
              </div>
            </div>
          </div>

          {/* Tab Navigation - Now renders all 7 tabs */}
          <div style={{
            display: 'flex',
            gap: '1rem',
            marginBottom: '2rem',
            borderBottom: '2px solid var(--border)',
            overflowX: 'auto'
          }}>
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  padding: '1rem 1.5rem',
                  border: 'none',
                  backgroundColor: 'transparent',
                  color: activeTab === tab.id ? 'var(--accent)' : 'var(--text-light)',
                  fontWeight: activeTab === tab.id ? '600' : '400',
                  fontSize: '1rem',
                  cursor: 'pointer',
                  borderBottom: activeTab === tab.id ? '3px solid var(--accent)' : '3px solid transparent',
                  transition: 'var(--transition)',
                  whiteSpace: 'nowrap'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Content Area */}
          <div>
            {renderContent()}
          </div>
        </div>
      </div>
    </div>
  );
}

export default TeacherDashboard;