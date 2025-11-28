import React from 'react';
import { useNavigate } from 'react-router-dom';

function HomePage() {
  const navigate = useNavigate();

  return (
    <div className="app">
      <div className="container">
        <h1>CSE Hardware Lab Management System</h1>
        <p className="subtitle">Secure Component Borrowing & Tracking</p>
        
        <div className="home-cards">
          <div className="card" style={{ maxWidth: '400px', margin: '0 auto' }}>
            <h2>Welcome! 👋</h2>
            <p className="text-muted mb-2">
              Manage hardware components, track borrowing, and monitor lab inventory efficiently.
            </p>
            
            <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
              <button 
                className="btn btn-primary" 
                style={{ flex: 1 }}
                onClick={() => navigate('/login')}
              >
                Login
              </button>
              <button 
                className="btn btn-secondary" 
                style={{ flex: 1 }}
                onClick={() => navigate('/register')}
              >
                Register
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HomePage;