import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../shared/Navbar';
import ManageComponents from './ManageComponents';
import ManageRequests from './ManageRequests';
import ManageReturns from './ManageReturns';
import ManageFines from './ManageFines';
import ViewAnalytics from './ViewAnalytics';
import ManageUsers from './ManageUsers';
import PromotionRequests from './PromotionRequests';
import AuditLogs from './AuditLogs';
import ReturnReminderChecker from './ReturnReminderChecker';

function AdminDashboard() {
  const { userRole } = useAuth();
  const [activeTab, setActiveTab] = useState('components');

  const tabs = [
    { id: 'components', label: '📦 Components', icon: '📦' },
    { id: 'requests', label: '📋 Requests', icon: '📋' },
    { id: 'returns', label: '🔙 Returns', icon: '🔙' },
    { id: 'fines', label: '💰 Fines', icon: '💰' },
    { id: 'analytics', label: '📊 Analytics', icon: '📊' },
    { id: 'users', label: '👥 Users', icon: '👥' },
    { id: 'promotions', label: '⬆️ Promotions', icon: '⬆️' },
    { id: 'logs', label: '📋 Logs', icon: '📋' }
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'components':
        return <ManageComponents />;
      case 'requests':
        return <ManageRequests />;
      case 'returns':
        return <ManageReturns />;
      case 'fines':
        return <ManageFines />;
      case 'analytics':
        return <ViewAnalytics />;
      case 'users':
        return <ManageUsers />;
      case 'promotions':
        return <PromotionRequests />;
      case 'logs':
        return <AuditLogs />;
      default:
        return <ManageComponents />;
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--background)' }}>
      <ReturnReminderChecker />
      <Navbar />
      
      <div style={{ padding: '2rem' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
          {/* Welcome Section */}
          <div style={{ marginBottom: '2rem' }}>
            <h1 style={{ marginBottom: '0.5rem' }}>
              Welcome, Admin {userRole?.name}! 👋
            </h1>
            <p className="text-muted">
              Full system control - Manage components, approve requests, handle returns & fines.
            </p>
            
            {/* Admin Badge */}
            <div style={{
              marginTop: '1rem',
              padding: '0.75rem 1rem',
              backgroundColor: '#d4edda',
              border: '1px solid #28a745',
              borderRadius: 'var(--radius-md)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem'
            }}>
              <span style={{ fontSize: '1.25rem' }}>🛡️</span>
              <div>
                <strong style={{ color: '#155724' }}>Administrator Access</strong>
                <p style={{ margin: 0, fontSize: '0.875rem', color: '#155724' }}>
                  {userRole?.role === 'super_admin' ? 'Super Admin' : 'Teacher Admin'} - Full Management Rights
                </p>
              </div>
            </div>
          </div>

          {/* Tab Navigation */}
          <div style={{
            display: 'flex',
            gap: '0.5rem',
            marginBottom: '2rem',
            borderBottom: '2px solid var(--border)',
            overflowX: 'auto',
            flexWrap: 'wrap'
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

export default AdminDashboard;