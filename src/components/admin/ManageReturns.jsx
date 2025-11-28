
import React, { useState, useEffect } from 'react';
import { collection, getDocs, updateDoc, doc, getDoc, addDoc, query, where } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';

function ManageReturns() {
  const { userRole } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [showFineModal, setShowFineModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [fineData, setFineData] = useState({
    reason: '',
    fine_amount: 0,
    notes: ''
  });

  useEffect(() => {
    fetchApprovedRequests();
  }, []);

  const fetchApprovedRequests = async () => {
    try {
      setLoading(true);
      const q = query(
        collection(db, 'borrow_requests'),
        where('status', '==', 'Approved')
      );
      const snapshot = await getDocs(q);
      let requestsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      // Sort by expected return date in ascending order (earliest first)
      requestsData.sort((a, b) => {
        const dateA = a.expected_return_date 
          ? new Date(a.expected_return_date)
          : calculateExpectedReturn(a.date_requested, a.duration || 7);
        const dateB = b.expected_return_date 
          ? new Date(b.expected_return_date)
          : calculateExpectedReturn(b.date_requested, b.duration || 7);
        return dateA - dateB; // Ascending order
      });
      
      setRequests(requestsData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching approved requests:', error);
      setLoading(false);
    }
  };

  // Calculate expected return date based on request date and duration
  const calculateExpectedReturn = (dateRequested, duration = 7) => {
    if (!dateRequested) return null;
    const date = dateRequested.toDate ? dateRequested.toDate() : new Date(dateRequested);
    const returnDate = new Date(date);
    returnDate.setDate(returnDate.getDate() + duration);
    return returnDate;
  };

  const handleReturn = async (request, condition) => {
    if (!window.confirm(`Mark as returned in "${condition}" condition?`)) return;

    try {
      setProcessingId(request.id);

      const componentRef = doc(db, 'components', request.component_id);
      const componentSnap = await getDoc(componentRef);
      if (componentSnap.exists()) {
        const componentData = componentSnap.data();
        await updateDoc(componentRef, {
          quantity_available: componentData.quantity_available + request.quantity
        });
      }

      await updateDoc(doc(db, 'borrow_requests', request.id), {
        status: 'Returned',
        return_date: new Date().toISOString(),
        return_condition: condition
      });

      await addDoc(collection(db, 'logs'), {
        action: 'Item Returned',
        description: `${request.user_name} returned ${request.quantity}x ${request.component_name} in ${condition} condition. Processed by ${userRole?.name || 'Admin'}`,
        timestamp: new Date().toISOString(),
        user_id: userRole?.uid || 'system',
        related_request_id: request.id
      });

      if (condition === 'Damaged' || condition === 'Lost') {
        const userRef = doc(db, 'users', request.user_id);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists() && userSnap.data().role === 'teacher') {
          alert(`Item returned as ${condition}. No fine was issued as the user is a teacher.`);
        } else {
          setSelectedRequest(request);
          setFineData({
            reason: condition === 'Damaged' ? 'Component returned damaged' : 'Component lost',
            fine_amount: condition === 'Damaged' ? 50 : 200,
            notes: ''
          });
          setShowFineModal(true);
        }
      } else {
        alert('Item returned successfully!');
      }

      fetchApprovedRequests();
    } catch (error) {
      console.error('Error processing return:', error);
      alert('Error processing return');
    } finally {
        setProcessingId(null);
    }
  };

  const handleAddFine = async () => {
    if (!selectedRequest) return;
    try {
      await addDoc(collection(db, 'fines'), {
        user_id: selectedRequest.user_id,
        user_name: selectedRequest.user_name,
        borrower_id_number: selectedRequest.student_id || selectedRequest.teacher_id || 'N/A',
        borrow_id: selectedRequest.id,
        component_name: selectedRequest.component_name,
        reason: fineData.reason,
        fine_amount: parseFloat(fineData.fine_amount),
        notes: fineData.notes,
        status: 'Unpaid',
        createdAt: new Date().toISOString()
      });

      await addDoc(collection(db, 'logs'), {
        action: 'Fine Added',
        description: `${userRole?.name || 'Admin'} added fine of $${fineData.fine_amount} to ${selectedRequest.user_name} for ${selectedRequest.component_name}. Reason: ${fineData.reason}`,
        timestamp: new Date().toISOString(),
        user_id: userRole?.uid || 'system',
        related_user_id: selectedRequest.user_id
      });

      alert('Fine added successfully!');
      setShowFineModal(false);
      setSelectedRequest(null);
      setFineData({ reason: '', fine_amount: 0, notes: '' });
    } catch (error) {
      console.error('Error adding fine:', error);
      alert('Error adding fine');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = dateString instanceof Date ? dateString : new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const isOverdue = (expectedReturn) => {
    if (!expectedReturn) return false;
    const returnDate = expectedReturn instanceof Date ? expectedReturn : new Date(expectedReturn);
    return returnDate < new Date();
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <h3>Loading returns...</h3>
      </div>
    );
  }

  return (
    <div>
      <h2 style={{ marginBottom: '1.5rem', color: '--accent' }}>📙 Manage Returns</h2>

      <div style={{
        marginBottom: '2rem',
        backgroundColor: '#e7f3ff',
        border: '1px solid var(--accent)',
        borderRadius: '8px',
        padding: '1rem'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '2rem' }}>ℹ️</span>
          <div>
            <strong style={{ color: '#000000' }}>Active Borrowings: {requests.length}</strong>
            <p style={{
              margin: '0.25rem 0 0 0',
              fontSize: '0.875rem',
              color: '#1a1a1a'
            }}>
              Click the action buttons to process returns. Fines are automatically skipped for teachers.
            </p>
          </div>
        </div>
      </div>

      {requests.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h3>No Active Borrowings</h3>
          <p className="text-muted">All borrowed items have been returned!</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {requests.map(request => {
            const expectedReturn = request.expected_return_date 
              ? (request.expected_return_date.toDate ? request.expected_return_date.toDate() : new Date(request.expected_return_date))
              : calculateExpectedReturn(request.date_requested, request.duration || 7);
            
            const overdue = expectedReturn ? isOverdue(expectedReturn) : false;
            const isProcessing = processingId === request.id;

            return (
              <div key={request.id} className="card" style={{ padding: '1.5rem' }}>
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
                      marginBottom: '0.75rem',
                      flexWrap: 'wrap'
                    }}>
                      <h3 style={{ margin: 0 }}>{request.component_name}</h3>
                      {overdue && (
                        <span style={{
                          backgroundColor: '#FADBD8',
                          color: '#C0392B',
                          padding: '0.25rem 0.75rem',
                          borderRadius: '4px',
                          fontSize: '0.875rem',
                          fontWeight: '500'
                        }}>
                          ⚠️ OVERDUE
                        </span>
                      )}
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
                        <div className="text-muted" style={{ fontSize: '0.875rem' }}>
                          {request.student_id || request.teacher_id}
                        </div>
                      </div>

                      <div>
                        <div className="text-muted" style={{ fontSize: '0.875rem' }}>Quantity</div>
                        <div style={{ fontWeight: '500' }}>{request.quantity} units</div>
                      </div>

                      <div>
                        <div className="text-muted" style={{ fontSize: '0.875rem' }}>Borrowed On</div>
                        <div style={{ fontWeight: '500' }}>{formatDate(request.date_approved)}</div>
                      </div>

                      <div>
                        <div className="text-muted" style={{ fontSize: '0.875rem' }}>Expected Return</div>
                        <div style={{
                          fontWeight: '500',
                          color: overdue ? '#E74C3C' : 'inherit'
                        }}>
                          {expectedReturn ? formatDate(expectedReturn) : 'N/A'}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.5rem',
                    minWidth: '150px'
                  }}>
                    <button
                      onClick={() => handleReturn(request, 'Good')}
                      disabled={isProcessing}
                      style={{
                        backgroundColor: '#27AE60',
                        color: '#FFFFFF',
                        border: 'none',
                        padding: '0.5rem 1rem',
                        borderRadius: '6px',
                        cursor: isProcessing ? 'not-allowed' : 'pointer',
                        fontWeight: '500',
                        fontSize: '0.875rem',
                        opacity: isProcessing ? 0.6 : 1
                      }}
                    >
                      {isProcessing ? '⏳ Processing...' : '✅ Good'}
                    </button>

                    <button
                      onClick={() => handleReturn(request, 'Damaged')}
                      disabled={isProcessing}
                      style={{
                        backgroundColor: '#F39C12',
                        color: '#FFFFFF',
                        border: 'none',
                        padding: '0.5rem 1rem',
                        borderRadius: '6px',
                        cursor: isProcessing ? 'not-allowed' : 'pointer',
                        fontWeight: '500',
                        fontSize: '0.875rem',
                        opacity: isProcessing ? 0.6 : 1
                      }}
                    >
                      {isProcessing ? '⏳ Processing...' : '⚠️ Damaged'}
                    </button>

                    <button
                      onClick={() => handleReturn(request, 'Lost')}
                      disabled={isProcessing}
                      style={{
                        backgroundColor: '#E74C3C',
                        color: '#FFFFFF',
                        border: 'none',
                        padding: '0.5rem 1rem',
                        borderRadius: '6px',
                        cursor: isProcessing ? 'not-allowed' : 'pointer',
                        fontWeight: '500',
                        fontSize: '0.875rem',
                        opacity: isProcessing ? 0.6 : 1
                      }}
                    >
                      {isProcessing ? '⏳ Processing...' : '❌ Lost'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showFineModal && selectedRequest && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
          padding: '1rem'
        }}>
          <div style={{
            maxWidth: '500px',
            width: '100%',
            backgroundColor: '#FFFFFF',
            borderRadius: '8px',
            padding: '1.5rem',
            boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
          }}>
            <h3 style={{ marginBottom: '1.5rem', color: '#2C3E50' }}>💰 Add Fine</h3>

            <div style={{
              marginBottom: '1rem',
              padding: '0.75rem',
              backgroundColor: '#FEF5E7',
              borderRadius: '6px'
            }}>
              <strong style={{ color: '#2C3E50' }}>Student:</strong> {selectedRequest.user_name}<br />
              <strong style={{ color: '#2C3E50' }}>Component:</strong> {selectedRequest.component_name}
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{
                display: 'block',
                marginBottom: '0.5rem',
                color: '#2C3E50',
                fontWeight: '500'
              }}>
                Reason
              </label>
              <input
                type="text"
                value={fineData.reason}
                onChange={(e) => setFineData({...fineData, reason: e.target.value})}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid #BDC3C7',
                  fontSize: '1rem'
                }}
              />
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{
                display: 'block',
                marginBottom: '0.5rem',
                color: '#2C3E50',
                fontWeight: '500'
              }}>
                Fine Amount ($)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={fineData.fine_amount}
                onChange={(e) => setFineData({...fineData, fine_amount: e.target.value})}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid #BDC3C7',
                  fontSize: '1rem'
                }}
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{
                display: 'block',
                marginBottom: '0.5rem',
                color: '#2C3E50',
                fontWeight: '500'
              }}>
                Notes (Optional)
              </label>
              <textarea
                rows="3"
                value={fineData.notes}
                onChange={(e) => setFineData({...fineData, notes: e.target.value})}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid #BDC3C7',
                  fontSize: '1rem',
                  fontFamily: 'inherit'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                onClick={handleAddFine}
                style={{
                  flex: 1,
                  backgroundColor: '#3498DB',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '0.75rem',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '500'
                }}
              >
                💰 Add Fine
              </button>
              <button
                onClick={() => {
                  setShowFineModal(false);
                  setSelectedRequest(null);
                  setFineData({ reason: '', fine_amount: 0, notes: '' });
                }}
                style={{
                  flex: 1,
                  backgroundColor: '#34495E',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '0.75rem',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontWeight: '500'
                }}
              >
                ❌ Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageReturns;