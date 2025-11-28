

import React from 'react';

function MyFines() {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
      <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🛡️</div>
      <h2 style={{ marginBottom: '0.5rem' }}>No Fines Applicable</h2>
      <p className="text-muted">
        As a teacher, you are exempt from any fines for damaged or lost components.
      </p>
    </div>
  );
}

export default MyFines;