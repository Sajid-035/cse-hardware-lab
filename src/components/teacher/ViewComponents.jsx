import React, { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../../config/firebase';

function ViewComponents() {
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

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

  const categories = ['all', ...new Set(components.map(c => c.category).filter(Boolean))];

  const filteredComponents = components.filter(component => {
    const matchesSearch = component.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         component.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || component.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const totalComponents = components.reduce((sum, c) => sum + parseInt(c.quantity_total || 0), 0);
  const availableComponents = components.reduce((sum, c) => sum + parseInt(c.quantity_available || 0), 0);
  const borrowedComponents = totalComponents - availableComponents;

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <h3>Loading components...</h3>
      </div>
    );
  }

  return (
    <div>
      {/* Summary Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        marginBottom: '2rem'
      }}>
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--primary)' }}>
            {components.length}
          </div>
          <div className="text-muted">Total Types</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--success)' }}>
            {availableComponents}
          </div>
          <div className="text-muted">Available</div>
        </div>
        
        <div className="card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: '700', color: 'var(--warning)' }}>
            {borrowedComponents}
          </div>
          <div className="text-muted">Borrowed</div>
        </div>
      </div>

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

      {/* Components Table */}
      {filteredComponents.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem' }}>
          <p className="text-muted">No components found.</p>
        </div>
      ) : (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border)' }}>
                <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600' }}>Name</th>
                <th style={{ padding: '1rem', textAlign: 'left', fontWeight: '600' }}>Category</th>
                <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>Total</th>
                <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>Available</th>
                <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>Borrowed</th>
                <th style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>Condition</th>
              </tr>
            </thead>
            <tbody>
              {filteredComponents.map((component, index) => (
                <tr 
                  key={component.id}
                  style={{
                    borderBottom: '1px solid var(--border)',
                    backgroundColor: index % 2 === 0 ? 'transparent' : 'var(--background)'
                  }}
                >
                  <td style={{ padding: '1rem' }}>
                    <div style={{ fontWeight: '500' }}>{component.name}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-light)' }}>
                      {component.description}
                    </div>
                  </td>
                  <td style={{ padding: '1rem' }}>{component.category || 'N/A'}</td>
                  <td style={{ padding: '1rem', textAlign: 'center', fontWeight: '600' }}>
                    {component.quantity_total}
                  </td>
                  <td style={{ padding: '1rem', textAlign: 'center' }}>
                    <span style={{
                      backgroundColor: '#d4edda',
                      color: '#155724',
                      padding: '0.25rem 0.75rem',
                      borderRadius: '4px',
                      fontWeight: '500'
                    }}>
                      {component.quantity_available}
                    </span>
                  </td>
                  <td style={{ padding: '1rem', textAlign: 'center' }}>
                    <span style={{
                      backgroundColor: '#fff3cd',
                      color: '#856404',
                      padding: '0.25rem 0.75rem',
                      borderRadius: '4px',
                      fontWeight: '500'
                    }}>
                      {(component.quantity_total || 0) - (component.quantity_available || 0)}
                    </span>
                  </td>
                  <td style={{ padding: '1rem', textAlign: 'center' }}>
                    <span style={{
                      backgroundColor: component.condition === 'Good' ? '#d4edda' : '#fff3cd',
                      color: component.condition === 'Good' ? '#155724' : '#856404',
                      padding: '0.25rem 0.75rem',
                      borderRadius: '4px',
                      fontSize: '0.875rem'
                    }}>
                      {component.condition || 'Good'}
                    </span>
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

export default ViewComponents;