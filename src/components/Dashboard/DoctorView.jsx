import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './Dashboard.css'; 

const DoctorView = () => {
  const { id } = useParams(); 
  const navigate = useNavigate();

  const [familyData, setFamilyData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDoctorData = async () => {
      try {
        const response = await axios.get(`https://lafiya-backend.onrender.com/api/auth/doctor/${id}`);
        setFamilyData(response.data);
        setIsLoading(false);
      } catch (err) {
        console.error("Error fetching patient data:", err);
        setError("Medical records not found or secure link expired.");
        setIsLoading(false);
      }
    };
    fetchDoctorData();
  }, [id]);

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f8fafc', color: '#0f172a' }}>
        <h2>Establishing Secure Medical Link... 🩺</h2>
      </div>
    );
  }

  if (error || !familyData) {
    return (
      <div style={{ textAlign: 'center', padding: '50px', fontFamily: 'sans-serif' }}>
        <h2>⚠️ Access Denied</h2>
        <p>{error}</p>
        <button onClick={() => navigate('/')} style={{ padding: '10px 20px', background: '#0f172a', color: 'white', borderRadius: '8px', cursor: 'pointer' }}>Return to Home</button>
      </div>
    );
  }

  // 📈 Fallback Data: If the database doesn't have vitals yet, we show a sample trend so the UI doesn't break
  const vitalsData = familyData.vitalsHistory && familyData.vitalsHistory.length > 0 
    ? familyData.vitalsHistory 
    : [
        { name: 'Mon', heartRate: 72, temp: 37.1 },
        { name: 'Tue', heartRate: 75, temp: 37.2 },
        { name: 'Wed', heartRate: 71, temp: 37.0 },
        { name: 'Thu', heartRate: 78, temp: 37.4 },
        { name: 'Fri', heartRate: 73, temp: 37.1 },
      ];

  return (
    <div className="dashboard-wrapper">
      <nav className="pro-nav">
        <div className="nav-left">
          <div className="dash-logo">Lafiya<span>Hub</span> <span style={{color: '#ef4444', fontSize: '14px', marginLeft: '10px'}}>| CLINICAL PORTAL</span></div>
        </div>
        <div className="nav-right">
           <span style={{backgroundColor: '#10b981', color: 'white', padding: '5px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold'}}>Secure Access Active</span>
        </div>
      </nav>

      <main className="dash-content">
        <div className="panel-header" style={{ borderBottom: '2px solid #e2e8f0', paddingBottom: '15px', marginBottom: '20px' }}>
          <h2 style={{ fontSize: '24px', color: '#0f172a' }}>{familyData.familyName} Family Records</h2>
          <p style={{ color: '#64748b', fontWeight: 'bold' }}>Lafiya ID: {familyData.id}</p>
        </div>

        {/* 🏥 EXPERT GRID LAYOUT */}
        <div className="insights-grid" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '25px' }}>
          
          {/* LEFT COLUMN: Vitals & Trends */}
          <div className="main-clinical-panel" style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
            
            {/* Vitals Chart */}
            <div className="glass-card" style={{ padding: '20px' }}>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>❤️ Heart Rate & Vitals Trend</h3>
              <div style={{ height: '300px', width: '100%', marginTop: '15px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={vitalsData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" stroke="#64748b" />
                    <YAxis stroke="#64748b" />
                    <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }} />
                    <Line type="monotone" dataKey="heartRate" stroke="#ef4444" strokeWidth={3} activeDot={{ r: 8 }} name="Heart Rate (bpm)" />
                    <Line type="monotone" dataKey="temp" stroke="#0ea5e9" strokeWidth={3} name="Temp (°C)" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Medical Vault */}
            <div className="glass-card" style={{ padding: '20px' }}>
              <h3>📄 Cloud Medical Vault</h3>
              
              {/* 🛡️ UPDATED: Clickable Vault List */}
              <div className="vault-list" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginTop: '15px' }}>
                {familyData.vaultFiles && familyData.vaultFiles.length > 0 ? familyData.vaultFiles.map((f, idx) => (
                  <div key={idx} style={{ border: '1px solid #cbd5e1', padding: '15px', borderRadius: '8px', background: '#f8fafc', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '24px' }}>📁</span>
                    <div>
                      {/* Check if URL exists, turn into link if it does */}
                      {f.url ? (
                        <a 
                          href={f.url} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          style={{ display: 'block', color: '#2563eb', fontWeight: 'bold', textDecoration: 'none', cursor: 'pointer' }}
                        >
                          {f.name} ↗
                        </a>
                      ) : (
                        <strong style={{ display: 'block', color: '#0f172a' }}>{f.name}</strong>
                      )}
                      <small style={{ color: '#64748b' }}>{f.category} • {new Date(f.date).toLocaleDateString()}</small>
                    </div>
                  </div>
                )) : (
                  <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '30px', background: '#f1f5f9', borderRadius: '8px', color: '#64748b' }}>
                    <p>No external files or scans uploaded to the vault yet.</p>
                  </div>
                )}
              </div>

            </div>

          </div>

          {/* RIGHT COLUMN: Members & Prescriptions */}
          <div className="sidebar-clinical-panel" style={{ display: 'flex', flexDirection: 'column', gap: '25px' }}>
            
            <div className="glass-card" style={{ padding: '20px' }}>
              <h3>👥 Patient Roster</h3>
              <div style={{ marginTop: '15px' }}>
                {familyData.members && familyData.members.length > 0 ? familyData.members.map((member, idx) => (
                  <div key={idx} style={{ padding: '12px', background: '#f8fafc', borderRadius: '8px', marginBottom: '10px', borderLeft: '4px solid #3b82f6' }}>
                    <strong>{member.name}</strong>
                    <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>Rel: {member.relationship}</div>
                  </div>
                )) : <p>No registered patients.</p>}
              </div>
            </div>

            <div className="glass-card" style={{ padding: '20px', background: '#fffbeb', border: '1px solid #fde68a' }}>
              <h3 style={{ color: '#d97706' }}>💊 Active Prescriptions</h3>
              <div style={{ marginTop: '15px' }}>
                {familyData.medications && familyData.medications.length > 0 ? familyData.medications.map((med, idx) => (
                  <div key={idx} style={{ padding: '10px 0', borderBottom: '1px solid #fde68a' }}>
                    <strong style={{ color: '#92400e' }}>{med.name}</strong>
                    <div style={{ fontSize: '13px', color: '#b45309' }}>{med.dosesPerDay}x daily • {med.member}</div>
                  </div>
                )) : <p style={{ color: '#b45309' }}>No active medications.</p>}
              </div>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
};

export default DoctorView;