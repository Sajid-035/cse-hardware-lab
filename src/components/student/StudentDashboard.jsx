import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Navbar from '../shared/Navbar';
import BrowseComponents from './BrowseComponents';
import MyBorrowings from './MyBorrowings';
import MyFines from './MyFines';

function StudentDashboard() {
  const { userRole } = useAuth();
  const [activeTab, setActiveTab] = useState('browse');

  const tabs = [
    { id: 'browse', label: '📦 Browse Components', icon: '📦' },
    { id: 'borrowings', label: '📋 My Borrowings', icon: '📋' },
    { id: 'fines', label: '💰 My Fines', icon: '💰' }
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'browse':
        return <BrowseComponents />;
      case 'borrowings':
        return <MyBorrowings />;
      case 'fines':
        return <MyFines />;
      default:
        return <BrowseComponents />;
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--background)' }}>
      <Navbar />
      
      <div style={{ padding: '2rem' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          {/* Welcome Section */}
          <div style={{ marginBottom: '2rem' }}>
            <h1 style={{ marginBottom: '0.5rem' }}>
              Welcome, {userRole?.name}! 👋
            </h1>
            <p className="text-muted">
              Browse components, request borrowing, and track your activity.
            </p>
          </div>

          {/* Tab Navigation */}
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

export default StudentDashboard;