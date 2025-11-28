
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
    if (!currentUser) return;

    const fetchBorrowings = async () => {
      setLoading(true);
      try {
        const q = query(
          collection(db, 'borrow_requests'),
          where('user_id', '==', currentUser.uid),
          orderBy('date_requested', 'desc')
        );
        
        const snapshot = await getDocs(q);
        const borrowingsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setBorrowings(borrowingsData);
      } catch (error) {
        console.error('Error fetching borrowings:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchBorrowings();
  }, [currentUser]);

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return { bg: '#fff3cd', color: '#856404' };
      case 'Approved': return { bg: '#d4edda', color: '#155724' };
      case 'Rejected': return { bg: '#f8d7da', color: '#721c24' };
      case 'Returned': return { bg: '#d1ecf1', color: '#0c5460' };
      default: return { bg: '#e2e3e5', color: '#383d41' };
    }
  };

  const formatDate = (dateObj) => {
    if (!dateObj) return 'N/A';
    const date = dateObj.toDate ? dateObj.toDate() : new Date(dateObj);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  // Calculate expected return date based on request date and duration
  const calculateExpectedReturn = (dateRequested, duration = 7) => {
    if (!dateRequested) return null;
    const date = dateRequested.toDate ? dateRequested.toDate() : new Date(dateRequested);
    const returnDate = new Date(date);
    returnDate.setDate(returnDate.getDate() + duration);
    return returnDate.toISOString();
  };
  
  const filteredBorrowings = borrowings.filter(b => filter === 'all' || b.status === filter);

  if (loading) return <div style={{ textAlign: 'center', padding: '3rem' }}><h3>Loading your requests...</h3></div>;

  return (
    <div>
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        {['all', 'Pending', 'Approved', 'Rejected', 'Returned'].map(status => (
          <button key={status} onClick={() => setFilter(status)} className={`btn ${filter === status ? 'btn-primary' : 'btn-secondary'}`}
          style={{
            backgroundColor: filter === status ? 'var(--accent)' : '#6c8ba3',
            color: filter === status ? 'var(--white)' : '#000000',
            border: 'none'
          }}>
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {filteredBorrowings.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h3>No Borrowings Found</h3>
          <p className="text-muted">You haven't requested any components under this filter.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filteredBorrowings.map(borrowing => {
            const statusColors = getStatusColor(borrowing.status);
            const expectedReturn = borrowing.expected_return_date || 
              calculateExpectedReturn(borrowing.date_requested, borrowing.duration || 7);

            return (
              <div key={borrowing.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ margin: 0, marginBottom: '0.5rem' }}>{borrowing.component_name}</h3>
                    <p className="text-muted" style={{ margin: '0.25rem 0' }}>
                      <strong>Quantity:</strong> {borrowing.quantity} units
                    </p>
                    <p className="text-muted" style={{ margin: '0.25rem 0', fontSize: '0.875rem' }}>
                      <strong>Purpose:</strong> {borrowing.purpose}
                    </p>

                    {/* Date Display Based on Status */}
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
                  
                  <span style={{ 
                    backgroundColor: statusColors.bg, 
                    color: statusColors.color, 
                    padding: '0.25rem 0.75rem', 
                    borderRadius: '4px', 
                    fontSize: '0.875rem', 
                    fontWeight: '500',
                    marginLeft: '1rem'
                  }}>
                    {borrowing.status}
                  </span>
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