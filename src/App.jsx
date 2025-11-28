import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import HomePage from './pages/HomePage';
import Login from './components/auth/Login';
import Register from './components/auth/Register';
import StudentDashboard from './components/student/StudentDashboard';
import TeacherDashboard from './components/teacher/TeacherDashboard';
import AdminDashboard from './components/admin/AdminDashboard';

function AppRoutes() {
  const { currentUser, userRole, logout } = useAuth();

  console.log('AppRoutes - currentUser:', currentUser?.uid);
  console.log('AppRoutes - userRole:', userRole);

  // Handle user with no Firestore data
  if (currentUser && !userRole) {
    return (
      <div className="app">
        <div className="container" style={{ maxWidth: '500px' }}>
          <div className="card">
            <h2>⚠️ Account Setup Incomplete</h2>
            <p className="text-muted mb-2">
              Your account exists but user data is missing. This can happen if registration was interrupted.
            </p>
            <p className="text-muted mb-2">
              Please contact admin or logout and register again with a different email.
            </p>
            <button 
              className="btn btn-danger" 
              style={{ width: '100%' }}
              onClick={() => {
                logout();
                window.location.href = '/register';
              }}
            >
              Logout & Register Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Redirect logged-in users to their dashboard
  const getDashboardRoute = () => {
    if (!userRole) return '/';
    
    if (userRole.role === 'student') return '/student';
    if (userRole.role === 'teacher' && !userRole.isAdmin) return '/teacher';
    if (userRole.role === 'teacher' && userRole.isAdmin) return '/admin';
    if (userRole.role === 'super_admin') return '/admin';
    
    return '/';
  };

  return (
    <Routes>
      <Route path="/" element={
        currentUser ? <Navigate to={getDashboardRoute()} /> : <HomePage />
      } />
      <Route path="/login" element={
        currentUser ? <Navigate to={getDashboardRoute()} /> : <Login />
      } />
      <Route path="/register" element={
        currentUser ? <Navigate to={getDashboardRoute()} /> : <Register />
      } />
      
      {/* Protected Routes */}
      <Route path="/student" element={
        currentUser && userRole?.role === 'student' ? <StudentDashboard /> : <Navigate to="/login" />
      } />
      <Route path="/teacher" element={
        currentUser && userRole?.role === 'teacher' && !userRole?.isAdmin ? <TeacherDashboard /> : <Navigate to="/login" />
      } />
      <Route path="/admin" element={
        currentUser && (userRole?.isAdmin || userRole?.role === 'super_admin') ? <AdminDashboard /> : <Navigate to="/login" />
      } />
    </Routes>
  );
}

function App() {
  console.log('App component rendering');
  
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

export default App;