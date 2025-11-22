import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

export default function Header(){
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  function logout(){
    localStorage.removeItem('token');
    localStorage.removeItem('profile'); // if you cached profile
    navigate('/login');
  }

  return (
    <header className="topbar">
      <div className="brand">
        <span className="logo-icon">⚡</span>
        <Link to="/">Women's Safety Portal</Link>
      </div>
      <nav>
        <Link to="/dashboard">Home</Link>
        <Link to="/police">Locate Police</Link>
        <Link to="/community">Community</Link> {/* new */}
        {token ? (
          <>
            <Link to="/profile">Profile</Link>
            <button className="link-btn" onClick={logout}>Sign Out</button>
          </>
        ) : (
          <>
            <Link to="/login">Sign In</Link>
            <Link to="/register" className="btn">Register</Link>
          </>
        )}
      </nav>
    </header>
  );
}