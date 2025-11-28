
import React, { useState, useEffect } from 'react';
import { collection, getDocs, updateDoc, doc, getDoc, query, where, addDoc, orderBy, writeBatch } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { sendRequestStatusEmail, formatEmailDate } from '../../services/emailService';

function ManageRequests() {
  const { userRole } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [filter, setFilter] = useState('Pending');
  const [selectedRequests, setSelectedRequests] = useState(new Set());
  const [bulkProcessing, setBulkProcessing] = useState(false);

  useEffect(() => {
    fetchRequests();
  }, [filter]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const sortDirection = filter === 'Pending' ? 'asc' : 'desc';

      const q = query(
        collection(db, 'borrow_requests'), 
        where('status', '==', filter),
        orderBy('date_requested', sortDirection)
      );

      const snapshot = await getDocs(q);
      const requestsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setRequests(requestsData);
      setSelectedRequests(new Set());
      setLoading(false);
    } catch (error) {
      console.error('Error fetching requests:', error);
      if (error.code === 'failed-precondition') {
        alert("Firestore error: The required index for sorting requests is missing.");
      }
      setLoading(false);
    }
  };

  // Calculate expected return date based on request date and duration
  const calculateReturnDate = (requestDate, duration = 7) => {
    const date = requestDate?.toDate ? requestDate.toDate() : new Date(requestDate);
    const returnDate = new Date(date);
    returnDate.setDate(returnDate.getDate() + duration);
    return returnDate;
  };

  const handleApprove = async (request) => {
    try {
      setProcessingId(request.id);
      
      const componentRef = doc(db, 'components', request.component_id);
      const componentSnap = await getDoc(componentRef);
      
      if (!componentSnap.exists()) {
        throw new Error("Component not found!");
      }

      const componentData = componentSnap.data();
      if (componentData.quantity_available < request.quantity) {
        alert('Not enough components available. Rejecting request.');
        handleReject(request, 'Insufficient stock.');
        return;
      }

      await updateDoc(componentRef, {
        quantity_available: componentData.quantity_available - request.quantity
      });

      const returnDate = new Date();
      const durationDays = request.duration || 7;
      returnDate.setDate(returnDate.getDate() + durationDays);
      
      await updateDoc(doc(db, 'borrow_requests', request.id), {
        status: 'Approved',
        date_approved: new Date().toISOString(),
        expected_return_date: returnDate.toISOString()
      });

      await addDoc(collection(db, 'logs'), {
        action: 'Request Approved',
        description: `${userRole?.name || 'Admin'} approved request from ${request.user_name} for ${request.quantity}x ${request.component_name}`,
        timestamp: new Date().toISOString(),
        user_id: userRole?.uid || 'system',
        related_request_id: request.id
      });

      const emailResult = await sendRequestStatusEmail({
        user_name: request.user_name,
        user_email: request.user_email,
        component_name: request.component_name,
        quantity: request.quantity,
        status: 'APPROVED',
        admin_name: userRole?.name || 'Admin',
        return_date: formatEmailDate(returnDate)
      });

      if (!emailResult.success) {
        console.error('Email error:', emailResult.error);
      }
      
      fetchRequests();
      return true;
    } catch (error) {
      console.error('Error approving request:', error);
      alert('Error approving request.');
      return false;
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (request, reason = null) => {
    const rejectionReason = reason || prompt('Please provide a reason for rejection:');
    if (rejectionReason === null) return false;

    try {
      setProcessingId(request.id);
      await updateDoc(doc(db, 'borrow_requests', request.id), {
        status: 'Rejected',
        rejection_reason: rejectionReason,
        date_rejected: new Date().toISOString()
      });

      await addDoc(collection(db, 'logs'), {
        action: 'Request Rejected',
        description: `${userRole?.name || 'Admin'} rejected request from ${request.user_name}. Reason: ${rejectionReason}`,
        timestamp: new Date().toISOString(),
        user_id: userRole?.uid || 'system',
        related_request_id: request.id
      });

      const emailResult = await sendRequestStatusEmail({
        user_name: request.user_name,
        user_email: request.user_email,
        component_name: request.component_name,
        quantity: request.quantity,
        status: 'REJECTED',
        admin_name: userRole?.name || 'Admin',
        rejection_reason: rejectionReason
      });

      if (!emailResult.success) {
        console.error('Email error:', emailResult.error);
      }

      fetchRequests();
      return true;
    } catch (error) {
      console.error('Error rejecting request:', error);
      alert('Error rejecting request.');
      return false;
    } finally {
      setProcessingId(null);
    }
  };

  const toggleSelectRequest = (requestId) => {
    const newSelected = new Set(selectedRequests);
    if (newSelected.has(requestId)) {
      newSelected.delete(requestId);
    } else {
      newSelected.add(requestId);
    }
    setSelectedRequests(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedRequests.size === requests.length) {
      setSelectedRequests(new Set());
    } else {
      setSelectedRequests(new Set(requests.map(r => r.id)));
    }
  };

  const bulkApprove = async () => {
    if (selectedRequests.size === 0) {
      alert('Please select at least one request.');
      return;
    }

    if (!window.confirm(`Approve ${selectedRequests.size} selected request(s)?`)) {
      return;
    }

    setBulkProcessing(true);
    let successCount = 0;
    let failCount = 0;

    for (const requestId of selectedRequests) {
      const request = requests.find(r => r.id === requestId);
      if (request) {
        const success = await handleApprove(request);
        if (success) successCount++;
        else failCount++;
      }
    }

    setBulkProcessing(false);
    alert(`Bulk approval complete!\nSuccessful: ${successCount}\nFailed: ${failCount}`);
    fetchRequests();
  };

  const bulkReject = async () => {
    if (selectedRequests.size === 0) {
      alert('Please select at least one request.');
      return;
    }

    const reason = prompt('Enter rejection reason for all selected requests:');
    if (!reason) return;

    if (!window.confirm(`Reject ${selectedRequests.size} selected request(s)?`)) {
      return;
    }

    setBulkProcessing(true);
    let successCount = 0;
    let failCount = 0;

    for (const requestId of selectedRequests) {
      const request = requests.find(r => r.id === requestId);
      if (request) {
        const success = await handleReject(request, reason);
        if (success) successCount++;
        else failCount++;
      }
    }

    setBulkProcessing(false);
    alert(`Bulk rejection complete!\nSuccessful: ${successCount}\nFailed: ${failCount}`);
    fetchRequests();
  };

  const exportSelected = () => {
    if (selectedRequests.size === 0) {
      alert('Please select at least one request to export.');
      return;
    }

    const selectedData = requests.filter(r => selectedRequests.has(r.id));
    const csvContent = [
      ['User Name', 'Email', 'Component', 'Quantity', 'Purpose', 'Status', 'Date Requested'],
      ...selectedData.map(r => [
        r.user_name,
        r.user_email,
        r.component_name,
        r.quantity,
        `"${r.purpose.replace(/"/g, '""')}"`,
        r.status,
        formatDate(r.date_requested)
      ])
    ].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `selected_requests_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };
  
  const formatDate = (timestamp) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
  };

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem' }}><h3>Loading requests...</h3></div>;
  }

  return (
    <div>
      <h2 style={{ marginBottom: '1.5rem', color: '--accent' }}>📋 Manage Requests</h2>
      
      <div style={{
        marginBottom: '1rem',
        padding: '0.75rem',
        backgroundColor: '#E8F4F8',
        borderRadius: '6px',
        border: '1px solid #3498DB',
        fontSize: '0.875rem',
        color: '#2C3E50'
      }}>
        <strong>📧 Email Notifications:</strong> Enabled - Users will receive automatic emails when requests are approved or rejected
      </div>

      <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {['Pending', 'Approved', 'Rejected', 'Returned'].map(status => (
          <button 
            key={status} 
            className="btn" 
            onClick={() => setFilter(status)} 
            style={{ 
              backgroundColor: filter === status ? '#3498DB' : '#34495E', 
              color: '#FFFFFF', 
              border: 'none', 
              padding: '0.5rem 1rem', 
              borderRadius: '6px', 
              cursor: 'pointer', 
              fontWeight: '500' 
            }}
          >
            {status}
          </button>
        ))}
      </div>

      {filter === 'Pending' && requests.length > 0 && (
        <div style={{
          marginBottom: '1.5rem',
          padding: '1rem',
          backgroundColor: '#F8F9FA',
          borderRadius: '8px',
          border: '1px solid #E0E0E0',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <label style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem', 
              cursor: 'pointer',
              padding: '0.5rem 1rem',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E0E0E0',
              borderRadius: '6px',
              transition: 'border-color 0.3s'
            }}>
              <input
                type="checkbox"
                checked={selectedRequests.size === requests.length}
                onChange={toggleSelectAll}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
              <span style={{ 
                fontWeight: '600',
                color: '#7F8C8D'
              }}>
                {selectedRequests.size === 0 
                  ? 'Select All' 
                  : `${selectedRequests.size} selected`}
              </span>
            </label>
          </div>

          {selectedRequests.size > 0 && (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                onClick={bulkApprove}
                disabled={bulkProcessing}
                style={{
                  backgroundColor: '#27AE60',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  cursor: bulkProcessing ? 'not-allowed' : 'pointer',
                  fontWeight: '500',
                  opacity: bulkProcessing ? 0.6 : 1
                }}
              >
                {bulkProcessing ? '⏳ Processing...' : `✅ Approve ${selectedRequests.size}`}
              </button>
              <button
                onClick={bulkReject}
                disabled={bulkProcessing}
                style={{
                  backgroundColor: '#E74C3C',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  cursor: bulkProcessing ? 'not-allowed' : 'pointer',
                  fontWeight: '500',
                  opacity: bulkProcessing ? 0.6 : 1
                }}
              >
                {bulkProcessing ? '⏳ Processing...' : `❌ Reject ${selectedRequests.size}`}
              </button>
              <button
                onClick={exportSelected}
                disabled={bulkProcessing}
                style={{
                  backgroundColor: '#3498DB',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '0.5rem 1rem',
                  borderRadius: '6px',
                  cursor: bulkProcessing ? 'not-allowed' : 'pointer',
                  fontWeight: '500',
                  opacity: bulkProcessing ? 0.6 : 1
                }}
              >
                📥 Export Selected
              </button>
            </div>
          )}
        </div>
      )}

      {requests.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h3 style={{ color: '#2C3E50' }}>No {filter} Requests</h3>
          <p style={{ color: '#7F8C8D' }}>There are currently no requests with this status.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {requests.map(request => {
            const expectedReturn = request.expected_return_date || 
              (request.date_requested && calculateReturnDate(request.date_requested, request.duration || 7));
            
            return (
              <div key={request.id} className="card" style={{ padding: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem', flex: 1 }}>
                    {filter === 'Pending' && (
                      <input
                        type="checkbox"
                        checked={selectedRequests.has(request.id)}
                        onChange={() => toggleSelectRequest(request.id)}
                        style={{ 
                          width: '20px', 
                          height: '20px', 
                          cursor: 'pointer',
                          marginTop: '0.25rem'
                        }}
                      />
                    )}
                    <div>
                      <h3 style={{ margin: 0, marginBottom: '0.5rem' }}>{request.component_name}</h3>
                      <p style={{ margin: 0, lineHeight: '1.6' }}>
                        <strong>User:</strong> {request.user_name} ({request.student_id || request.teacher_id}) <br/>
                        <strong>Email:</strong> {request.user_email} <br/>
                        <strong>Quantity:</strong> {request.quantity} <br/>
                        
                        {/* PENDING: Show Requested on + Expected Return */}
                        {request.status === 'Pending' && (
                          <>
                            <strong>Requested on:</strong> {formatDate(request.date_requested)} <br/>
                            <strong>Expected Return:</strong> {expectedReturn ? formatDate(expectedReturn) : 'N/A'} <br/>
                          </>
                        )}
                        
                        {/* APPROVED: Show Requested on + Approved on + Return Date */}
                        {request.status === 'Approved' && (
                          <>
                            <strong>Requested on:</strong> {formatDate(request.date_requested)} <br/>
                            <strong>Approved on:</strong> {formatDate(request.date_approved)} <br/>
                            <strong>Return Date:</strong> {expectedReturn ? formatDate(expectedReturn) : 'N/A'} <br/>
                          </>
                        )}
                        
                        {/* REJECTED: Show Requested on + Expected Return */}
                        {request.status === 'Rejected' && (
                          <>
                            <strong>Requested on:</strong> {formatDate(request.date_requested)} <br/>
                            <strong>Expected Return:</strong> {expectedReturn ? formatDate(expectedReturn) : 'N/A'} <br/>
                          </>
                        )}
                        
                        {/* RETURNED: Show Requested on + Approved on + Returned on */}
                        {request.status === 'Returned' && (
                          <>
                            <strong>Requested on:</strong> {formatDate(request.date_requested)} <br/>
                            <strong>Approved on:</strong> {formatDate(request.date_approved)} <br/>
                            <strong>Returned on:</strong> {formatDate(request.return_date)} <br/>
                          </>
                        )}
                        
                        <strong>Purpose:</strong> {request.purpose}
                        {request.rejection_reason && (<span style={{color: '#E74C3C', display: 'block', marginTop: '0.5rem'}}><strong>Reason:</strong> {request.rejection_reason}</span>)}
                      </p>
                    </div>
                  </div>
                  {filter === 'Pending' && (
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button 
                        onClick={() => handleApprove(request)} 
                        disabled={processingId === request.id || bulkProcessing} 
                        style={{ 
                          backgroundColor: '#27AE60', 
                          color: '#FFFFFF', 
                          border: 'none', 
                          padding: '0.5rem 1rem', 
                          borderRadius: '6px', 
                          cursor: (processingId === request.id || bulkProcessing) ? 'not-allowed' : 'pointer', 
                          fontWeight: '500', 
                          opacity: (processingId === request.id || bulkProcessing) ? 0.6 : 1 
                        }}
                      >
                        {processingId === request.id ? '⏳' : '✅ Approve'}
                      </button>
                      <button 
                        onClick={() => handleReject(request)} 
                        disabled={processingId === request.id || bulkProcessing} 
                        style={{ 
                          backgroundColor: '#E74C3C', 
                          color: '#FFFFFF', 
                          border: 'none', 
                          padding: '0.5rem 1rem', 
                          borderRadius: '6px', 
                          cursor: (processingId === request.id || bulkProcessing) ? 'not-allowed' : 'pointer', 
                          fontWeight: '500', 
                          opacity: (processingId === request.id || bulkProcessing) ? 0.6 : 1 
                        }}
                      >
                        {processingId === request.id ? '⏳' : '❌ Reject'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default ManageRequests;