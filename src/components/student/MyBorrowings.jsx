

import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';

function MyBorrowings() {
  const { currentUser } = useAuth();
  const [borrowings, setBorrowings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    fetchBorrowings();
  }, [currentUser]);

  const fetchBorrowings = async () => {
    try {
      setLoading(true);
      const q = query(
        collection(db, 'borrow_requests'),
        where('user_id', '==', currentUser.uid),
        orderBy('date_requested', 'desc')
      );
      
      const snapshot = await getDocs(q);
      const borrowingsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      setBorrowings(borrowingsData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching borrowings:', error);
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
    // Convert Firestore Timestamp to JS Date if necessary
    const date = timestampOrString.toDate ? timestampOrString.toDate() : new Date(timestampOrString);

    // Check if the date is valid before formatting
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
  // --- FIX END ---

  const filteredBorrowings = borrowings.filter(b => {
    if (filter === 'all') return true;
    return b.status === filter;
  });

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <h3>Loading your borrowings...</h3>
      </div>
    );
  }

  return (
    <div>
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

      {/* Borrowings List */}
      {filteredBorrowings.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h3>No Borrowings Found</h3>
          <p className="text-muted">
            {filter === 'all' 
              ? "You haven't requested any components yet."
              : `You have no ${filter.toLowerCase()} requests.`
            }
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filteredBorrowings.map(borrowing => {
            const statusColors = getStatusColor(borrowing.status);
            const expectedReturn = borrowing.expected_return_date || 
              calculateExpectedReturn(borrowing.date_requested, borrowing.duration || 7);
            
            return (
              <div key={borrowing.id} className="card">
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto',
                  gap: '1rem',
                  alignItems: 'start'
                }}>
                  <div>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '1rem',
                      marginBottom: '0.5rem'
                    }}>
                      <h3 style={{ margin: 0 }}>{borrowing.component_name}</h3>
                      <span style={{
                        backgroundColor: statusColors.bg,
                        color: statusColors.color,
                        padding: '0.25rem 0.75rem',
                        borderRadius: '4px',
                        fontSize: '0.875rem',
                        fontWeight: '500'
                      }}>
                        {borrowing.status}
                      </span>
                    </div>
                    
                    <p className="text-muted" style={{ margin: '0.5rem 0' }}>
                      <strong>Quantity:</strong> {borrowing.quantity} units
                    </p>
                    
                    <p className="text-muted" style={{ margin: '0.5rem 0', fontSize: '0.875rem' }}>
                      <strong>Purpose:</strong> {borrowing.purpose}
                    </p>

                    <div style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                      gap: '1rem',
                      marginTop: '1rem',
                      fontSize: '0.875rem'
                    }}>
                      {/* Pending: Show Requested + Expected Return */}
                      {borrowing.status === 'Pending' && (
                        <>
                          <div>
                            <div className="text-muted">Requested</div>
                            <div style={{ fontWeight: '500' }}>
                              {formatDate(borrowing.date_requested)}
                            </div>
                          </div>
                          <div>
                            <div className="text-muted">Duration</div>
                            <div style={{ fontWeight: '500' }}>
                              {borrowing.duration || 7} days
                            </div>
                          </div>
                          <div>
                            <div className="text-muted">Expected Return</div>
                            <div style={{ fontWeight: '500' }}>
                              {formatDate(expectedReturn)}
                            </div>
                          </div>
                        </>
                      )}

                      {/* Rejected: Show Requested + Expected Return */}
                      {borrowing.status === 'Rejected' && (
                        <>
                          <div>
                            <div className="text-muted">Requested</div>
                            <div style={{ fontWeight: '500' }}>
                              {formatDate(borrowing.date_requested)}
                            </div>
                          </div>
                          <div>
                            <div className="text-muted">Duration</div>
                            <div style={{ fontWeight: '500' }}>
                              {borrowing.duration || 7} days
                            </div>
                          </div>
                          <div>
                            <div className="text-muted">Expected Return</div>
                            <div style={{ fontWeight: '500' }}>
                              {formatDate(expectedReturn)}
                            </div>
                          </div>
                        </>
                      )}

                      {/* Approved: Show Requested + Approved On + Return Date */}
                      {borrowing.status === 'Approved' && (
                        <>
                          <div>
                            <div className="text-muted">Requested</div>
                            <div style={{ fontWeight: '500' }}>
                              {formatDate(borrowing.date_requested)}
                            </div>
                          </div>
                          <div>
                            <div className="text-muted">Approved On</div>
                            <div style={{ fontWeight: '500' }}>
                              {formatDate(borrowing.date_approved)}
                            </div>
                          </div>
                          <div>
                            <div className="text-muted">Return Date</div>
                            <div style={{ fontWeight: '500' }}>
                              {formatDate(expectedReturn)}
                            </div>
                          </div>
                        </>
                      )}

                      {/* Returned: Show Requested + Approved On + Returned Date */}
                      {borrowing.status === 'Returned' && (
                        <>
                          <div>
                            <div className="text-muted">Requested</div>
                            <div style={{ fontWeight: '500' }}>
                              {formatDate(borrowing.date_requested)}
                            </div>
                          </div>
                          <div>
                            <div className="text-muted">Approved On</div>
                            <div style={{ fontWeight: '500' }}>
                              {formatDate(borrowing.date_approved)}
                            </div>
                          </div>
                          <div>
                            <div className="text-muted">Returned Date</div>
                            <div style={{ fontWeight: '500' }}>
                              {formatDate(borrowing.return_date)}
                            </div>
                          </div>
                        </>
                      )}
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

export default MyBorrowings;