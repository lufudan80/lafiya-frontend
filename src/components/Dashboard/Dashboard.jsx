import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LineChart, Line, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
import { useNavigate } from 'react-router-dom';
import axios from 'axios'; 
import './Dashboard.css';

const SYMPTOM_DATABASE = [
  { id: 1, name: "High Blood Pressure Trend", minAge: 18, maxAge: 120 },
  { id: 2, name: "Elevated Blood Sugar", minAge: 12, maxAge: 120 },
  { id: 3, name: "Respiratory Difficulty", minAge: 2, maxAge: 120 },
  { id: 4, name: "Severe Abdominal Pain", minAge: 15, maxAge: 120 },
  { id: 5, name: "Chronic Fatigue / Paleness", minAge: 0, maxAge: 120 },
  { id: 6, name: "Fever / Malaria Risk", minAge: 0, maxAge: 120 },
  { id: 7, name: "Weight Loss / Malnutrition", minAge: 0, maxAge: 12 },
  { id: 8, name: "Joint Pain / Swelling", minAge: 40, maxAge: 120 },
  { id: 9, name: "Sickle Cell Observation", minAge: 0, maxAge: 120 }
];

const Dashboard = () => {
  const navigate = useNavigate();
  
  const [familyData, setFamilyData] = useState({ members: [], familyName: "", id: "" });
  const [isLoading, setIsLoading] = useState(true);

  const [memberRisks, setMemberRisks] = useState({});
  const [memberVitals, setMemberVitals] = useState({});
  const [memberTrends, setMemberTrends] = useState({});
  const [memberActivities, setMemberActivities] = useState({});

  // 🔌 NEW: State to control the Add Member popup
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);

  useEffect(() => {
    const fetchFamilyData = async () => {
      const token = localStorage.getItem('token'); 

      if (!token) {
        navigate('/'); 
        return;
      }

      try {
        const response = await axios.get('https://lafiya-backend.onrender.com/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` }
        });

        const dbUser = response.data;
        const currentFamilyId = dbUser.email; 

        setFamilyData({
          id: currentFamilyId, 
          familyName: dbUser.fullName,
          members: dbUser.familyMembers 
        });
        
        setMemberRisks(JSON.parse(localStorage.getItem(`lafiyaRisks_${currentFamilyId}`)) || {});
        setMemberVitals(JSON.parse(localStorage.getItem(`lafiyaVitals_${currentFamilyId}`)) || {});
        setMemberTrends(JSON.parse(localStorage.getItem(`lafiyaTrends_${currentFamilyId}`)) || {});
        setMemberActivities(JSON.parse(localStorage.getItem(`lafiyaActivities_${currentFamilyId}`)) || {});

        setIsLoading(false);

      } catch (error) {
        localStorage.removeItem('token'); 
        navigate('/'); 
      }
    };

    fetchFamilyData();
  }, [navigate]);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeVitalsModal, setActiveVitalsModal] = useState(null);
  const [aiStatus, setAiStatus] = useState("idle"); 

  const getAge = (dob) => {
    if (!dob || isNaN(new Date(dob))) return "Unknown"; 
    const today = new Date();
    const birthDate = new Date(dob);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    return age;
  };

  const handleRiskToggle = (memberIndex, symptomName) => {
    const currentRisks = memberRisks[memberIndex] || [];
    const isAdding = !currentRisks.includes(symptomName);
    
    const updatedRisks = isAdding
      ? [...currentRisks, symptomName]
      : currentRisks.filter(r => r !== symptomName);
      
    const newRisksObj = { ...memberRisks, [memberIndex]: updatedRisks };
    setMemberRisks(newRisksObj);
    
    localStorage.setItem(`lafiyaRisks_${familyData.id}`, JSON.stringify(newRisksObj));

    if (isAdding) {
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); 
      
      setMemberActivities(prev => {
        const newActivitiesObj = {
          ...prev,
          [memberIndex]: [
            { id: Date.now(), time: `Today, ${timeStr}`, desc: `Flagged observation: ${symptomName}`, color: '#f59e0b' },
            ...(prev[memberIndex] || [])
          ]
        };
        localStorage.setItem(`lafiyaActivities_${familyData.id}`, JSON.stringify(newActivitiesObj));
        return newActivitiesObj;
      });
    }
  };

  const handleSaveVitals = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const temp = parseFloat(formData.get("temp"));
    const bp = formData.get("bp");
    const weight = formData.get("weight");

    const newVitalsObj = { ...memberVitals, [activeVitalsModal]: { bp, weight, temp } };
    setMemberVitals(newVitalsObj);
    
    localStorage.setItem(`lafiyaVitals_${familyData.id}`, JSON.stringify(newVitalsObj));

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    setMemberActivities(prev => {
      const newActivitiesObj = {
        ...prev,
        [activeVitalsModal]: [
          { id: Date.now(), time: `Today, ${timeStr}`, desc: `Logged Vitals - Temp: ${temp}°C, BP: ${bp}`, color: temp >= 38.0 ? '#ef4444' : '#10b981' },
          ...(prev[activeVitalsModal] || [])
        ]
      };
      localStorage.setItem(`lafiyaActivities_${familyData.id}`, JSON.stringify(newActivitiesObj));
      return newActivitiesObj;
    });

    setMemberTrends(prev => {
      const currentTrend = prev[activeVitalsModal] || [
        { day: 'Day 1', temp: 36.5 }, { day: 'Day 2', temp: 36.8 }, 
        { day: 'Day 3', temp: 37.0 }, { day: 'Day 4', temp: 37.1 }, { day: 'Day 5', temp: 36.9 }
      ];
      const updatedTrend = [...currentTrend.slice(-4), { day: 'Now', temp: temp }];
      const newTrendsObj = { ...prev, [activeVitalsModal]: updatedTrend };
      
      localStorage.setItem(`lafiyaTrends_${familyData.id}`, JSON.stringify(newTrendsObj));
      return newTrendsObj;
    });

    setActiveVitalsModal(null);
  };

  // 🔌 NEW: Function to save a new family member to the database
  const handleAddNewMember = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const newMember = {
      name: formData.get("name"),
      relationship: formData.get("relationship"),
      dob: formData.get("dob")
    };

    try {
      const token = localStorage.getItem('token');
      const updatedMembersArray = [...familyData.members, newMember];

      // Save permanently to MongoDB
      await axios.put('https://lafiya-backend.onrender.com/api/auth/update', 
        { familyMembers: updatedMembersArray }, 
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Instantly update the screen
      setFamilyData(prev => ({ ...prev, members: updatedMembersArray }));
      setShowAddMemberModal(false);
      
    } catch (error) {
      console.error("Failed to add member to database:", error);
      alert("Error adding member. Ensure backend is running.");
    }
  };

  const triggerAIAnalysis = async () => {
    setAiStatus("encrypting");
    
    try {
      const token = localStorage.getItem('token');
      
      const savedMeds = localStorage.getItem(`lafiyaMeds_${familyData.id}`);
      const medications = savedMeds ? JSON.parse(savedMeds) : [];

      setAiStatus("analyzing"); 
      
      const response = await axios.post('https://lafiya-backend.onrender.com/api/ai/generate', {
        familyData,
        memberVitals,
        memberRisks,
        medications
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setAiStatus("connecting");
      
      const aiReport = response.data;

      setAiStatus("done");
      setTimeout(() => {
        setAiStatus("idle");
        navigate('/analytics', { state: { memberVitals, memberRisks, familyData, aiReport } });
      }, 1500);

    } catch (error) {
      console.error("AI Engine Offline:", error);
      alert("AI Engine is currently unavailable. Proceeding to standard dashboard.");
      setAiStatus("idle");
      navigate('/analytics', { state: { memberVitals, memberRisks, familyData } });
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token'); 
    navigate('/'); 
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#f8fafc', color: '#0f172a', fontFamily: 'sans-serif' }}>
        <h2>Connecting to Lafiya Engine... 🔐</h2>
      </div>
    );
  }

  const members = familyData?.members || [];
  const membersWithIndex = members.map((member, index) => ({ ...member, originalIndex: index }));
  
  const filteredMembers = membersWithIndex.filter(m => 
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    m.relationship.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const activeAlerts = members.map((member, index) => {
    const vitals = memberVitals[index];
    const risks = memberRisks[index] || [];
    const healthScore = Math.max(20, 100 - (risks.length * 20));
    
    let alertMessage = null;
    if (vitals && vitals.temp >= 38.0) {
      alertMessage = `${member.name} has a high temperature (${vitals.temp}°C). Please monitor closely.`;
    } else if (healthScore <= 40) {
      alertMessage = `Multiple risk factors observed for ${member.name}. Consider clinical consultation.`;
    }
    return alertMessage ? { index, name: member.name, message: alertMessage } : null;
  }).filter(alert => alert !== null);

  return (
    <div className="dashboard-wrapper">
      <div className="disclaimer-banner">
        ⚠️ <strong>Caution:</strong> This system is for preventive observation only. Always consult a doctor for clinical diagnosis.
      </div>

      <nav className="pro-nav">
        <div className="nav-left">
          <div className="dash-logo">Lafiya<span>Hub</span></div>
        </div>
        <div className="nav-right" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          {familyData?.id && (
            <div className="family-badge">
              <span>{familyData.familyName} Family</span>
              <small>ID: {familyData.id}</small>
            </div>
          )}
          <button 
            onClick={handleLogout} 
            style={{ padding: '8px 16px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            Logout
          </button>
        </div>
      </nav>

      {/* 🔌 NEW: The Add Member Modal Pop-Up */}
      <AnimatePresence>
        {showAddMemberModal && (
          <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="vitals-modal">
              <h3>Register New Member</h3>
              <form onSubmit={handleAddNewMember}>
                <div className="input-group">
                  <label>Full Name</label>
                  <input type="text" name="name" placeholder="e.g. Aisha" required />
                </div>
                <div className="input-group">
                  <label>Relationship to Family Head</label>
                  <input type="text" name="relationship" placeholder="e.g. Daughter, Uncle, Wife" required />
                </div>
                <div className="input-group">
                  <label>Date of Birth</label>
                  <input type="date" name="dob" required />
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn-cancel" onClick={() => setShowAddMemberModal(false)}>Cancel</button>
                  <button type="submit" className="btn-save">Save Member</button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {aiStatus !== "idle" && (
          <motion.div className="ai-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="ai-loader-box">
              <div className="spinner"></div>
              <motion.h3 key={aiStatus} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                {aiStatus === "encrypting" && "Packaging Family Ecosystem..."}
                {aiStatus === "analyzing" && "AI Analyzing Cross-Patterns..."}
                {aiStatus === "connecting" && "Compiling Triage Report..."}
                {aiStatus === "done" && "Report Ready!"}
              </motion.h3>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {activeVitalsModal !== null && (
          <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="vitals-modal">
              <h3>Log Vitals Data</h3>
              <form onSubmit={handleSaveVitals}>
                <div className="input-group">
                  <label>Blood Pressure</label>
                  <input type="text" name="bp" placeholder="e.g. 120/80 mmHg" required defaultValue={memberVitals[activeVitalsModal]?.bp || ''}/>
                </div>
                <div className="input-group">
                  <label>Body Weight (kg)</label>
                  <input type="number" name="weight" placeholder="e.g. 65" required defaultValue={memberVitals[activeVitalsModal]?.weight || ''}/>
                </div>
                <div className="input-group">
                  <label>Temperature (°C)</label>
                  <input type="number" step="0.1" name="temp" placeholder="e.g. 37.2" required defaultValue={memberVitals[activeVitalsModal]?.temp || ''}/>
                </div>
                <div className="modal-actions">
                  <button type="button" className="btn-cancel" onClick={() => setActiveVitalsModal(null)}>Cancel</button>
                  <button type="submit" className="btn-save">Save Protocol</button>
                </div>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="dash-content">
        
        {/* 🔌 NEW: The Add Family Member button right next to the title */}
        <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h2>Family Monitoring Command Center</h2>
            <p>Track symptoms and log vitals to generate early-warning insights.</p>
          </div>
          <button 
            onClick={() => setShowAddMemberModal(true)}
            style={{ padding: '10px 20px', background: 'var(--primary-green)', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            + Add Family Member
          </button>
        </div>

        {activeAlerts.length > 0 && (
          <div className="alerts-section">
            {activeAlerts.map((alert, i) => (
              <motion.div key={i} className="alert-card" initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
                <span className="alert-icon">⚠️</span>
                <div className="alert-text">
                  <strong>Action Recommended</strong> {alert.message}
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {members.length > 0 && (
          <div className="search-bar-container">
            <input 
              type="text" 
              placeholder="Search by name or relationship (e.g. Son)..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
            />
          </div>
        )}

        {filteredMembers.length === 0 ? (
          <div className="empty-state">
            <p>{members.length === 0 ? "No family members found. Please register in the Auth page first." : "No members match your search."}</p>
          </div>
        ) : (
          <div className="members-list-container">
            {filteredMembers.map((member) => {
              const originalIndex = member.originalIndex;
              const age = getAge(member.dob);
              const availableSymptoms = SYMPTOM_DATABASE.filter(d => age === "Unknown" ? true : (age >= d.minAge && age <= d.maxAge));
              
              const riskCount = memberRisks[originalIndex]?.length || 0;
              const healthScore = Math.max(20, 100 - (riskCount * 20));
              const scoreColor = healthScore > 75 ? "#10b981" : healthScore > 40 ? "#f59e0b" : "#ef4444";

              const chartData = memberTrends[originalIndex] || [
                { day: 'Day 1', temp: 36.5 }, { day: 'Day 2', temp: 36.8 }, 
                { day: 'Day 3', temp: 37.0 }, { day: 'Day 4', temp: 37.1 }, { day: 'Day 5', temp: 36.9 }
              ];

              const timelineData = memberActivities[originalIndex] || [
                { id: 'base1', time: 'Initial Setup', desc: 'Account verified. No recent logs.', color: '#cbd5e1' }
              ];

              return (
                <motion.div key={originalIndex} className="member-management-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <div className="member-core-data">
                    <div className="member-id-section">
                      <div className="mini-avatar" style={{ borderColor: scoreColor }}>{member.name.charAt(0)}</div>
                      <div>
                        <h3>{member.name}</h3>
                        <p>{member.relationship} • {typeof age === 'number' ? `${age} Years Old` : age}</p>
                      </div>
                    </div>
                    
                    <div className="data-meta-group">
                      <div className="health-score-box">
                        <span style={{color: scoreColor}}>{healthScore}%</span>
                        <small>Stability Score</small>
                      </div>
                      <button className="log-vitals-btn" onClick={() => setActiveVitalsModal(originalIndex)}>
                        {memberVitals[originalIndex] ? "Edit Vitals" : "+ Log Vitals"}
                      </button>
                    </div>
                  </div>

                  <div className="insights-grid">
                    <div className="trend-chart-container">
                      <label>5-Day Temperature Trend</label>
                      <div className="chart-wrapper">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={chartData}>
                            <YAxis domain={['dataMin - 0.5', 'dataMax + 0.5']} hide />
                            <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 10px rgba(0,0,0,0.1)' }} formatter={(value) => [`${value}°C`, 'Temp']} />
                            <Line type="monotone" dataKey="temp" stroke={scoreColor} strokeWidth={3} dot={{ r: 4, fill: scoreColor }} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="activity-timeline-container">
                      <label>Recent Activity</label>
                      <ul className="timeline-list">
                        {timelineData.slice(0, 2).map((activity) => (
                          <li key={activity.id}>
                            <span className="timeline-dot" style={{ background: activity.color }}></span>
                            <div className="timeline-content">
                              <strong>{activity.time}</strong>
                              <p>{activity.desc}</p>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {memberVitals[originalIndex] && (
                    <div className="vitals-summary-bar">
                      <span><strong>BP:</strong> {memberVitals[originalIndex].bp}</span>
                      <span><strong>Weight:</strong> {memberVitals[originalIndex].weight}kg</span>
                      <span><strong>Temp:</strong> {memberVitals[originalIndex].temp}°C</span>
                    </div>
                  )}

                  <div className="risk-input-section">
                    <label>Log Current Observations (Multi-Select)</label>
                    <div className="risk-tags-input">
                      {availableSymptoms.map(symptom => (
                        <button
                          key={symptom.id}
                          onClick={() => handleRiskToggle(originalIndex, symptom.name)}
                          className={`risk-tag ${memberRisks[originalIndex]?.includes(symptom.name) ? 'active' : ''}`}
                        >
                          {symptom.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        <div className="ai-trigger-footer">
          <button className="run-ai-btn" disabled={members.length === 0} onClick={triggerAIAnalysis}>
            Compile AI Pre-Consultation Report
          </button>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;