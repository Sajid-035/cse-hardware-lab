import React, { useState, useEffect } from 'react';
import { collection, getDocs, updateDoc, doc, addDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';

function ManageUsers() {
  const { userRole } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const snapshot = await getDocs(collection(db, 'users'));
      const usersData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setUsers(usersData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching users:', error);
      setLoading(false);
    }
  };

  const handlePromoteToAdmin = async (user) => {
    if (user.role !== 'teacher') {
      alert('Only teachers can be promoted to admin!');
      return;
    }

    if (!window.confirm(`Promote ${user.name} to Admin?`)) return;

    try {
      await updateDoc(doc(db, 'users', user.id), {
        isAdmin: true
      });

      // ADD LOG ENTRY FOR DIRECT ADMIN PROMOTION
      await addDoc(collection(db, 'logs'), {
        action: 'Admin Promotion (Direct)',
        description: `${userRole?.name || 'Admin'} promoted ${user.name} to Admin role directly without promotion request`,
        timestamp: new Date().toISOString(),
        user_id: userRole?.uid || 'system',
        promoted_user_id: user.id
      });

      alert(`${user.name} is now an Admin!`);
      fetchUsers();
    } catch (error) {
      console.error('Error promoting user:', error);
      alert('Error promoting user');
    }
  };

  const handleDemoteFromAdmin = async (user) => {
    if (user.role === 'super_admin') {
      alert('Cannot demote Super Admin!');
      return;
    }

    if (!window.confirm(`Remove admin rights from ${user.name}?`)) return;

    try {
      await updateDoc(doc(db, 'users', user.id), {
        isAdmin: false
      });

      // ADD LOG ENTRY FOR ADMIN REMOVAL
      await addDoc(collection(db, 'logs'), {
        action: 'Admin Removal',
        description: `${userRole?.name || 'Admin'} removed admin rights from ${user.name}, demoted back to Teacher`,
        timestamp: new Date().toISOString(),
        user_id: userRole?.uid || 'system',
        demoted_user_id: user.id
      });

      alert(`${user.name} is now a regular teacher.`);
      fetchUsers();
    } catch (error) {
      console.error('Error demoting user:', error);
      alert('Error demoting user');
    }
  };

  const getRoleBadge = (user) => {
    if (user.role === 'super_admin') {
      return { text: 'Super Admin', bg: '#8E44AD', color: '#fff' };
    } else if (user.role === 'teacher' && user.isAdmin) {
      return { text: 'Admin', bg: '#27AE60', color: '#fff' };
    } else if (user.role === 'teacher') {
      return { text: 'Teacher', bg: '#3498DB', color: '#fff' };
    } else {
      return { text: 'Student', bg: '#2C3E50', color: '#fff' };
    }
  };

  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.student_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.teacher_id?.toLowerCase().includes(searchTerm.toLowerCase());
    
    if (filter === 'all') return matchesSearch;
    if (filter === 'students') return matchesSearch && user.role === 'student';
    if (filter === 'teachers') return matchesSearch && user.role === 'teacher' && !user.isAdmin;
    if (filter === 'admins') return matchesSearch && (user.isAdmin || user.role === 'super_admin');
    
    return matchesSearch;
  });

  const studentsCount = users.filter(u => u.role === 'student').length;
  const teachersCount = users.filter(u => u.role === 'teacher' && !u.isAdmin).length;
  const adminsCount = users.filter(u => u.isAdmin || u.role === 'super_admin').length;

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <h3>Loading users...</h3>
      </div>
    );
  }

  return (
    <div>
      <h2 style={{ marginBottom: '1.5rem', color: '--accent' }}>👥 Manage Users</h2>

      {/* Summary Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div className="card" style={{ textAlign: 'center', padding: '1.5rem' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--accent)' }}>
            {users.length}
          </div>
          <div className="text-muted">Total Users</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center', padding: '1.5rem' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--text)' }}>
            {studentsCount}
          </div>
          <div className="text-muted">Students</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center', padding: '1.5rem' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--accent)' }}>
            {teachersCount}
          </div>
          <div className="text-muted">Teachers</div>
        </div>

        <div className="card" style={{ textAlign: 'center', padding: '1.5rem' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--success)' }}>
            {adminsCount}
          </div>
          <div className="text-muted">Admins</div>
        </div>
      </div>

      {/* Search and Filter */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr auto',
        gap: '1rem',
        marginBottom: '1.5rem'
      }}>
        <input
          type="text"
          className="input-field"
          placeholder="🔍 Search users by name, email, or ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        
        <select
          className="input-field"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          style={{ minWidth: '200px' }}
        >
          <option value="all">All Users</option>
          <option value="students">Students Only</option>
          <option value="teachers">Teachers Only</option>
          <option value="admins">Admins Only</option>
        </select>
      </div>

      {/* Users Table */}
      {filteredUsers.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h3>No Users Found</h3>
          <p className="text-muted">Try adjusting your search or filter.</p>
        </div>
      ) : (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border)' }}>
                <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600' }}>Name</th>
                <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600' }}>Email</th>
                <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600' }}>ID</th>
                <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>Role</th>
                <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user, index) => {
                const badge = getRoleBadge(user);
                
                return (
                  <tr 
                    key={user.id}
                    style={{
                      borderBottom: '1px solid var(--border)',
                      backgroundColor: index % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.02)'
                    }}
                  >
                    <td style={{ padding: '1rem', fontWeight: '500' }}>
                      {user.name}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {user.email}
                    </td>
                    <td style={{ padding: '1rem' }}>
                      {user.studentId || user.teacherId || 'N/A'}
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <span style={{
                        backgroundColor: badge.bg,
                        color: badge.color,
                        padding: '0.25rem 0.75rem',
                        borderRadius: '4px',
                        fontSize: '0.875rem',
                        fontWeight: '500'
                      }}>
                        {badge.text}
                      </span>
                    </td>
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      {user.role === 'teacher' && !user.isAdmin && (
                        <button
                          onClick={() => handlePromoteToAdmin(user)}
                          style={{
                            backgroundColor: '#27AE60',
                            color: '#FFFFFF',
                            border: 'none',
                            padding: '0.5rem 1rem',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '500',
                            fontSize: '0.875rem'
                          }}
                        >
                          ⬆️ Promote to Admin
                        </button>
                      )}
                      {user.role === 'teacher' && user.isAdmin && user.role !== 'super_admin' && (
                        <button
                          onClick={() => handleDemoteFromAdmin(user)}
                          style={{
                            backgroundColor: '#34495E',
                            color: '#FFFFFF',
                            border: 'none',
                            padding: '0.5rem 1rem',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            fontWeight: '500',
                            fontSize: '0.875rem'
                          }}
                        >
                          ⬇️ Remove Admin
                        </button>
                      )}
                      {user.role === 'super_admin' && (
                        <span className="text-muted" style={{ fontSize: '0.875rem' }}>
                          Cannot modify
                        </span>
                      )}
                      {user.role === 'student' && (
                        <span className="text-muted" style={{ fontSize: '0.875rem' }}>
                          No actions
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Info Box */}
      <div style={{ 
        marginTop: '2rem', 
        backgroundColor: '#FEF5E7', 
        border: '1px solid #F39C12',
        borderRadius: '8px',
        padding: '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '1.5rem' }}>ℹ️</span>
          <div>
            <strong style={{ color: '#2C3E50' }}>User Management Info</strong>
            <ul style={{ margin: '0.5rem 0 0 0', paddingLeft: '1.5rem', fontSize: '0.875rem', color: '#34495E' }}>
              <li>Only Teachers can be promoted to Admin role</li>
              <li>Super Admin cannot be demoted or modified</li>
              <li>Students cannot be promoted (they must register as Teachers)</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ManageUsers;