import React, { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';

function ViewAnalytics() {
  const [components, setComponents] = useState([]);
  const [requests, setRequests] = useState([]);
  const [fines, setFines] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      const [componentsSnap, requestsSnap, finesSnap] = await Promise.all([
        getDocs(collection(db, 'components')),
        getDocs(collection(db, 'borrow_requests')),
        getDocs(collection(db, 'fines'))
      ]);
      
      setComponents(componentsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setRequests(requestsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setFines(finesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      
      setLoading(false);
    } catch (error) {
      console.error('Error fetching analytics data:', error);
      setLoading(false);
    }
  };

  // Calculate statistics
  const totalComponents = components.reduce((sum, c) => sum + parseInt(c.quantity_total || 0), 0);
  const availableComponents = components.reduce((sum, c) => sum + parseInt(c.quantity_available || 0), 0);
  const borrowedComponents = totalComponents - availableComponents;
  
  const pendingRequests = requests.filter(r => r.status === 'Pending').length;
  const approvedRequests = requests.filter(r => r.status === 'Approved').length;
  const activeUsers = new Set(requests.map(r => r.user_id)).size;
  
  const totalFines = fines.reduce((sum, f) => sum + (f.fine_amount || 0), 0);
  const unpaidFines = fines.filter(f => f.status === 'Unpaid').reduce((sum, f) => sum + (f.fine_amount || 0), 0);

  // Most borrowed components
  const componentBorrowCount = {};
  requests.forEach(r => {
    if (r.status === 'Approved' || r.status === 'Returned') {
      componentBorrowCount[r.component_name] = (componentBorrowCount[r.component_name] || 0) + 1;
    }
  });
  
  const mostBorrowed = Object.entries(componentBorrowCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  // Most active students
  const studentActivityCount = {};
  requests.forEach(r => {
    studentActivityCount[r.user_name] = (studentActivityCount[r.user_name] || 0) + 1;
  });
  
  const mostActiveStudents = Object.entries(studentActivityCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <h3>Loading analytics...</h3>
      </div>
    );
  }

  return (
    <div>
      {/* Overview Stats */}
      <h3 style={{ marginBottom: '1rem' }}>📊 System Overview</h3>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--primary)' }}>
            {components.length}
          </div>
          <div className="text-muted">Component Types</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--success)' }}>
            {availableComponents}
          </div>
          <div className="text-muted">Available Units</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--warning)' }}>
            {borrowedComponents}
          </div>
          <div className="text-muted">Borrowed Units</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--accent)' }}>
            {requests.length}
          </div>
          <div className="text-muted">Total Requests</div>
        </div>
      </div>

      {/* Request Stats */}
      <h3 style={{ marginBottom: '1rem' }}>📋 Request Statistics</h3>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: '#856404' }}>
            {pendingRequests}
          </div>
          <div className="text-muted">Pending</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--success)' }}>
            {approvedRequests}
          </div>
          <div className="text-muted">Approved</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--accent)' }}>
            {activeUsers}
          </div>
          <div className="text-muted">Active Users</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--danger)' }}>
            ${unpaidFines.toFixed(2)}
          </div>
          <div className="text-muted">Unpaid Fines</div>
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '1.5rem'
      }}>
        {/* Most Borrowed Components */}
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>
            🔥 Most Borrowed Components
          </h3>
          {mostBorrowed.length === 0 ? (
            <p className="text-muted" style={{ textAlign: 'center', padding: '2rem 0' }}>
              No data available
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {mostBorrowed.map(([name, count], index) => (
                <div key={name} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.75rem',
                  backgroundColor: 'var(--background)',
                  borderRadius: 'var(--radius-sm)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--accent)',
                      color: 'var(--white)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.875rem',
                      fontWeight: '600'
                    }}>
                      {index + 1}
                    </span>
                    <span style={{ fontWeight: '500' }}>{name}</span>
                  </div>
                  <span style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--white)',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '4px',
                    fontSize: '0.875rem',
                    fontWeight: '600'
                  }}>
                    {count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Most Active Students */}
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>
            👥 Most Active Students
          </h3>
          {mostActiveStudents.length === 0 ? (
            <p className="text-muted" style={{ textAlign: 'center', padding: '2rem 0' }}>
              No data available
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {mostActiveStudents.map(([name, count], index) => (
                <div key={name} style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '0.75rem',
                  backgroundColor: 'var(--background)',
                  borderRadius: 'var(--radius-sm)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <span style={{
                      width: '24px',
                      height: '24px',
                      borderRadius: '50%',
                      backgroundColor: 'var(--success)',
                      color: 'var(--white)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.875rem',
                      fontWeight: '600'
                    }}>
                      {index + 1}
                    </span>
                    <span style={{ fontWeight: '500' }}>{name}</span>
                  </div>
                  <span style={{
                    backgroundColor: 'var(--success)',
                    color: 'var(--white)',
                    padding: '0.25rem 0.75rem',
                    borderRadius: '4px',
                    fontSize: '0.875rem',
                    fontWeight: '600'
                  }}>
                    {count} requests
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ViewAnalytics;