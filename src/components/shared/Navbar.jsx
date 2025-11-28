// src/components/shared/Navbar.jsx - Mobile Optimized

import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

function Navbar() {
  const { currentUser, userRole, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    const result = await logout();
    if (result.success) {
      navigate('/login');
    }
    setMobileMenuOpen(false);
  };

  const getRoleBadge = () => {
    if (!userRole) return '';
    
    if (userRole.role === 'student') return 'Student';
    if (userRole.role === 'teacher' && userRole.isAdmin) return 'Admin';
    if (userRole.role === 'teacher') return 'Teacher';
    if (userRole.role === 'super_admin') return 'Super Admin';
    
    return '';
  };

  return (
    <>
      <nav style={{
        backgroundColor: 'var(--white)',
        borderBottom: '1px solid var(--border)',
        padding: '1rem 1.5rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        boxShadow: '0 2px 4px var(--shadow)',
        position: 'relative',
        zIndex: 100
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <h2 style={{ 
            margin: 0, 
            color: 'var(--primary)', 
            fontSize: '1.25rem',
            whiteSpace: 'nowrap'
          }}>
            🔧 <span className="hide-on-mobile">CSE Hardware Lab</span>
            <span className="show-on-mobile">CSE Lab</span>
          </h2>
        </div>

        {/* Desktop Menu */}
        <div className="desktop-menu" style={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: '1.5rem' 
        }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: '500', color: 'var(--text)' }}>
              {userRole?.name || 'User'}
            </div>
            <div style={{
              fontSize: '0.875rem',
              color: 'var(--text-light)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              justifyContent: 'flex-end'
            }}>
              <span style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--white)',
                padding: '0.25rem 0.5rem',
                borderRadius: '4px',
                fontSize: '0.75rem',
                fontWeight: '500'
              }}>
                {getRoleBadge()}
              </span>
              {userRole?.studentId && <span>{userRole.studentId}</span>}
              {userRole?.teacherId && <span>{userRole.teacherId}</span>}
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="btn btn-secondary"
            style={{ 
              padding: '0.5rem 1rem', 
              whiteSpace: 'nowrap',
              backgroundColor: '#3498DB',  // Lighter version of the current gray
              color: '#000000'              // Darker text (black)
            }}
          >
            Logout
          </button>
        </div>

        {/* Mobile Hamburger Menu */}
        <button
          className="mobile-menu-toggle"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          style={{
            display: 'none',
            background: 'none',
            border: 'none',
            fontSize: '1.5rem',
            cursor: 'pointer',
            padding: '0.5rem',
            color: 'var(--primary)'
          }}
        >
          {mobileMenuOpen ? '✕' : '☰'}
        </button>
      </nav>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div
          className="mobile-menu-overlay"
          style={{
            display: 'none',
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            zIndex: 999
          }}
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Menu Drawer */}
      <div
        className="mobile-menu-drawer"
        style={{
          display: 'none',
          position: 'fixed',
          top: 0,
          right: mobileMenuOpen ? 0 : '-100%',
          width: '280px',
          height: '100%',
          backgroundColor: 'var(--white)',
          boxShadow: '-4px 0 8px var(--shadow)',
          transition: 'right 0.3s ease',
          zIndex: 1000,
          padding: '2rem 1.5rem',
          overflowY: 'auto'
        }}
      >
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem',
          paddingBottom: '1rem',
          borderBottom: '1px solid var(--border)'
        }}>
          <h3 style={{ margin: 0, color: 'var(--primary)' }}>Menu</h3>
          <button
            onClick={() => setMobileMenuOpen(false)}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '1.5rem',
              cursor: 'pointer',
              color: 'var(--text-light)'
            }}
          >
            ✕
          </button>
        </div>

        <div style={{ marginBottom: '2rem' }}>
          <div style={{ 
            fontWeight: '600', 
            color: 'var(--text)',
            marginBottom: '0.5rem'
          }}>
            {userRole?.name || 'User'}
          </div>
          <div style={{
            fontSize: '0.875rem',
            color: 'var(--text-light)',
            marginBottom: '0.5rem'
          }}>
            {userRole?.email}
          </div>
          <div style={{
            display: 'flex',
            gap: '0.5rem',
            flexWrap: 'wrap'
          }}>
            <span style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--white)',
              padding: '0.25rem 0.75rem',
              borderRadius: '4px',
              fontSize: '0.75rem',
              fontWeight: '500'
            }}>
              {getRoleBadge()}
            </span>
            {userRole?.studentId && (
              <span style={{
                backgroundColor: 'var(--background)',
                color: 'var(--text)',
                padding: '0.25rem 0.75rem',
                borderRadius: '4px',
                fontSize: '0.75rem'
              }}>
                {userRole.studentId}
              </span>
            )}
            {userRole?.teacherId && (
              <span style={{
                backgroundColor: 'var(--background)',
                color: 'var(--text)',
                padding: '0.25rem 0.75rem',
                borderRadius: '4px',
                fontSize: '0.75rem'
              }}>
                {userRole.teacherId}
              </span>
            )}
          </div>
        </div>

        <button
          onClick={handleLogout}
          style={{
            width: '100%',
            backgroundColor: 'var(--danger)',
            color: 'var(--white)',
            border: 'none',
            padding: '0.75rem 1rem',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '500',
            fontSize: '1rem'
          }}
        >
          🚪 Logout
        </button>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .desktop-menu {
            display: none !important;
          }
          
          .mobile-menu-toggle {
            display: block !important;
          }
          
          .mobile-menu-overlay {
            display: block !important;
          }
          
          .mobile-menu-drawer {
            display: block !important;
          }

          .hide-on-mobile {
            display: none;
          }

          .show-on-mobile {
            display: inline;
          }
        }

        @media (min-width: 769px) {
          .hide-on-mobile {
            display: inline;
          }

          .show-on-mobile {
            display: none;
          }
        }
      `}</style>
    </>
  );
}

export default Navbar;