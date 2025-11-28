
import React, { useState, useEffect } from 'react';
import { collection, getDocs, orderBy, query, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';

function ViewRequests({ isReadOnly = false }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const q = query(
        collection(db, 'borrow_requests'),
        orderBy('date_requested', 'desc')
      );
      const snapshot = await getDocs(q);
      const requestsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setRequests(requestsData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching requests:', error);
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending':
        return { bg: '#fff3cd', color: '#856404' };
      case 'Approved':
        return { bg: '#d4edda', color: '#155724' };
      case 'Rejected':
        return { bg: '#f8d7da', color: '#721c24' };
      case 'Returned':
        return { bg: '#d1ecf1', color: '#0c5460' };
      default:
        return { bg: '#e2e3e5', color: '#383d41' };
    }
  };

  const formatDate = (timestampOrString) => {
    if (!timestampOrString) return 'N/A';
    const date = timestampOrString.toDate ? timestampOrString.toDate() : new Date(timestampOrString);

  
    if (isNaN(date.getTime())) {
      return 'Invalid Date';
    }

    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Calculate expected return date based on request date and duration
  const calculateExpectedReturn = (dateRequested, duration = 7) => {
    if (!dateRequested) return null;
    
    // Convert Firestore Timestamp to JS Date if necessary
    const date = dateRequested.toDate ? dateRequested.toDate() : new Date(dateRequested);

    // Check if the date is valid
    if (isNaN(date.getTime())) {
      return null;
    }

    const returnDate = new Date(date);
    returnDate.setDate(returnDate.getDate() + duration);
    return returnDate.toISOString();
  };

  const filteredRequests = requests.filter(r => {
    if (filter === 'all') return true;
    return r.status === filter;
  });

  const pendingCount = requests.filter(r => r.status === 'Pending').length;
  const approvedCount = requests.filter(r => r.status === 'Approved').length;
  const rejectedCount = requests.filter(r => r.status === 'Rejected').length;

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <h3>Loading requests...</h3>
      </div>
    );
  }

  return (
    <div>
      {/* Summary Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--warning)' }}>
            {pendingCount}
          </div>
          <div className="text-muted">Pending</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--success)' }}>
            {approvedCount}
          </div>
          <div className="text-muted">Approved</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--danger)' }}>
            {rejectedCount}
          </div>
          <div className="text-muted">Rejected</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{
        display: 'flex',
        gap: '1rem',
        marginBottom: '1.5rem',
        flexWrap: 'wrap'
      }}>
        {['all', 'Pending', 'Approved', 'Rejected', 'Returned'].map(status => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            style={{
              padding: '0.5rem 1rem',
              border: filter === status ? '2px solid var(--accent)' : '1px solid var(--border)',
              backgroundColor: filter === status ? 'var(--accent)' : 'var(--white)',
              color: filter === status ? 'var(--white)' : 'var(--text)',
              borderRadius: 'var(--radius-sm)',
              cursor: 'pointer',
              fontWeight: filter === status ? '600' : '400',
              transition: 'var(--transition)'
            }}
          >
            {status === 'all' ? 'All' : status}
          </button>
        ))}
      </div>

      {isReadOnly && (
        <div style={{
          marginBottom: '1.5rem',
          padding: '1rem',
          backgroundColor: '#e7f3ff',
          border: '1px solid var(--accent)',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.875rem',
          color: '#1a1a1a'
        }}>
          <strong style={{ color: '#000000' }}>ℹ️ Read-Only Mode:</strong> You can view all borrow requests but cannot approve or reject them. 
          Only Admin users can take actions on requests.
        </div>
      )}

      {/* Requests List */}
      {filteredRequests.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h3>No Requests Found</h3>
          <p className="text-muted">
            {filter === 'all' 
              ? "There are no borrow requests yet."
              : `There are no ${filter.toLowerCase()} requests.`
            }
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filteredRequests.map(request => {
            const statusColors = getStatusColor(request.status);
            const expectedReturn = request.expected_return_date || 
              calculateExpectedReturn(request.date_requested, request.duration || 7);
            
            return (
              <div key={request.id} className="card">
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto',
                  gap: '1.5rem'
                }}>
                  <div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1rem',
                      marginBottom: '0.75rem'
                    }}>
                      <h3 style={{ margin: 0 }}>{request.component_name}</h3>
                      <span style={{
                        backgroundColor: statusColors.bg,
                        color: statusColors.color,
                        padding: '0.25rem 0.75rem',
                        borderRadius: '4px',
                        fontSize: '0.875rem',
                        fontWeight: '500'
                      }}>
                        {request.status}
                      </span>
                    </div>
                    
                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                      gap: '1rem',
                      marginBottom: '1rem'
                    }}>
                      <div>
                        <div className="text-muted" style={{ fontSize: '0.875rem' }}>Borrower</div>
                        <div style={{ fontWeight: '500' }}>{request.user_name}</div>
                        <div style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>
                          {request.student_id || request.teacher_id}
                        </div>
                      </div>
                      
                      <div>
                        <div className="text-muted" style={{ fontSize: '0.875rem' }}>Quantity</div>
                        <div style={{ fontWeight: '500' }}>{request.quantity} units</div>
                      </div>
                      
                      {/* Conditional Date Display Based on Status */}
                      {(request.status === 'Pending' || request.status === 'Rejected') && (
                        <>
                          <div>
                            <div className="text-muted" style={{ fontSize: '0.875rem' }}>Requested On</div>
                            <div style={{ fontWeight: '500' }}>{formatDate(request.date_requested)}</div>
                          </div>
                          <div>
                            <div className="text-muted" style={{ fontSize: '0.875rem' }}>Expected Return</div>
                            <div style={{ fontWeight: '500' }}>{formatDate(expectedReturn)}</div>
                          </div>
                        </>
                      )}

                      {request.status === 'Approved' && (
                        <>
                          <div>
                            <div className="text-muted" style={{ fontSize: '0.875rem' }}>Requested</div>
                            <div style={{ fontWeight: '500' }}>{formatDate(request.date_requested)}</div>
                          </div>
                          <div>
                            <div className="text-muted" style={{ fontSize: '0.875rem' }}>Approved On</div>
                            <div style={{ fontWeight: '500' }}>{formatDate(request.date_approved)}</div>
                          </div>
                          <div>
                            <div className="text-muted" style={{ fontSize: '0.875rem' }}>Return Date</div>
                            <div style={{ fontWeight: '500' }}>{formatDate(expectedReturn)}</div>
                          </div>
                        </>
                      )}

                      {request.status === 'Returned' && (
                        <>
                          <div>
                            <div className="text-muted" style={{ fontSize: '0.875rem' }}>Requested</div>
                            <div style={{ fontWeight: '500' }}>{formatDate(request.date_requested)}</div>
                          </div>
                          <div>
                            <div className="text-muted" style={{ fontSize: '0.875rem' }}>Approved On</div>
                            <div style={{ fontWeight: '500' }}>{formatDate(request.date_approved)}</div>
                          </div>
                          <div>
                            <div className="text-muted" style={{ fontSize: '0.875rem' }}>Returned Date</div>
                            <div style={{ fontWeight: '500' }}>{formatDate(request.return_date)}</div>
                          </div>
                        </>
                      )}
                    </div>
                    
                    <div>
                      <div className="text-muted" style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                        Purpose
                      </div>
                      <div style={{ fontSize: '0.875rem' }}>{request.purpose}</div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ViewRequests;