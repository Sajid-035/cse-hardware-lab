import React, { useState, useEffect } from 'react';
import { collection, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';

function ManageComponents() {
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentComponent, setCurrentComponent] = useState({
    name: '',
    category: '',
    quantity_total: 1,
    quantity_available: 1,
    condition: 'Good',
    description: ''
  });
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchComponents();
  }, []);

  const fetchComponents = async () => {
    try {
      setLoading(true);
      const snapshot = await getDocs(collection(db, 'components'));
      const componentsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setComponents(componentsData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching components:', error);
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    let newComponent = { ...currentComponent, [name]: value };
    // Sync available quantity with total if it's being added
    if (name === 'quantity_total' && !isEditing) {
      newComponent.quantity_available = value;
    }
    setCurrentComponent(newComponent);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!currentComponent.name || !currentComponent.category || currentComponent.quantity_total <= 0) {
      alert('Please fill in all required fields.');
      return;
    }

    try {
      if (isEditing) {
        const componentRef = doc(db, 'components', currentComponent.id);
        await updateDoc(componentRef, currentComponent);
        alert('Component updated successfully!');
      } else {
        await addDoc(collection(db, 'components'), {
          ...currentComponent,
          quantity_available: Number(currentComponent.quantity_total), // Ensure available matches total on creation
          createdAt: serverTimestamp()
        });
        alert('Component added successfully!');
      }
      closeModal();
      fetchComponents();
    } catch (error) {
      console.error('Error saving component:', error);
      alert('Error saving component.');
    }
  };

  const openAddModal = () => {
    setIsEditing(false);
    setCurrentComponent({
      name: '', category: '', quantity_total: 1, quantity_available: 1, condition: 'Good', description: ''
    });
    setShowModal(true);
  };

  const openEditModal = (component) => {
    setIsEditing(true);
    setCurrentComponent(component);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this component?')) return;
    try {
      await deleteDoc(doc(db, 'components', id));
      alert('Component deleted successfully!');
      fetchComponents();
    } catch (error) {
      console.error('Error deleting component:', error);
      alert('Error deleting component.');
    }
  };

  const closeModal = () => {
    setShowModal(false);
  };

  const filteredComponents = components.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <h3>Loading components...</h3>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <h2>📦 Manage Components</h2>
        <button className="btn btn-primary" onClick={openAddModal}>
          ➕ Add Component
        </button>
      </div>

      <input
        type="text"
        className="input-field"
        placeholder="🔍 Search by name or category..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        style={{ marginBottom: '1.5rem', width: '100%' }}
      />

      <div className="card" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid var(--border)' }}>
              <th style={{ padding: '1rem', textAlign: 'left' }}>Name</th>
              <th style={{ padding: '1rem', textAlign: 'left' }}>Category</th>
              <th style={{ padding: '1rem', textAlign: 'center' }}>Available</th>
              <th style={{ padding: '1rem', textAlign: 'center' }}>Total</th>
              <th style={{ padding: '1rem', textAlign: 'center' }}>Condition</th>
              <th style={{ padding: '1rem', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredComponents.map((component, index) => (
              <tr key={component.id} style={{ borderBottom: '1px solid var(--border)', backgroundColor: index % 2 === 0 ? 'transparent' : 'var(--background)' }}>
                <td style={{ padding: '1rem', fontWeight: '500' }}>{component.name}</td>
                <td style={{ padding: '1rem' }}>{component.category}</td>
                <td style={{ padding: '1rem', textAlign: 'center' }}>{component.quantity_available}</td>
                <td style={{ padding: '1rem', textAlign: 'center' }}>{component.quantity_total}</td>
                <td style={{ padding: '1rem', textAlign: 'center' }}>{component.condition}</td>
                <td style={{ padding: '1rem', textAlign: 'center', display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                  <button className="btn" onClick={() => openEditModal(component)} style={{ padding: '0.5rem' }}>✏️ Edit</button>
                  <button className="btn btn-danger" onClick={() => handleDelete(component.id)} style={{ padding: '0.5rem' }}>🗑️ Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredComponents.length === 0 && <p style={{ textAlign: 'center', padding: '2rem' }}>No components found.</p>}
      </div>

      {showModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card" style={{ maxWidth: '500px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ marginBottom: '1.5rem' }}>{isEditing ? '✏️ Edit Component' : '➕ Add New Component'}</h3>
            <form onSubmit={handleSubmit}>
              <div style={{ marginBottom: '1rem' }}>
                <label className="form-label">Component Name</label>
                <input type="text" name="name" className="input-field" value={currentComponent.name} onChange={handleInputChange} required />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label className="form-label">Category</label>
                <input type="text" name="category" className="input-field" value={currentComponent.category} onChange={handleInputChange} required />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label className="form-label">Total Quantity</label>
                <input type="number" name="quantity_total" min="1" className="input-field" value={currentComponent.quantity_total} onChange={handleInputChange} required />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label className="form-label">Condition</label>
                <select name="condition" className="input-field" value={currentComponent.condition} onChange={handleInputChange}>
                  <option value="Good">Good</option>
                  <option value="Damaged">Damaged</option>
                  <option value="In Repair">In Repair</option>
                </select>
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label className="form-label">Description</label>
                <textarea name="description" className="input-field" rows="3" value={currentComponent.description} onChange={handleInputChange}></textarea>
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>{isEditing ? '💾 Save Changes' : '➕ Add Component'}</button>
                <button type="button" className="btn btn-secondary" style={{ flex: 1 }} onClick={closeModal}>❌ Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default ManageComponents;