import React, { useState, useEffect } from 'react';
import { collection, getDocs, updateDoc, doc, query, where, writeBatch } from 'firebase/firestore';
import { db } from '../../config/firebase';

function ManageFines() {
  const [fines, setFines] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('Unpaid');
  const [selectedFines, setSelectedFines] = useState(new Set());
  const [bulkProcessing, setBulkProcessing] = useState(false);

  useEffect(() => {
    fetchFines();
  }, [filter]);

  const fetchFines = async () => {
    try {
      setLoading(true);
      const q = filter === 'All' 
        ? collection(db, 'fines') 
        : query(collection(db, 'fines'), where('status', '==', filter));
        
      const snapshot = await getDocs(q);
      const finesData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setFines(finesData.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
      setSelectedFines(new Set()); // Clear selection on filter change
      setLoading(false);
    } catch (error) {
      console.error('Error fetching fines:', error);
      setLoading(false);
    }
  };

  const handleMarkAsPaid = async (fineId) => {
    if (!window.confirm('Mark this fine as paid? This action cannot be undone.')) return;
    try {
      await updateDoc(doc(db, 'fines', fineId), {
        status: 'Paid',
        paidAt: new Date().toISOString()
      });
      alert('Fine marked as paid!');
      fetchFines();
    } catch (error) {
      console.error('Error updating fine:', error);
      alert('Error updating fine.');
    }
  };

  // Bulk Operations
  const toggleSelectFine = (fineId) => {
    const newSelected = new Set(selectedFines);
    if (newSelected.has(fineId)) {
      newSelected.delete(fineId);
    } else {
      newSelected.add(fineId);
    }
    setSelectedFines(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedFines.size === fines.length) {
      setSelectedFines(new Set());
    } else {
      setSelectedFines(new Set(fines.map(f => f.id)));
    }
  };

  const bulkMarkAsPaid = async () => {
    if (selectedFines.size === 0) {
      alert('Please select at least one fine.');
      return;
    }

    if (!window.confirm(`Mark ${selectedFines.size} fine(s) as paid? This action cannot be undone.`)) {
      return;
    }

    setBulkProcessing(true);
    let successCount = 0;
    let failCount = 0;

    try {
      // Use batch for better performance
      const batch = writeBatch(db);
      
      for (const fineId of selectedFines) {
        const fineRef = doc(db, 'fines', fineId);
        batch.update(fineRef, {
          status: 'Paid',
          paidAt: new Date().toISOString()
        });
        successCount++;
      }

      await batch.commit();
      
      setBulkProcessing(false);
      alert(`Bulk payment complete!\nSuccessful: ${successCount}\nFailed: ${failCount}`);
      fetchFines();
    } catch (error) {
      console.error('Error in bulk payment:', error);
      setBulkProcessing(false);
      alert('Error processing bulk payment. Please try again.');
    }
  };

  const exportSelected = () => {
    if (selectedFines.size === 0) {
      alert('Please select at least one fine to export.');
      return;
    }

    const selectedData = fines.filter(f => selectedFines.has(f.id));
    const csvContent = [
      ['Student Name', 'ID', 'Component', 'Reason', 'Amount', 'Status', 'Created Date'],
      ...selectedData.map(f => [
        f.user_name,
        f.borrower_id_number,
        f.component_name,
        `"${f.reason.replace(/"/g, '""')}"`,
        f.fine_amount.toFixed(2),
        f.status,
        new Date(f.createdAt).toLocaleDateString()
      ])
    ].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `selected_fines_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const exportAllFines = () => {
    if (fines.length === 0) {
      alert('No fines to export.');
      return;
    }

    const csvContent = [
      ['Student Name', 'ID', 'Component', 'Reason', 'Amount', 'Status', 'Created Date', 'Notes'],
      ...fines.map(f => [
        f.user_name,
        f.borrower_id_number,
        f.component_name,
        `"${f.reason.replace(/"/g, '""')}"`,
        f.fine_amount.toFixed(2),
        f.status,
        new Date(f.createdAt).toLocaleDateString(),
        f.notes ? `"${f.notes.replace(/"/g, '""')}"` : ''
      ])
    ].map(row => row.join(',')).join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fines_${filter.toLowerCase()}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const totalFines = fines.reduce((sum, f) => sum + f.fine_amount, 0);
  const unpaidFines = fines.filter(f => f.status === 'Unpaid').reduce((sum, f) => sum + f.fine_amount, 0);
  const paidFines = totalFines - unpaidFines;

  if (loading) {
    return <div style={{ textAlign: 'center', padding: '3rem' }}><h3>Loading fines...</h3></div>;
  }

  return (
    <div>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '1.5rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <h2 style={{ margin: 0 }}>💰 Manage Fines</h2>
        <button
          className="btn btn-secondary"
          onClick={exportAllFines}
        >
          📥 Export All {filter} Fines
        </button>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--primary)' }}>${totalFines.toFixed(2)}</div>
          <div className="text-muted">Total Fines ({filter})</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--danger)' }}>${unpaidFines.toFixed(2)}</div>
          <div className="text-muted">Unpaid Fines</div>
        </div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--success)' }}>${paidFines.toFixed(2)}</div>
          <div className="text-muted">Paid Fines</div>
        </div>
      </div>
      
      {/* Filter Buttons */}
      <div style={{ marginBottom: '1.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        {['Unpaid', 'Paid', 'All'].map(status => (
          <button 
            key={status}
            className={`btn ${filter === status ? 'btn-primary' :  'btn-custom'/*'btn-secondary'*/}`}
            onClick={() => setFilter(status)}
          >
            {status} Fines
          </button>
        ))}
      </div>

      {/* Bulk Actions Bar */}
      {filter === 'Unpaid' && fines.length > 0 && (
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
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={selectedFines.size === fines.length}
                onChange={toggleSelectAll}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
              <span style={{ fontWeight: '500' }}>
                {selectedFines.size === 0 
                  ? 'Select All' 
                  : `${selectedFines.size} selected`}
              </span>
            </label>
            {selectedFines.size > 0 && (
              <span style={{ color: 'var(--text-light)', fontSize: '0.875rem' }}>
                Total: ${fines.filter(f => selectedFines.has(f.id)).reduce((sum, f) => sum + f.fine_amount, 0).toFixed(2)}
              </span>
            )}
          </div>

          {selectedFines.size > 0 && (
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <button
                onClick={bulkMarkAsPaid}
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
                {bulkProcessing ? '⏳ Processing...' : `✅ Mark ${selectedFines.size} as Paid`}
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

      {fines.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h3>No {filter} Fines</h3>
          <p className="text-muted">There are no fines with this status.</p>
        </div>
      ) : (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border)' }}>
                {filter === 'Unpaid' && (
                  <th style={{ padding: '1rem', textAlign: 'center', width: '50px' }}>
                    <input
                      type="checkbox"
                      checked={selectedFines.size === fines.length}
                      onChange={toggleSelectAll}
                      style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                    />
                  </th>
                )}
                <th style={{ padding: '1rem', textAlign: 'left' }}>Student</th>
                <th style={{ padding: '1rem', textAlign: 'left' }}>Component</th>
                <th style={{ padding: '1rem', textAlign: 'left' }}>Reason</th>
                <th style={{ padding: '1rem', textAlign: 'center' }}>Amount</th>
                <th style={{ padding: '1rem', textAlign: 'center' }}>Status</th>
                <th style={{ padding: '1rem', textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {fines.map((fine, index) => (
                <tr key={fine.id} style={{ borderBottom: '1px solid var(--border)', backgroundColor: index % 2 === 0 ? 'transparent' : 'var(--background)' }}>
                  {filter === 'Unpaid' && (
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={selectedFines.has(fine.id)}
                        onChange={() => toggleSelectFine(fine.id)}
                        style={{ width: '18px', height: '18px', cursor: 'pointer' }}
                      />
                    </td>
                  )}
                  <td style={{ padding: '1rem', fontWeight: '500' }} data-label="Student">{fine.user_name}<br/><span style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>{fine.borrower_id_number}</span></td>
                  <td style={{ padding: '1rem' }} data-label="Component">{fine.component_name}</td>
                  <td style={{ padding: '1rem' }} data-label="Reason">{fine.reason}</td>
                  <td style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }} data-label="Amount">${fine.fine_amount.toFixed(2)}</td>
                  <td style={{ padding: '1rem', textAlign: 'center' }} data-label="Status">
                    <span style={{
                      padding: '0.25rem 0.75rem', borderRadius: '4px',
                      backgroundColor: fine.status === 'Paid' ? 'var(--success)' : 'var(--danger)',
                      color: 'white'
                    }}>{fine.status}</span>
                  </td>
                  <td style={{ padding: '1rem', textAlign: 'center' }} data-label="Action">
                    {fine.status === 'Unpaid' && (
                      <button 
                        className="btn btn-primary" 
                        onClick={() => handleMarkAsPaid(fine.id)}
                        disabled={bulkProcessing}
                        style={{
                          opacity: bulkProcessing ? 0.6 : 1,
                          cursor: bulkProcessing ? 'not-allowed' : 'pointer'
                        }}
                      >
                        ✅ Mark Paid
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ManageFines;