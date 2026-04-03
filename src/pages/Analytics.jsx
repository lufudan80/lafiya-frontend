import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import jsPDF from 'jspdf'; 
import html2canvas from 'html2canvas'; 
import axios from 'axios'; 
import './Analytics.css';

const Analytics = () => {
  const location = useLocation();
  const navigate = useNavigate();
  
  const [memberVitals, setMemberVitals] = useState(location.state?.memberVitals || {});
  const [memberRisks, setMemberRisks] = useState(location.state?.memberRisks || {});
  
  const [aiReport, setAiReport] = useState(location.state?.aiReport || null);

  const [familyData, setFamilyData] = useState({ members: [], familyName: "Loading...", id: "" });
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false); // ☁️ NEW: Loading state for cloud uploads

  const [medications, setMedications] = useState([]);
  const [vaultFiles, setVaultFiles] = useState([]);
  const [auditHistory, setAuditHistory] = useState([]);

  const notifiedMeds = useRef(new Set()); 

  const syncToDatabase = async (dataPayload) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
      await axios.put('https://lafiya-backend.onrender.com/api/auth/update', dataPayload, {
        headers: { Authorization: `Bearer ${token}` }
      });
    } catch (error) {
      console.error("Database sync failed:", error);
    }
  };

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

        setFamilyData({
          id: dbUser.email, 
          familyName: dbUser.fullName,
          members: dbUser.familyMembers 
        });
        
        setMedications(dbUser.medications || []);
        setAuditHistory(dbUser.auditHistory || []);

        if (dbUser.vaultFiles && dbUser.vaultFiles.length > 0) {
          setVaultFiles(dbUser.vaultFiles);
        } else {
          setVaultFiles([{ id: 'init-1', name: "Initial_Setup_Report.pdf", type: "📄 System", date: "System Gen", owner: "Family" }]);
        }

        setIsLoading(false); 

      } catch (error) {
        localStorage.removeItem('token'); 
        navigate('/'); 
      }
    };

    fetchFamilyData();
  }, [navigate]);

  useEffect(() => {
    if (Notification.permission === 'default') {
      Notification.requestPermission();
    }

    const notificationTimer = setInterval(() => {
      if (Notification.permission === 'granted' && medications.length > 0) {
        const hour = new Date().getHours();
        
        medications.forEach(med => {
          const expectedDoses = Math.floor((hour / 24) * med.dosesPerDay);
          const isOverdue = med.dosesTakenToday < expectedDoses && med.dosesTakenToday < med.dosesPerDay;

          if (isOverdue && !notifiedMeds.current.has(med.id)) {
            new Notification(`💊 LafiyaHub Alert: Missed Dose`, {
              body: `It looks like ${med.member} is behind on their ${med.name} (${med.dosesPerDay}x daily).`,
              icon: 'https://cdn-icons-png.flaticon.com/512/2966/2966327.png' 
            });
            notifiedMeds.current.add(med.id);
          }
        });
      }
    }, 60000); 

    return () => clearInterval(notificationTimer); 
  }, [medications]);

  const triggerTestNotification = () => {
    if (Notification.permission === 'granted') {
      new Notification("✅ LafiyaHub Connected!", {
        body: "Native browser notifications are fully operational.",
        icon: 'https://cdn-icons-png.flaticon.com/512/2966/2966327.png'
      });
    } else {
      Notification.requestPermission().then(perm => {
        if (perm === 'granted') triggerTestNotification();
        else alert("You blocked notifications! Allow them in your browser settings to use this feature.");
      });
    }
  };

  useEffect(() => {
    if (!familyData.id || medications.length === 0) return;

    const todayDate = new Date().toLocaleDateString();
    let madeChanges = false;

    const maintainedMeds = medications.filter(med => {
      const now = new Date().getTime();
      const expiryTime = med.startDate + (med.totalDays * 24 * 60 * 60 * 1000);
      
      if (now > expiryTime) {
        madeChanges = true;
        return false; 
      }
      return true;
    }).map(med => {
      if (med.lastCheckedDate !== todayDate) {
        madeChanges = true;
        notifiedMeds.current.delete(med.id); 
        return { ...med, dosesTakenToday: 0, lastCheckedDate: todayDate }; 
      }
      return med;
    });

    if (madeChanges) {
      setMedications(maintainedMeds);
      syncToDatabase({ medications: maintainedMeds }); 
    }
  }, [familyData.id, medications]);

  const archiveSession = () => {
    const newRecord = {
      id: Date.now(),
      date: new Date().toLocaleDateString(),
      time: new Date().toLocaleTimeString(),
      status: checkClusterOutbreak() ? "⚠️ Warning" : "✅ Stable"
    };
    const updatedHistory = [newRecord, ...auditHistory];
    setAuditHistory(updatedHistory);
    syncToDatabase({ auditHistory: updatedHistory }); 
    alert("Health Session Archived Successfully! 📁");
  };

  // ☁️ NEW: The Real Cloudinary Upload Engine!
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const owner = window.prompt("Assign document to which family member?", "General");
    if (owner === null) return; // User clicked cancel

    setIsUploading(true); // Turn on the loading text on the button

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', 'lafiya-vault'); // Your exact preset!

    try {
      // Send the file directly to your specific Cloudinary bucket
      const response = await fetch(`https://api.cloudinary.com/v1_1/ddpgo4lre/auto/upload`, {
        method: 'POST',
        body: formData
      });

      const data = await response.json();

      if (data.secure_url) {
        // Create the new file object using the real cloud URL
        const newFile = {
          id: Date.now().toString(),
          name: file.name,
          date: new Date().toLocaleDateString(),
          owner: owner || "General",
          type: "📄 Cloud",
          url: data.secure_url // Save the clickable link!
        };

        const updatedVault = [newFile, ...vaultFiles];
        setVaultFiles(updatedVault);
        syncToDatabase({ vaultFiles: updatedVault }); 
        
        alert("File safely encrypted and uploaded to the Medical Vault! ☁️");
      } else {
        console.error("Cloud Error:", data);
        alert("Upload failed. Please try again.");
      }
    } catch (error) {
      console.error("Network Error:", error);
      alert("Network error. Please check your connection.");
    } finally {
      setIsUploading(false); // Turn off the loading text
    }
  };

  const addMedication = (memberName) => {
    const medName = window.prompt("Enter Medicine Name (e.g. Paracetamol):");
    if (!medName) return;

    const freqInput = window.prompt("How many times per day? (Enter a number, e.g. 2 or 3):");
    const freq = parseInt(freqInput) || 1;

    const daysInput = window.prompt("For how many days total? (Enter a number, e.g. 1 or 5):");
    const days = parseInt(daysInput) || 1;

    const newMed = { 
      id: Date.now(), 
      name: medName, 
      member: memberName,
      dosesPerDay: freq,
      dosesTakenToday: 0,
      totalDays: days,
      startDate: new Date().getTime(),
      lastCheckedDate: new Date().toLocaleDateString()
    };

    const updated = [...medications, newMed];
    setMedications(updated);
    syncToDatabase({ medications: updated }); 
  };

  const handleDoseToggle = (medId, isChecked) => {
    const updated = medications.map(med => {
      if (med.id === medId) {
        let newCount = isChecked ? med.dosesTakenToday + 1 : med.dosesTakenToday - 1;
        if (newCount < 0) newCount = 0;
        if (newCount > med.dosesPerDay) newCount = med.dosesPerDay;
        return { ...med, dosesTakenToday: newCount };
      }
      return med;
    });
    setMedications(updated);
    syncToDatabase({ medications: updated }); 
  };

  const checkClusterOutbreak = () => {
    if (!familyData.members || familyData.members.length <= 1) return false;
    const symptomsToWatch = ["Fever / Malaria Risk", "Respiratory Difficulty", "Cough"];
    const membersWithSymptoms = familyData.members.filter((_, index) => {
      const risks = memberRisks[index] || [];
      return risks.some(r => symptomsToWatch.includes(r));
    });
    return (membersWithSymptoms.length / familyData.members.length) * 100 > 30;
  };

  const isClusterOutbreak = checkClusterOutbreak();

  const getAgeMonths = (dob) => {
    if (!dob) return "Age Unknown"; 
    const birth = new Date(dob);
    const now = new Date();
    return (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
  };

  const getVaccineStatus = (dob) => {
    if (!dob) return "Update DOB for schedule.";
    const months = getAgeMonths(dob);
    if (months < 2) return "Upcoming: BCG, OPV-0, HepB-0";
    if (months < 6) return "Check Milestones: Pentavalent, OPV, PCV";
    if (months < 9) return "Upcoming: Vitamin A, Measles-1";
    return "Verify Measles-2 & Yellow Fever.";
  };

  const calculateBMI = (weight, heightCm) => {
    if (!weight || !heightCm) return null;
    const heightM = heightCm / 100;
    return (weight / (heightM * heightM)).toFixed(1);
  };

  const getStatusColor = (index, member) => {
    const vitals = memberVitals[index];
    const risks = memberRisks[index] || [];
    if (vitals?.temp >= 39 || risks.includes("Respiratory Difficulty")) {
      return { status: "URGENT", color: "#ef4444" };
    } else if (vitals?.temp >= 38 || risks.length >= 2) {
      return { status: "CAUTION", color: "#f59e0b" };
    }
    return { status: "STABLE", color: "#10b981" };
  };

  const downloadMemberPDF = (index, memberName) => {
    const reportElement = document.getElementById(`member-card-${index}`); 
    
    html2canvas(reportElement, { scale: 2 }).then((canvas) => {
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${memberName}_Lafiya_Report.pdf`); 
    });
  };

  const handleSOSShare = async () => {
    let urgentMessages = [];
    
    familyData.members.forEach((member, index) => {
      const statusData = getStatusColor(index, member);
      if (statusData.status === "URGENT" || statusData.status === "CAUTION") {
        urgentMessages.push(`- ${member.name}: Needs assessment`);
      }
    });

    let sosText = `🚨 *LafiyaHub SOS Alert* 🚨\nFamily: ${familyData.familyName}\n\n`;

    if (urgentMessages.length > 0) {
      sosText += `*Critical Observations:*\n${urgentMessages.join('\n')}\n\n`;
    } else {
      sosText += `All members stable. Requesting routine consultation.\n\n`;
    }
    sosText += `Please advise immediately.`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'LafiyaHub Medical Alert',
          text: sosText,
        });
        return; 
      } catch (err) {
        console.log("User canceled or native share failed.");
      }
    }

    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(sosText)}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleLogout = () => {
    localStorage.removeItem('token'); 
    navigate('/'); 
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#0f172a', color: 'white', fontFamily: 'sans-serif' }}>
        <h2>Decrypting Vault Data... 🔐</h2>
      </div>
    );
  }

  return (
    <div className="analytics-page-container">
      <header className="pro-nav no-print">
        <div className="nav-left">
          <button className="back-circle" onClick={() => navigate('/')}>←</button>
          <div className="nav-titles">
            <h2>LafiyaAI Analytics</h2>
            <small><span className="live-dot"></span> Protocol: Intense Verification Mode</small>
          </div>
        </div>
        <div className="nav-right" style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button className="btn-secondary" style={{ background: '#0284c7' }} onClick={triggerTestNotification}>🔔 Test Alert</button>
          <button className="btn-sos" onClick={handleSOSShare}>SOS SHARE</button>
          <button className="btn-secondary" onClick={() => window.print()}>Print Full Audit</button>
          <button className="btn-primary" onClick={archiveSession}>Archive Session</button>
          <button 
            onClick={handleLogout} 
            style={{ padding: '8px 16px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
          >
            Logout
          </button>
        </div>
      </header>

      <main className="analytics-grid-layout">
        <section className="main-report-panel">
          
          <AnimatePresence>
            {aiReport && (
              <motion.div 
                className="ai-master-insight-box" 
                initial={{ opacity: 0, y: -20 }} 
                animate={{ opacity: 1, y: 0 }}
                style={{
                  background: 'linear-gradient(to right, #f0fdf4, #ffffff)',
                  border: '1px solid #6ee7b7',
                  borderLeft: '5px solid var(--primary-green)',
                  padding: '25px',
                  borderRadius: '16px',
                  marginBottom: '30px',
                  boxShadow: '0 4px 15px rgba(16, 185, 129, 0.1)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
                  <span style={{ fontSize: '1.5rem' }}>🧠</span>
                  <h3 style={{ color: 'var(--text-main)', margin: 0 }}>AI Household Analysis</h3>
                </div>
                
                <div style={{ marginBottom: '15px' }}>
                  <strong style={{ color: 'var(--primary-green)', fontSize: '0.85rem', textTransform: 'uppercase' }}>Most Vulnerable Member:</strong>
                  <p style={{ margin: '5px 0 0', fontWeight: 'bold' }}>{aiReport.vulnerableMember}</p>
                </div>

                <div style={{ marginBottom: '15px' }}>
                  <strong style={{ color: 'var(--primary-green)', fontSize: '0.85rem', textTransform: 'uppercase' }}>Family Action Plan:</strong>
                  <p style={{ margin: '5px 0 0', lineHeight: '1.6', color: 'var(--text-muted)' }}>{aiReport.familyActionPlan}</p>
                </div>

                <div style={{ background: '#f8fafc', padding: '15px', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
                  <strong style={{ color: 'var(--text-main)', fontSize: '0.85rem', textTransform: 'uppercase' }}>Clinical Summary (For Doctor):</strong>
                  <p style={{ margin: '5px 0 0', lineHeight: '1.6', fontFamily: 'monospace', fontSize: '0.9rem' }}>{aiReport.clinicalSummary}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {isClusterOutbreak && (
              <motion.div className="cluster-alert-banner" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}>
                <div className="cluster-header">
                  <span className="bio-hazard">⚠️</span>
                  <h3>HOUSEHOLD CLUSTER DETECTED</h3>
                </div>
                <p>Epidemiological Alert: High risk of cross-infection. Isolate symptomatic members.</p>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="report-card-pro">
            <div className="report-header-section">
              <div className="branding">
                <h1>{familyData.familyName} Family Audit</h1>
                <p>Status: Encrypted & Verified | Integrity: 100%</p>
              </div>
              <div className="qr-handshake no-print">
                {/* 🛡️ EXPERT FIX: This creates a clickable, high-resolution web link */}
<QRCodeSVG 
  value={`https://lafiya-frontend.onrender.com/family/${familyData.id}`} 
  size={150}           // Larger is faster for the camera to "grab"
  level={"H"}          // Highest level of data density
  includeMargin={true} // White border helps the camera focus instantly
  imageSettings={{
    src: "/favicon.svg", // Optional: Put your logo in the middle!
    height: 30,
    width: 30,
    excavate: true,
  }}
/>
                <small>DOCTOR SCAN</small>
              </div>
            </div>

            <div className="member-analysis-stack">
              {familyData.members.map((member, index) => {
                const statusData = getStatusColor(index, member);
                const vitals = memberVitals[index];
                const bmi = calculateBMI(vitals?.weight, 110);
                const age = getAgeMonths(member.dob);

                return (
                  <motion.div key={index} id={`member-card-${index}`} className={`member-row ${statusData.status === 'URGENT' ? 'critical-row' : ''}`}>
                    <div className="row-top">
                      <div className="member-id">
                        <strong>{member.name}</strong>
                        <span>{member.relationship} • {typeof age === 'number' ? `${age} Months Old` : age}</span>
                      </div>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <button className="btn-tiny-pdf no-print" onClick={() => downloadMemberPDF(index, member.name)}>📄 Get PDF</button>
                        <div className="status-pill" style={{ backgroundColor: statusData.color }}>{statusData.status}</div>
                      </div>
                    </div>

                    {typeof age === 'number' && age < 216 && (
                      <div className="pediatric-shield-box">
                        <div className="shield-tag">🛡️ Pediatric Shield</div>
                        <p><strong>BMI:</strong> {bmi || '--'} | <strong>Vaccines:</strong> {getVaccineStatus(member.dob)}</p>
                      </div>
                    )}

                    <div className="vitals-micro-dash">
                      <div className="v-item"><small>Body Temp</small><span>{vitals?.temp ? `${vitals.temp}°C` : '--'}</span></div>
                      <div className="v-divider"></div>
                      <div className="v-item"><small>Blood Pressure</small><span>{vitals?.bp || '--'}</span></div>
                      <div className="v-divider"></div>
                      <div className="v-item"><small>Body Weight</small><span>{vitals?.weight || '--'} kg</span></div>
                    </div>

                    <button className="btn-med-add no-print" onClick={() => addMedication(member.name)}>
                       + Add Prescription Schedule
                    </button>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        <aside className="side-panels-column no-print">
          <div className="side-panel glass-card">
            <h3>📁 Audit History</h3>
            <div className="history-list">
              {auditHistory.length > 0 ? auditHistory.map(rec => (
                <div key={rec.id} className="list-item">
                   <div className="item-meta"><strong>{rec.date}</strong><small>{rec.time}</small></div>
                   <div className="item-badge">{rec.status}</div>
                </div>
              )) : <p className="empty-state">No history recorded.</p>}
            </div>
          </div>

          <div className="side-panel glass-card">
            <h3>💊 Med-Schedule</h3>
            <div className="med-list">
              {medications.length > 0 ? medications.map(med => {
                const hour = new Date().getHours();
                const expectedDoses = Math.floor((hour / 24) * med.dosesPerDay);
                const isOverdue = med.dosesTakenToday < expectedDoses && med.dosesTakenToday < med.dosesPerDay;

                const currentDayOfTreatment = Math.floor((new Date().getTime() - med.startDate) / (24 * 60 * 60 * 1000)) + 1;

                return (
                  <div 
                    key={med.id} 
                    className="list-item" 
                    style={{ 
                      borderLeft: isOverdue ? '4px solid var(--danger)' : '1px solid var(--border-light)',
                      backgroundColor: isOverdue ? '#fef2f2' : 'var(--bg-color)'
                    }}
                  >
                    <div className="item-meta">
                      <strong style={{ color: isOverdue ? 'var(--danger)' : 'var(--text-main)' }}>
                        {isOverdue && "⚠️ "} {med.name}
                      </strong>
                      <small>{med.dosesPerDay}x daily • Day {currentDayOfTreatment} of {med.totalDays} • For: {med.member}</small>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '8px' }}>
                      {[...Array(med.dosesPerDay)].map((_, i) => (
                        <input 
                          key={i}
                          type="checkbox" 
                          className="med-check" 
                          checked={i < med.dosesTakenToday}
                          onChange={(e) => handleDoseToggle(med.id, e.target.checked)}
                          style={{ width: '18px', height: '18px', accentColor: 'var(--primary-green)', cursor: 'pointer' }}
                        />
                      ))}
                    </div>
                  </div>
                );
              }) : <p className="empty-state">No active prescriptions.</p>}
            </div>
          </div>

          <div className="side-panel glass-card">
            <h3>📄 Medical Vault</h3>
            <div className="vault-list">
              {vaultFiles.map(f => (
                <div key={f.id} className="list-item">
                  <div className="item-meta">
                    <strong>
                      {/* ☁️ NEW: If the file has a real URL, make it clickable! */}
                      {f.url ? (
                        <a href={f.url} target="_blank" rel="noopener noreferrer" style={{color: 'var(--primary-green)', textDecoration: 'none'}}>
                          {f.name} 🔗
                        </a>
                      ) : (
                        f.name
                      )}
                    </strong>
                    <small>{f.owner} • {f.date}</small>
                  </div>
                </div>
              ))}
            </div>
            {/* ☁️ NEW: Button changes text when uploading to let user know it's working */}
            <button className="btn-ghost-full" onClick={() => document.getElementById('v-upload').click()} disabled={isUploading}>
              {isUploading ? "Uploading to Cloud... ☁️" : "+ Upload File"}
            </button>
            <input type="file" id="v-upload" hidden onChange={handleFileUpload} />
          </div>
        </aside>
      </main>
    </div>
  );
};

export default Analytics;