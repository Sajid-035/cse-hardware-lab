import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, where, orderBy } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';

function PromotionRequests() {
  const { userRole } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasActiveRequest, setHasActiveRequest] = useState(false);
  const [requestMessage, setRequestMessage] = useState('');

  useEffect(() => {
    fetchPromotionRequests();
    if (userRole?.role === 'teacher' && !userRole?.isAdmin) {
      checkActiveRequest();
    }
  }, [userRole]);

  const fetchPromotionRequests = async () => {
    try {
      setLoading(true);
      const q = query(
        collection(db, 'promotion_requests'),
        orderBy('createdAt', 'desc')
      );
      const snapshot = await getDocs(q);
      const requestsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setRequests(requestsData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching promotion requests:', error);
      setLoading(false);
    }
  };

  const checkActiveRequest = async () => {
    try {
      const q = query(
        collection(db, 'promotion_requests'),
        where('user_id', '==', userRole.uid),
        where('status', '==', 'Pending')
      );
      const snapshot = await getDocs(q);
      setHasActiveRequest(!snapshot.empty);
    } catch (error) {
      console.error('Error checking active request:', error);
    }
  };

  const handleRequestPromotion = async () => {
    if (hasActiveRequest) {
      alert('You already have a pending promotion request!');
      return;
    }

    if (!requestMessage.trim()) {
      alert('Please provide a reason for your promotion request.');
      return;
    }

    const teacherId = userRole.teacher_id || userRole.teacherId || 'N/A';
    
    try {
      await addDoc(collection(db, 'promotion_requests'), {
        user_id: userRole.uid,
        user_name: userRole.name,
        user_email: userRole.email,
        teacher_id: teacherId,
        message: requestMessage,
        status: 'Pending',
        createdAt: new Date().toISOString()
      });

      // ADD LOG ENTRY FOR TEACHER PROMOTION REQUEST SUBMISSION
      await addDoc(collection(db, 'logs'), {
        action: 'Promotion Request Submitted',
        description: `${userRole.name} (${teacherId}) submitted a request for Admin promotion`,
        timestamp: new Date().toISOString(),
        user_id: userRole.uid
      });

      alert('Promotion request submitted successfully!');
      setRequestMessage('');
      setHasActiveRequest(true);
      fetchPromotionRequests();
    } catch (error) {
      console.error('Error submitting promotion request:', error);
      alert('Error submitting request. Please try again.');
    }
  };

  const handleApprove = async (request) => {
    if (!window.confirm(`Approve promotion request from ${request.user_name}?`)) return;

    try {
      await updateDoc(doc(db, 'users', request.user_id), {
        isAdmin: true
      });

      await updateDoc(doc(db, 'promotion_requests', request.id), {
        status: 'Approved',
        approvedAt: new Date().toISOString(),
        approvedBy: userRole.name
      });

      await addDoc(collection(db, 'logs'), {
        action: 'Promotion Approved',
        description: `${userRole.name} approved ${request.user_name}'s promotion request to Admin role`,
        timestamp: new Date().toISOString(),
        user_id: userRole.uid,
        promoted_user_id: request.user_id
      });

      alert('Promotion approved! User is now an Admin.');
      fetchPromotionRequests();
    } catch (error) {
      console.error('Error approving promotion:', error);
      alert('Error approving promotion');
    }
  };

  const handleReject = async (request) => {
    const reason = window.prompt('Enter rejection reason:');
    if (reason === null) return;

    try {
      await updateDoc(doc(db, 'promotion_requests', request.id), {
        status: 'Rejected',
        rejectedAt: new Date().toISOString(),
        rejectedBy: userRole.name,
        rejection_reason: reason
      });

      await addDoc(collection(db, 'logs'), {
        action: 'Promotion Rejected',
        description: `${userRole.name} rejected ${request.user_name}'s promotion request. Reason: ${reason}`,
        timestamp: new Date().toISOString(),
        user_id: userRole.uid,
        rejected_user_id: request.user_id
      });

      alert('Promotion request rejected');
      fetchPromotionRequests();
    } catch (error) {
      console.error('Error rejecting promotion:', error);
      alert('Error rejecting promotion');
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending':
        return { bg: '#FEF5E7', color: '#9A7D0A' };
      case 'Approved':
        return { bg: '#D5F4E6', color: '#186A3B' };
      case 'Rejected':
        return { bg: '#FADBD8', color: '#922B21' };
      default:
        return { bg: '#ECF0F1', color: '#566573' };
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <h3>Loading promotion requests...</h3>
      </div>
    );
  }

  if (userRole?.role === 'teacher' && !userRole?.isAdmin) {
    const teacherId = userRole.teacher_id || userRole.teacherId;
    
    return (
      <div>
        <h2 style={{ marginBottom: '1.5rem' }}>⬆️ Request Admin Promotion</h2>

        <div className="card" style={{ 
          maxWidth: '600px', 
          margin: '0 auto',
          padding: '1.5rem'
        }}>
          {!teacherId && (
            <div style={{
              padding: '1rem',
              backgroundColor: '#FADBD8',
              border: '1px solid #E74C3C',
              borderRadius: '6px',
              marginBottom: '1.5rem',
              color: '#922B21'
            }}>
              <strong>⚠️ Warning:</strong> Your profile is missing a Teacher ID. 
              The system will use "N/A" for now. Please contact admin to update your profile.
            </div>
          )}
          
          {hasActiveRequest ? (
            <div style={{
              padding: '2rem',
              textAlign: 'center',
              backgroundColor: '#FEF5E7',
              borderRadius: '6px'
            }}>
              <span style={{ fontSize: '3rem' }}>⏳</span>
              <h3 style={{ marginTop: '1rem', color: '#2C3E50' }}>Promotion Request Pending</h3>
              <p style={{ color: '#7F8C8D' }}>
                Your promotion request is under review. An admin will process it soon.
              </p>
            </div>
          ) : (
            <>
              <div style={{
                padding: '1rem',
                backgroundColor: '#e7f3ff',
                borderRadius: '6px',
                marginBottom: '1.5rem'
              }}>
                <strong style={{ color: '#000000' }}>ℹ️ About Admin Promotion</strong>
                <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.875rem', color: '#1a1a1a' }}>
                  As an Admin, you'll be able to:
                </p>
                <ul style={{ margin: '0.5rem 0 0 0', paddingLeft: '1.5rem', fontSize: '0.875rem', color: '#1a1a1a' }}>
                  <li>Manage components (add, edit, delete)</li>
                  <li>Approve or reject borrow requests</li>
                  <li>Process returns and manage fines</li>
                  <li>View system analytics and logs</li>
                  <li>Manage users and promote other teachers</li>
                </ul>
              </div>

              <div>
                <div style={{ marginBottom: '1.5rem' }}>
                  <label style={{ 
                    display: 'block', 
                    marginBottom: '0.5rem', 
                    fontWeight: '500' 
                  }}>
                    Why do you want to become an Admin? *
                  </label>
                  <textarea
                    rows="5"
                    className="input-field"
                    value={requestMessage}
                    onChange={(e) => setRequestMessage(e.target.value)}
                    placeholder="Explain your reason for requesting admin access..."
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      fontFamily: 'inherit'
                    }}
                  />
                </div>

                <button 
                  onClick={handleRequestPromotion}
                  className="btn btn-primary"
                  style={{ width: '100%' }}
                >
                  🚀 Submit Promotion Request
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  const pendingRequests = requests.filter(r => r.status === 'Pending');
  const processedRequests = requests.filter(r => r.status !== 'Pending');

  return (
    <div>
      <h2 style={{ marginBottom: '1.5rem', color: '--accent' }}>⬆️ Promotion Requests</h2>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div className="card" style={{ textAlign: 'center', padding: '1.5rem' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--warning)' }}>
            {pendingRequests.length}
          </div>
          <div className="text-muted">Pending Requests</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center', padding: '1.5rem' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--success)' }}>
            {requests.filter(r => r.status === 'Approved').length}
          </div>
          <div className="text-muted">Approved</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center', padding: '1.5rem' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--danger)' }}>
            {requests.filter(r => r.status === 'Rejected').length}
          </div>
          <div className="text-muted">Rejected</div>
        </div>
      </div>

      {pendingRequests.length > 0 && (
        <>
          <h3 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>⏳ Pending Requests</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
            {pendingRequests.map(request => {
              const statusColors = getStatusColor(request.status);
              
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
                        marginBottom: '0.75rem'
                      }}>
                        <h3 style={{ margin: 0 }}>{request.user_name}</h3>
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
                          <div className="text-muted" style={{ fontSize: '0.875rem' }}>Email</div>
                          <div style={{ fontWeight: '500' }}>{request.user_email}</div>
                        </div>
                        
                        <div>
                          <div className="text-muted" style={{ fontSize: '0.875rem' }}>Teacher ID</div>
                          <div style={{ fontWeight: '500' }}>{request.teacher_id}</div>
                        </div>
                        
                        <div>
                          <div className="text-muted" style={{ fontSize: '0.875rem' }}>Requested On</div>
                          <div style={{ fontWeight: '500' }}>{formatDate(request.createdAt)}</div>
                        </div>
                      </div>
                      
                      <div>
                        <div className="text-muted" style={{ fontSize: '0.875rem', marginBottom: '0.25rem' }}>
                          Reason
                        </div>
                        <div style={{ 
                          fontSize: '0.875rem', 
                          padding: '0.75rem', 
                          backgroundColor: 'rgba(255,255,255,0.05)', 
                          borderRadius: '6px'
                        }}>
                          {request.message}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      <button
                        onClick={() => handleApprove(request)}
                        style={{
                          backgroundColor: '#27AE60',
                          color: '#FFFFFF',
                          border: 'none',
                          padding: '0.5rem 1rem',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontWeight: '500',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        ✅ Approve
                      </button>
                      <button
                        onClick={() => handleReject(request)}
                        style={{
                          backgroundColor: '#E74C3C',
                          color: '#FFFFFF',
                          border: 'none',
                          padding: '0.5rem 1rem',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontWeight: '500',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        ❌ Reject
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {processedRequests.length > 0 && (
        <>
          <h3 style={{ marginBottom: '1rem', fontSize: '1.125rem' }}>📋 Processed Requests</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {processedRequests.map(request => {
              const statusColors = getStatusColor(request.status);
              
              return (
                <div key={request.id} className="card" style={{ padding: '1.5rem' }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: '1rem',
                    flexWrap: 'wrap'
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '1rem',
                        marginBottom: '0.5rem'
                      }}>
                        <strong>{request.user_name}</strong>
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
                      
                      <div className="text-muted" style={{ fontSize: '0.875rem' }}>
                        {request.user_email} • {request.teacher_id}
                      </div>
                      
                      {request.status === 'Approved' && (
                        <div style={{ fontSize: '0.875rem', marginTop: '0.5rem', color: '#27AE60' }}>
                          Approved by {request.approvedBy} on {formatDate(request.approvedAt)}
                        </div>
                      )}
                      
                      {request.status === 'Rejected' && (
                        <div style={{ fontSize: '0.875rem', marginTop: '0.5rem', color: '#E74C3C' }}>
                          Rejected by {request.rejectedBy} on {formatDate(request.rejectedAt)}
                          {request.rejection_reason && (
                            <div style={{ marginTop: '0.25rem' }}>
                              Reason: {request.rejection_reason}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {requests.length === 0 && (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h3>No Promotion Requests</h3>
          <p className="text-muted">No teachers have requested promotion yet.</p>
        </div>
      )}
    </div>
  );
}

export default PromotionRequests;