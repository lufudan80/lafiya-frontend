import React from 'react';
import { Link } from 'react-router-dom';

function Navbar() {
  return (
    <nav style={{ padding: '20px', backgroundColor: '#e2e8f0', display: 'flex', gap: '20px' }}>
      <strong>Lafiya Health Hub</strong>
      <Link to="/">Home</Link>
      <Link to="/auth">Login</Link>
      <Link to="/family-hub">Family Hub</Link>
      <Link to="/analytics">Analytics</Link>
    </nav>
  );
}

export default Navbar;