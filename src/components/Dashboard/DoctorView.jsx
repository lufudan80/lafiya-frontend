import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Dashboard.css'; 

const DoctorView = () => {
  const { id } = useParams(); // This grabs the Family ID right from the URL!
  const navigate = useNavigate();

  const [familyData, setFamilyData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDoctorData = async () => {
      try {
        // Notice: NO token is sent here! The doctor is bypassing the login screen.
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

  return (
    <div className="dashboard-wrapper">
      <nav className="pro-nav">
        <div className="nav-left">
          <div className="dash-logo">Lafiya<span>Hub</span> <span style={{color: '#ef4444', fontSize: '14px', marginLeft: '10px'}}>| DOCTOR PORTAL</span></div>
        </div>
        <div className="nav-right">
           <span style={{backgroundColor: '#10b981', color: 'white', padding: '5px 10px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold'}}>Secure Read-Only Access</span>
        </div>
      </nav>

      <main className="dash-content">
        <div className="panel-header">
          <h2>{familyData.familyName} Family Medical Records</h2>
          <p>Verified Lafiya ID: {familyData.id}</p>
        </div>

        <div className="insights-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          
          {/* Members List */}
          <div className="side-panel glass-card">
            <h3>👥 Registered Patients</h3>
            <div className="history-list">
              {familyData.members && familyData.members.length > 0 ? familyData.members.map((member, idx) => (
                <div key={idx} className="list-item" style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '10px', marginBottom: '10px' }}>
                  <div className="item-meta">
                    <strong style={{ fontSize: '1.1rem' }}>{member.name}</strong>
                    <br/>
                    <small>Relationship: {member.relationship}</small>
                  </div>
                </div>
              )) : <p>No members found.</p>}
            </div>
          </div>

          {/* Active Medications */}
          <div className="side-panel glass-card">
            <h3>💊 Active Prescriptions</h3>
            <div className="med-list">
              {familyData.medications && familyData.medications.length > 0 ? familyData.medications.map(med => (
                <div key={med.id} className="list-item" style={{ borderLeft: '4px solid #0ea5e9', paddingLeft: '10px', marginBottom: '10px' }}>
                  <div className="item-meta">
                    <strong>{med.name}</strong>
                    <br/>
                    <small>{med.dosesPerDay}x daily • For: {med.member}</small>
                  </div>
                </div>
              )) : <p>No active prescriptions.</p>}
            </div>
          </div>

          {/* Medical Vault - Full Width */}
          <div className="side-panel glass-card" style={{ gridColumn: '1 / -1' }}>
            <h3>📄 Cloud Medical Vault (Scans & Reports)</h3>
            <div className="vault-list" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '15px' }}>
              {familyData.vaultFiles && familyData.vaultFiles.length > 0 ? familyData.vaultFiles.map(f => (
                <div key={f.id} className="list-item" style={{ border: '1px solid #e2e8f0', padding: '15px', borderRadius: '8px', background: '#f8fafc' }}>
                  <div className="item-meta">
                    <strong>
                      {f.url ? (
                        <a href={f.url} target="_blank" rel="noopener noreferrer" style={{color: '#0ea5e9', textDecoration: 'none', fontWeight: 'bold'}}>
                          📄 {f.name} (Click to View)
                        </a>
                      ) : (
                        `📄 ${f.name}`
                      )}
                    </strong>
                    <br/>
                    <small style={{ color: '#64748b', marginTop: '5px', display: 'block' }}>Patient: {f.owner} • Uploaded: {f.date}</small>
                  </div>
                </div>
              )) : <p>No documents in vault.</p>}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
};

export default DoctorView;