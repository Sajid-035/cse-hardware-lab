
import React, { useState } from 'react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    
    const teacherIdentifier = userRole?.teacherId || userRole?.teacher_id;

    if (!teacherIdentifier) {
        setError("Your user profile is missing a Teacher ID. Cannot submit request.");
        console.error("CRITICAL: UserRole object is missing teacherId or teacher_id", userRole);
        setLoading(false);
        return;
    }

    setLoading(true);

    try {
      const requestData = {
        user_id: currentUser.uid,
        user_name: userRole.name,
        user_email: userRole.email,
        teacher_id: teacherIdentifier, 
        component_id: component.id,
        component_name: component.name,
        quantity: parseInt(formData.quantity),
        purpose: formData.purpose,
        duration: parseInt(formData.duration),
        status: 'Pending',
        date_requested: serverTimestamp(), 
      };

      const docRef = await addDoc(collection(db, 'borrow_requests'), requestData);

      // This creates the log entry with a correct, readable date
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
    <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
      <div className="card modal-content" style={{ maxWidth: '500px', width: '100%', padding: '2rem' }}>
        <h2 style={{ marginBottom: '1rem' }}>Request: {component.name}</h2>
        <p className="text-muted">Available: {component.quantity_available}</p>
        <form onSubmit={handleSubmit} style={{ marginTop: '1.5rem' }}>
          {error && <p style={{ color: 'red', marginBottom: '1rem' }}>{error}</p>}
          <div className="input-group"><label>Quantity</label><input type="number" name="quantity" className="input-field" min="1" max={component.quantity_available} value={formData.quantity} onChange={handleChange} required /></div>
          <div className="input-group"><label>Duration (days)</label><input type="number" name="duration" className="input-field" min="1" max="30" value={formData.duration} onChange={handleChange} required /></div>
          <div className="input-group"><label>Purpose</label><textarea name="purpose" className="input-field" rows="3" value={formData.purpose} onChange={handleChange} required /></div>
          <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
            <button type="button" onClick={onClose} className="btn btn-secondary" disabled={loading}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? 'Submitting...' : 'Submit Request'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
export default BorrowRequest;