import React, { useState, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Landing from './pages/Landing'; 
import Auth from './components/Auth/Auth'; 
import Dashboard from './components/Dashboard/Dashboard'; 
import Analytics from './pages/Analytics';

// 🩺 NEW: Import the Doctor's Portal
import DoctorView from './components/Dashboard/DoctorView'; 

function App() {
  // Read from LocalStorage so data survives page refreshes
  const [familyData, setFamilyData] = useState(() => {
    const savedData = localStorage.getItem('lafiyaFamilyData');
    return savedData ? JSON.parse(savedData) : {
      familyName: '',
      familySize: 0,
      password: '',
      members: [],
      id: ''
    };
  });

  // Custom setter that updates both React state AND LocalStorage
  const updateGlobalData = (newData) => {
    setFamilyData(newData);
    localStorage.setItem('lafiyaFamilyData', JSON.stringify(newData));
  };

  return (
    <>
      <Navbar />
      <div className="main-content">
        <Routes>
          <Route path="/" element={<Landing />} />
          
          {/* Pass BOTH the saved data (for login check) and the setter (for registration) */}
          <Route 
            path="/auth" 
            element={<Auth globalFamilyData={familyData} setGlobalFamilyData={updateGlobalData} />} 
          />
          
          <Route 
            path="/family-hub" 
            element={<Dashboard familyData={familyData} />} 
          />
          
          <Route path="/analytics" element={<Analytics />} />

          {/* 🩺 NEW: The Doctor's Portal Route */}
          <Route path="/family/:id" element={<DoctorView />} />
          
        </Routes>
      </div>
    </>
  );
}

export default App;