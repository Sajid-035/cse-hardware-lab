

import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where, orderBy } from 'firebase/firestore';
import { db } from '../../config/firebase';
import BorrowRequest from './BorrowRequest'; // Uses the teacher's BorrowRequest form

function BrowseComponents() {
  const [components, setComponents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [selectedComponent, setSelectedComponent] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  
  useEffect(() => {
    const fetchComponents = async () => {
      setLoading(true);
      try {
        // Query for components that are actually available to borrow
        const q = query(
          collection(db, 'components'),
          where('quantity_available', '>', 0),
          orderBy('name')
        );
        const snapshot = await getDocs(q);
        const componentsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setComponents(componentsData);
      } catch (error) {
        console.error("Error fetching components: ", error);
      } finally {
        setLoading(false);
      }
    };
    
    fetchComponents();
  }, []); // The empty dependency array [] ensures this runs only once on mount.

  const handleRequestClick = (component) => {
    setSelectedComponent(component);
    setShowRequestModal(true);
  };

  const handleRequestSuccess = () => {
    setShowRequestModal(false);
    alert('Your borrow request has been submitted successfully!');
    
  };

  const categories = ['all', ...new Set(components.map(c => c.category).filter(Boolean))];
  const filteredComponents = components.filter(c => {
    const matchesCategory = selectedCategory === 'all' || c.category === selectedCategory;
    const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  if (loading) return <div style={{ textAlign: 'center', padding: '3rem' }}><h3>Loading available components...</h3></div>;

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '1rem', marginBottom: '2rem' }}>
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
        >
          <option value="all">All Categories</option>
          {categories.filter(c => c !== 'all').map(cat => <option key={cat} value={cat}>{cat}</option>)}
        </select>
      </div>

      {filteredComponents.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
          {filteredComponents.map(component => (
            <div key={component.id} className="card" style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ flexGrow: 1 }}>
                <h3 style={{ marginBottom: '0.5rem' }}>{component.name}</h3>
                <p className="text-muted" style={{ fontSize: '0.875rem' }}>{component.description}</p>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
                <div style={{ fontSize: '0.875rem' }}>
                  Available: <strong>{component.quantity_available}/{component.quantity_total}</strong>
                </div>
                <button className="btn btn-primary" onClick={() => handleRequestClick(component)}>
                  Borrow For Myself
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
         <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
            <h3>No Components Available</h3>
            <p className="text-muted">There are currently no components available to borrow.</p>
        </div>
      )}

      {showRequestModal && (
        <BorrowRequest
          component={selectedComponent}
          onClose={() => setShowRequestModal(false)}
          onSuccess={handleRequestSuccess}
        />
      )}
    </div>
  );
}

export default BrowseComponents;