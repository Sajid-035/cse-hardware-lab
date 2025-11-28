import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'student',
    studentId: '',
    teacherId: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [emailValidation, setEmailValidation] = useState({ isValid: null, message: '' });

  // Email validation function
  const validateEmail = (email) => {
    if (!email) {
      return { isValid: null, message: '' };
    }

    // Basic format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return { isValid: false, message: 'Invalid email format' };
    }

    // Check for common typos in domains
    const commonDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com'];
    const domain = email.split('@')[1]?.toLowerCase();
    
    // Check for suspicious patterns
    if (email.includes('..') || email.startsWith('.') || email.endsWith('.')) {
      return { isValid: false, message: 'Invalid email format' };
    }

    // Check for minimum length
    if (email.length < 5) {
      return { isValid: false, message: 'Email is too short' };
    }

    // Check for valid characters
    const validEmailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!validEmailRegex.test(email)) {
      return { isValid: false, message: 'Email contains invalid characters' };
    }

    // Optional: Add domain whitelist for university emails
    // Uncomment and modify if you want to restrict to specific domains
    /*
    const allowedDomains = ['university.edu', 'student.university.edu'];
    if (!allowedDomains.some(d => domain === d)) {
      return { isValid: false, message: 'Please use your university email address' };
    }
    */

    return { isValid: true, message: 'Valid email address' };
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    setFormData({
      ...formData,
      [name]: value
    });
    setError('');

    // Real-time email validation
    if (name === 'email') {
      const validation = validateEmail(value);
      setEmailValidation(validation);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Validation
    if (!formData.name || !formData.email || !formData.password || !formData.confirmPassword) {
      setError('Please fill in all fields');
      setLoading(false);
      return;
    }

    // Email validation check
    const emailCheck = validateEmail(formData.email);
    if (!emailCheck.isValid) {
      setError(emailCheck.message || 'Please enter a valid email address');
      setLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    if (formData.role === 'student' && !formData.studentId) {
      setError('Student ID is required for students');
      setLoading(false);
      return;
    }

    if (formData.role === 'teacher' && !formData.teacherId) {
      setError('Teacher ID is required for teachers');
      setLoading(false);
      return;
    }

    const userData = {
      name: formData.name,
      role: formData.role,
      studentId: formData.role === 'student' ? formData.studentId : null,
      teacherId: formData.role === 'teacher' ? formData.teacherId : null
    };

    const result = await register(formData.email, formData.password, userData);
    
    if (result.success) {
      // Show success message and redirect to verification page
      if (result.emailSent === false) {
        alert('Registration successful! However, there was an issue sending the verification email. Error: ' + (result.emailError || 'Unknown error') + '\n\nPlease contact support or try resending from the login page.');
      } else {
        alert('Registration successful! Please check your email to verify your account before logging in.');
      }
      navigate('/login');
    } else {
      setError(result.error || 'Failed to register. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <div className="container" style={{ maxWidth: '500px' }}>
        <h1>Register</h1>
        <p className="subtitle">Create your account</p>
        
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

            <div className="input-group">
              <label>Full Name</label>
              <input
                type="text"
                name="name"
                className="input-field"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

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
                style={{
                  borderColor: emailValidation.isValid === false ? '#E74C3C' : 
                               emailValidation.isValid === true ? '#27AE60' : undefined
                }}
              />
              {emailValidation.message && (
                <div style={{
                  marginTop: '0.5rem',
                  fontSize: '0.875rem',
                  color: emailValidation.isValid ? '#27AE60' : '#E74C3C',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  {emailValidation.isValid ? '✓' : '✗'} {emailValidation.message}
                </div>
              )}
            </div>

            <div className="input-group">
              <label>Role</label>
              <select
                name="role"
                className="input-field"
                value={formData.role}
                onChange={handleChange}
                required
              >
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
              </select>
            </div>

            {formData.role === 'student' && (
              <div className="input-group">
                <label>Student ID</label>
                <input
                  type="text"
                  name="studentId"
                  className="input-field"
                  placeholder="e.g., CSE2021001"
                  value={formData.studentId}
                  onChange={handleChange}
                  required
                />
              </div>
            )}

            {formData.role === 'teacher' && (
              <div className="input-group">
                <label>Teacher ID</label>
                <input
                  type="text"
                  name="teacherId"
                  className="input-field"
                  placeholder="e.g., T001"
                  value={formData.teacherId}
                  onChange={handleChange}
                  required
                />
              </div>
            )}

            <div className="input-group">
              <label>Password</label>
              <input
                type="password"
                name="password"
                className="input-field"
                placeholder="At least 6 characters"
                value={formData.password}
                onChange={handleChange}
                required
              />
            </div>

            <div className="input-group">
              <label>Confirm Password</label>
              <input
                type="password"
                name="confirmPassword"
                className="input-field"
                placeholder="Re-enter your password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ width: '100%' }}
              disabled={loading || emailValidation.isValid === false}
            >
              {loading ? 'Registering...' : 'Register'}
            </button>

            <p className="text-center text-muted mt-2">
              Already have an account? <Link to="/login" style={{ color: 'var(--accent)', textDecoration: 'none' }}>Login here</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Register;