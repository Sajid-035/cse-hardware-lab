import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import BorrowRequest from './BorrowRequest';

function BrowseComponents() {
  const { currentUser } = useAuth();
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedComponent, setSelectedComponent] = useState(null);
  const [showBorrowModal, setShowBorrowModal] = useState(false);

  useEffect(() => {
    fetchComponents();
  }, []);

  const fetchComponents = async () => {
    try {
      setLoading(true);
      const componentsRef = collection(db, 'components');
      const snapshot = await getDocs(componentsRef);
      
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

  const categories = ['all', ...new Set(components.map(c => c.category).filter(Boolean))];

  const filteredComponents = components.filter(component => {
    const matchesSearch = component.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         component.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || component.category === selectedCategory;
    const isAvailable = component.quantity_available > 0;
    
    return matchesSearch && matchesCategory && isAvailable;
  });

  const handleBorrowClick = (component) => {
    setSelectedComponent(component);
    setShowBorrowModal(true);
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <h3>Loading components...</h3>
      </div>
    );
  }

  if (components.length === 0) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
        <h3>No Components Available</h3>
        <p className="text-muted">The lab inventory is currently empty. Please check back later.</p>
      </div>
    );
  }

  return (
    <div>
      {/* Search and Filter */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr auto',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <input
          type="text"
          className="input-field"
          placeholder="🔍 Search components..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        
        <select
          className="input-field"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          style={{ minWidth: '200px' }}
        >
          <option value="all">All Categories</option>
          {categories.filter(c => c !== 'all').map(category => (
            <option key={category} value={category}>{category}</option>
          ))}
        </select>
      </div>

      {/* Components Grid */}
      {filteredComponents.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p className="text-muted">No components found matching your criteria.</p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
          gap: '1.5rem'
        }}>
          {filteredComponents.map(component => (
            <div key={component.id} className="card">
              <div style={{ marginBottom: '1rem' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'start',
                  marginBottom: '0.5rem'
                }}>
                  <h3 style={{ margin: 0, fontSize: '1.25rem' }}>{component.name}</h3>
                  <span style={{
                    backgroundColor: component.condition === 'Good' ? '#d4edda' : '#fff3cd',
                    color: component.condition === 'Good' ? '#155724' : '#856404',
                    padding: '0.25rem 0.5rem',
                    borderRadius: '4px',
                    fontSize: '0.75rem',
                    fontWeight: '500'
                  }}>
                    {component.condition || 'Good'}
                  </span>
                </div>
                
                <p style={{
                  color: 'var(--text-light)',
                  fontSize: '0.875rem',
                  margin: '0.5rem 0'
                }}>
                  {component.category || 'Uncategorized'}
                </p>
                
                <p className="text-muted" style={{ fontSize: '0.875rem' }}>
                  {component.description || 'No description available'}
                </p>
              </div>

              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingTop: '1rem',
                borderTop: '1px solid var(--border)'
              }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>
                    Available
                  </div>
                  <div style={{ fontSize: '1.5rem', fontWeight: '600', color: 'var(--accent)' }}>
                    {component.quantity_available}/{component.quantity_total}
                  </div>
                </div>
                
                <button
                  onClick={() => handleBorrowClick(component)}
                  className="btn btn-primary"
                  disabled={component.quantity_available === 0}
                >
                  Request Borrow
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Borrow Request Modal */}
      {showBorrowModal && selectedComponent && (
        <BorrowRequest
          component={selectedComponent}
          onClose={() => {
            setShowBorrowModal(false);
            setSelectedComponent(null);
          }}
          onSuccess={() => {
            setShowBorrowModal(false);
            setSelectedComponent(null);
            fetchComponents(); 
          }}
        />
      )}
    </div>
  );
}

export default BrowseComponents;