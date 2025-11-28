
import React, { useState } from 'react';
import { collection, addDoc, serverTimestamp, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';

function BorrowRequest({ component, onClose, onSuccess }) {
  const { currentUser, userRole } = useAuth();
  const [formData, setFormData] = useState({ quantity: 1, purpose: '', duration: 7 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const checkBorrowLimit = async () => {
    if (userRole.role !== 'student') return true;

    try {
      const q = query(
        collection(db, 'borrow_requests'),
        where('user_id', '==', currentUser.uid),
        where('status', 'in', ['Pending', 'Approved'])
      );
      
      const snapshot = await getDocs(q);
      const activeCount = snapshot.size;

      if (activeCount >= 2) {
        setError(`Borrow limit reached. You have ${activeCount} active or pending requests.`);
        return false;
      }
      return true;
    } catch (err) {
      console.error('Error checking borrow limit:', err);
      setError('Failed to verify your borrow limit. Please try again.');
      return false;
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const canBorrow = await checkBorrowLimit();
    if (!canBorrow) {
      setLoading(false);
      return;
    }

    try {
      // Create borrow_request with serverTimestamp for date_requested
      const requestData = {
        user_id: currentUser.uid,
        user_name: userRole.name,
        user_email: userRole.email,
        student_id: userRole.studentId || 'N/A',
        component_id: component.id,
        component_name: component.name,
        quantity: parseInt(formData.quantity),
        purpose: formData.purpose,
        duration: parseInt(formData.duration),
        status: 'Pending',
        date_requested: serverTimestamp(),
      };

      const docRef = await addDoc(collection(db, 'borrow_requests'), requestData);

      // Create log with a standard JavaScript Date
      await addDoc(collection(db, 'logs'), {
        user_id: currentUser.uid,
        action: 'Borrow Request Created',
        description: `${userRole.name} requested ${formData.quantity}x ${component.name}`,
        timestamp: new Date().toISOString(), 
        related_request_id: docRef.id
      });

      onSuccess();
    } catch (err) {
      console.error('Error creating borrow request:', err);
      setError('Failed to submit request. Please try again.');
    } finally {
      setLoading(false);
    }
  };
  
  
  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
      <div style={{ backgroundColor: 'var(--white)', borderRadius: 'var(--radius-lg)', padding: '2rem', maxWidth: '500px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
        <h2 style={{ marginBottom: '1rem' }}>Request to Borrow</h2>
        <div style={{ backgroundColor: 'var(--background)', padding: '1rem', borderRadius: 'var(--radius-sm)', marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1.125rem', marginBottom: '0.5rem' }}>{component.name}</h3>
          <p className="text-muted" style={{ fontSize: '0.875rem', margin: 0 }}>Available: {component.quantity_available} units</p>
        </div>
        <form onSubmit={handleSubmit}>
          {error && (<div style={{ padding: '0.75rem', backgroundColor: '#fee', border: '1px solid #fcc', borderRadius: 'var(--radius-sm)', color: 'var(--danger)', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>)}
          <div className="input-group"><label>Quantity *</label><input type="number" name="quantity" className="input-field" min="1" max={component.quantity_available} value={formData.quantity} onChange={handleChange} required /><small className="text-muted">Max available: {component.quantity_available}</small></div>
          <div className="input-group"><label>Duration (days) *</label><input type="number" name="duration" className="input-field" min="1" max="30" value={formData.duration} onChange={handleChange} required /><small className="text-muted">Maximum 30 days</small></div>
          <div className="input-group"><label>Purpose *</label><textarea name="purpose" className="input-field" rows="4" placeholder="Explain why you need this component..." value={formData.purpose} onChange={handleChange} required style={{ resize: 'vertical' }} /></div>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary" style={{ flex: 1 }} disabled={loading}>Cancel</button>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>{loading ? 'Submitting...' : 'Submit Request'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
export default BorrowRequest;