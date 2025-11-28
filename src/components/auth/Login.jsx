import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function Login() {
  const navigate = useNavigate();
  const { login, resendVerificationEmail } = useAuth();
  
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showResendOption, setShowResendOption] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResendMessage('');
    setShowResendOption(false);
    setLoading(true);

    // Validation
    if (!formData.email || !formData.password) {
      setError('Please fill in all fields');
      setLoading(false);
      return;
    }

    const result = await login(formData.email, formData.password);
    
    if (result.success) {
      // Small delay to ensure auth state propagates
      await new Promise(resolve => setTimeout(resolve, 300));
      navigate('/', { replace: true });
    } else {
      setError(result.error || 'Failed to login. Please check your credentials.');
      setLoading(false);
      
      // Show resend option if email is not verified
      if (result.emailNotVerified) {
        setShowResendOption(true);
      }
    }
  };

  const handleResendVerification = async () => {
    setResendMessage('');
    
    // Need email and password to resend
    if (!formData.email || !formData.password) {
      setResendMessage('✗ Please enter your email and password first.');
      return;
    }
    
    const result = await resendVerificationEmail(formData.email, formData.password);
    
    if (result.success) {
      setResendMessage('✓ Verification email sent! Please check your inbox and spam folder.');
    } else {
      setResendMessage('✗ ' + (result.error || 'Failed to send verification email.'));
    }
  };

  return (
    <div className="app">
      <div className="container" style={{ maxWidth: '450px' }}>
        <h1>Login</h1>
        <p className="subtitle">Welcome back to CSE Hardware Lab</p>
        
        <div className="card">
          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{
                padding: '0.75rem',
                backgroundColor: '#fee',
                border: '1px solid #fcc',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--danger)',
                marginBottom: '1rem'
              }}>
                {error}
              </div>
            )}

            {showResendOption && (
              <div style={{
                padding: '1rem',
                backgroundColor: '#FEF5E7',
                border: '1px solid #F39C12',
                borderRadius: 'var(--radius-sm)',
                marginBottom: '1rem'
              }}>
                <div style={{ marginBottom: '0.5rem', color: '#2C3E50' }}>
                  <strong>📧 Email Not Verified</strong>
                </div>
                <p style={{ margin: '0.5rem 0', fontSize: '0.875rem', color: '#34495E' }}>
                  Please check your email inbox (and spam folder) for the verification link. 
                  Didn't receive it?
                </p>
                <button
                  type="button"
                  onClick={handleResendVerification}
                  style={{
                    backgroundColor: '#3498DB',
                    color: '#FFFFFF',
                    border: 'none',
                    padding: '0.5rem 1rem',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    marginTop: '0.5rem'
                  }}
                >
                  📨 Resend Verification Email
                </button>
                {resendMessage && (
                  <div style={{
                    marginTop: '0.75rem',
                    fontSize: '0.875rem',
                    color: resendMessage.startsWith('✓') ? '#27AE60' : '#E74C3C'
                  }}>
                    {resendMessage}
                  </div>
                )}
              </div>
            )}

            <div className="input-group">
              <label>Email Address</label>
              <input
                type="email"
                name="email"
                className="input-field"
                placeholder="Enter your email"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="input-group">
              <label>Password</label>
              <input
                type="password"
                name="password"
                className="input-field"
                placeholder="Enter your password"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%' }}
              disabled={loading}
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>

            <p className="text-center text-muted mt-2">
              Don't have an account? <Link to="/register" style={{ color: 'var(--accent)', textDecoration: 'none' }}>Register here</Link>
            </p>
          </form>
        </div>

        {/* Info Box */}
        <div style={{
          marginTop: '1.5rem',
          padding: '1rem',
          backgroundColor: '#E8F4F8',
          border: '1px solid #3498DB',
          borderRadius: '8px'
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
            <span style={{ fontSize: '1.25rem' }}>ℹ️</span>
            <div style={{ fontSize: '0.875rem', color: '#2C3E50' }}>
              <strong>First time logging in?</strong>
              <p style={{ margin: '0.25rem 0 0 0' }}>
                Make sure you've verified your email address by clicking the link sent to your inbox after registration.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;