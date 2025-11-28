import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';

function MyFines() {
  const { currentUser } = useAuth();
  const [fines, setFines] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFines();
  }, [currentUser]);

  const fetchFines = async () => {
    try {
      setLoading(true);
      const q = query(
        collection(db, 'fines'),
        where('user_id', '==', currentUser.uid)
      );
      
      const snapshot = await getDocs(q);
      const finesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      setFines(finesData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching fines:', error);
      setLoading(false);
    }
  };

  const totalFines = fines.reduce((sum, fine) => {
    if (fine.status === 'Unpaid') {
      return sum + (fine.fine_amount || 0);
    }
    return sum;
  }, 0);

  const unpaidFines = fines.filter(f => f.status === 'Unpaid');
  const paidFines = fines.filter(f => f.status === 'Paid');

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <h3>Loading your fines...</h3>
      </div>
    );
  }

  return (
    <div>
      {/* Summary Card */}
      <div className="card" style={{
        backgroundColor: totalFines > 0 ? '#fff3cd' : '#d4edda',
        border: totalFines > 0 ? '2px solid #ffc107' : '2px solid #28a745',
        marginBottom: '2rem'
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h3 style={{ margin: '0 0 0.5rem 0' }}>
              {totalFines > 0 ? '⚠️ Outstanding Fines' : '✅ No Outstanding Fines'}
            </h3>
            <p style={{ margin: 0, color: '#856404', fontWeight: '500' }}>
              {totalFines > 0 
                ? `You have ${unpaidFines.length} unpaid fine(s)`
                : 'Your account is in good standing'
              }
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>
              Total Due
            </div>
            <div style={{
              fontSize: '2rem',
              fontWeight: '700',
              color: totalFines > 0 ? '#856404' : '#155724'
            }}>
              ${totalFines.toFixed(2)}
            </div>
          </div>
        </div>
      </div>

      {fines.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h3>No Fines</h3>
          <p className="text-muted">
            You don't have any fines. Keep up the good work!
          </p>
        </div>
      ) : (
        <div>
          {/* Unpaid Fines */}
          {unpaidFines.length > 0 && (
            <div style={{ marginBottom: '2rem' }}>
              <h3 style={{ marginBottom: '1rem' }}>Unpaid Fines</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {unpaidFines.map(fine => (
                  <div key={fine.id} className="card" style={{
                    borderLeft: '4px solid var(--warning)'
                  }}>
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
                          gap: '0.5rem',
                          marginBottom: '0.5rem'
                        }}>
                          <span style={{
                            backgroundColor: '#fff3cd',
                            color: '#856404',
                            padding: '0.25rem 0.75rem',
                            borderRadius: '4px',
                            fontSize: '0.875rem',
                            fontWeight: '500'
                          }}>
                            {fine.reason || 'Fine'}
                          </span>
                        </div>
                        
                        {fine.description && (
                          <p className="text-muted" style={{ margin: '0.5rem 0', fontSize: '0.875rem' }}>
                            {fine.description}
                          </p>
                        )}

                        <p className="text-muted" style={{ margin: '0.5rem 0', fontSize: '0.875rem' }}>
                          <strong>Date:</strong> {fine.createdAt ? new Date(fine.createdAt).toLocaleDateString() : 'N/A'}
                        </p>
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>
                          Amount
                        </div>
                        <div style={{
                          fontSize: '1.75rem',
                          fontWeight: '700',
                          color: 'var(--warning)'
                        }}>
                          ${fine.fine_amount?.toFixed(2) || '0.00'}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Paid Fines */}
          {paidFines.length > 0 && (
            <div>
              <h3 style={{ marginBottom: '1rem', color: 'var(--text-light)' }}>
                Paid Fines
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {paidFines.map(fine => (
                  <div key={fine.id} className="card" style={{
                    borderLeft: '4px solid var(--success)',
                    opacity: 0.7
                  }}>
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
                          gap: '0.5rem',
                          marginBottom: '0.5rem'
                        }}>
                          <span style={{
                            backgroundColor: '#d4edda',
                            color: '#155724',
                            padding: '0.25rem 0.75rem',
                            borderRadius: '4px',
                            fontSize: '0.875rem',
                            fontWeight: '500'
                          }}>
                            Paid - {fine.reason || 'Fine'}
                          </span>
                        </div>
                        
                        {fine.description && (
                          <p className="text-muted" style={{ margin: '0.5rem 0', fontSize: '0.875rem' }}>
                            {fine.description}
                          </p>
                        )}
                      </div>

                      <div style={{ textAlign: 'right' }}>
                        <div style={{
                          fontSize: '1.25rem',
                          fontWeight: '600',
                          color: 'var(--success)'
                        }}>
                          ${fine.fine_amount?.toFixed(2) || '0.00'}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default MyFines;