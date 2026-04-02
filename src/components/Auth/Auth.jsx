import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios'; // <-- THE BRIDGE IS IMPORTED HERE
import './Auth.css';

// ADDED globalFamilyData here so we can check login credentials
function Auth({ globalFamilyData, setGlobalFamilyData }) {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [step, setStep] = useState(1);
  const [isSuccess, setIsSuccess] = useState(false);
  const [generatedId, setGeneratedId] = useState('');
  const [error, setError] = useState('');
  const [isTwinConfirmed, setIsTwinConfirmed] = useState(false);

  const [loginData, setLoginData] = useState({
    id: '',
    password: ''
  });

  const [formData, setFormData] = useState({
    familyName: '',
    familySize: 0,
    password: '',
    members: []
  });

  const validatePassword = (pass) => {
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{6,}$/;
    return passwordRegex.test(pass);
  };

  const calculateAge = (dob) => {
    if (!dob) return null;
    const today = new Date();
    const birthDate = new Date(dob);
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
    return age;
  };

  const getFilteredRelationships = (gender, currentIndex) => {
    const takenRoles = formData.members
      .filter((_, idx) => idx !== currentIndex)
      .map(m => m.relationship);

    const maleRoles = ['Father', 'Son', 'Grandfather', 'Brother'].filter(role => 
      (role !== 'Father' && role !== 'Grandfather') || !takenRoles.includes(role)
    );

    const femaleRoles = ['Mother', 'Daughter', 'Grandmother', 'Sister'].filter(role => 
      (role !== 'Mother' && role !== 'Grandmother') || !takenRoles.includes(role)
    );

    return gender === 'Male' ? maleRoles : gender === 'Female' ? femaleRoles : [];
  };

  const validateFamilyLogic = () => {
    const members = formData.members;
    const father = members.find(m => m.relationship === 'Father');
    const mother = members.find(m => m.relationship === 'Mother');
    const children = members.filter(m => ['Son', 'Daughter'].includes(m.relationship));

    for (let m of members) {
      const age = calculateAge(m.dob);
      if (!m.name || !m.dob || !m.relationship) return "All fields required for each member.";
      if (['Father', 'Mother', 'Grandfather', 'Grandmother'].includes(m.relationship) && age < 18) {
        return `${m.relationship} (${m.name}) must be 18+ years old.`;
      }
    }

    for (let child of children) {
      const childAge = calculateAge(child.dob);
      if (father && (calculateAge(father.dob) - childAge < 18)) return "Father must be at least 18 years older than children.";
      if (mother && (calculateAge(mother.dob) - childAge < 16)) return "Mother must be at least 16 years older than children.";
    }

    const childAges = children.map(c => calculateAge(c.dob)).filter(age => age !== null);
    const hasSameAgeChildren = childAges.some((age, idx) => childAges.indexOf(age) !== idx);
    
    if (hasSameAgeChildren && !isTwinConfirmed) {
      return "Multiple children with same age detected. Confirm if this is a twin/multiple birth.";
    }

    return null;
  };

  const handleSizeChange = (e) => {
    const size = parseInt(e.target.value) || 0;
    const newMembers = Array.from({ length: size }, (_, i) => ({
      name: i === 0 ? formData.familyName : '', 
      gender: '',
      relationship: '',
      dob: ''
    }));
    setFormData({ ...formData, familySize: size, members: newMembers });
  };

  const updateMember = (index, field, value) => {
    const updatedMembers = [...formData.members];
    updatedMembers[index][field] = value;
    if (field === 'gender') updatedMembers[index].relationship = ''; 
    if (field === 'dob') setIsTwinConfirmed(false); 
    setFormData({ ...formData, members: updatedMembers });
    setError('');
  };

  // --- 🔌 WIRED: REAL MONGODB LOGIN LOGIC ---
  const handleStepOneSubmit = async (e) => {
    e.preventDefault();
    if (isLogin) {
      try {
        // THE BRIDGE: Send credentials to backend
        const response = await axios.post('https://lafiya-backend.onrender.com/api/auth/login', {
          email: loginData.id, // Backend expects 'email', we send the Lafiya ID
          password: loginData.password
        });
        
        // THE VAULT: Save the token
        localStorage.setItem('token', response.data.token);
        
        setError('');
        navigate('/family-hub'); // Success! Go to dashboard

      } catch (err) {
        // Show real error from backend if password/ID is wrong
        setError(err.response?.data?.message || "Invalid Lafiya ID or Password. Please try again.");
      }
    } else {
      // Registration Logic Check
      if (!validatePassword(formData.password)) {
        setError("Password must be 6+ chars with a letter, number, and special character.");
        return;
      }
      setError(''); 
      setStep(2);
    }
  };

  const handleGoToReview = (e) => {
    e.preventDefault();
    const validationError = validateFamilyLogic();
    if (validationError) {
      setError(validationError);
      return;
    }
    setStep(3);
  };

  // --- 🔌 WIRED: REAL MONGODB REGISTRATION LOGIC ---
  const handleFinalSubmit = async () => {
    const newId = `LHH-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    
    try {
      // THE BRIDGE: Send all the family data to your MongoDB database!
      const response = await axios.post('https://lafiya-backend.onrender.com/api/auth/register', {
        fullName: formData.familyName,
        email: newId, // We use the generated ID as their unique login 'email' for now
        password: formData.password,
        familyMembers: formData.members
      });

      // THE VAULT: Save the token automatically so they don't have to log in again
      localStorage.setItem('token', response.data.token);
      
      setGeneratedId(newId);
      
      // Keep your React global state updated just in case you use it elsewhere
      if (setGlobalFamilyData) {
        setGlobalFamilyData({ ...formData, id: newId });
      }
      
      // Show the beautiful success screen you built!
      setIsSuccess(true);

    } catch (err) {
      // If the backend fails to save, show the exact reason
      setError(err.response?.data?.message || "Failed to create account. Check connection.");
    }
  };

  // -----------------------------------------------------------------
  // EVERYTHING BELOW HERE IS 100% YOUR ORIGINAL UI CODE. NOTHING CHANGED.
  // -----------------------------------------------------------------

  if (isSuccess) {
    return (
      <div className="auth-wrapper">
        <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="auth-card success-card">
          <div className="success-icon-large">🎉</div>
          <h2>Family Verified!</h2>
          <p>Your digital medical folder is ready.</p>
          <div className="generated-id-box">
            <span className="id-label">LAFIYA ID</span>
            <h3 className="id-number">{generatedId}</h3>
          </div>
          <button className="auth-submit-btn" style={{marginTop: '30px'}} onClick={() => navigate('/family-hub')}>Enter Dashboard</button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="auth-wrapper">
      <div className="auth-nav">
        <Link to="/" className="back-link">Home</Link>
        <div className="auth-logo">Lafiya<span>Hub</span></div>
      </div>

      <motion.div layout className="auth-container">
        {!isLogin && (
          <div className="step-indicator">
            <div className={`dot ${step >= 1 ? 'active' : ''}`}></div>
            <div className={`line ${step >= 2 ? 'active' : ''}`}></div>
            <div className={`dot ${step >= 2 ? 'active' : ''}`}></div>
            <div className={`line ${step === 3 ? 'active' : ''}`}></div>
            <div className={`dot ${step === 3 ? 'active' : ''}`}></div>
          </div>
        )}

        <div className="auth-card">
          <header className="auth-header-text">
            <h2>{isLogin ? 'Welcome Back' : step === 1 ? 'Start Family Folder' : step === 2 ? 'Member Details' : 'Final Review'}</h2>
            <p>{step === 3 ? 'Confirm all details before generating your ID.' : 'Secure medical identity for your household.'}</p>
          </header>

          {error && <div className="error-banner">{error}</div>}
          
          {step === 1 ? (
            <div className="step-one-container">
              <div className="auth-toggle">
                <button type="button" className={isLogin ? 'active' : ''} onClick={() => {setIsLogin(true); setError('');}}>Login</button>
                <button type="button" className={!isLogin ? 'active' : ''} onClick={() => {setIsLogin(false); setError('');}}>Register</button>
              </div>
              <form onSubmit={handleStepOneSubmit}>
                {isLogin ? (
                  <>
                    <div className="input-group">
                      <label>Lafiya ID</label>
                      <input 
                        type="text" 
                        placeholder="LHH-2026-XXXX" 
                        required 
                        value={loginData.id}
                        onChange={(e) => setLoginData({...loginData, id: e.target.value})}
                      />
                    </div>
                    <div className="input-group">
                      <label>Password</label>
                      <input 
                        type="password" 
                        placeholder="••••••••" 
                        required 
                        value={loginData.password}
                        onChange={(e) => setLoginData({...loginData, password: e.target.value})}
                      />
                    </div>
                    <button type="submit" className="auth-submit-btn">Enter Hub</button>
                  </>
                ) : (
                  <>
                    <div className="input-group">
                      <label>Family Surname</label>
                      <input type="text" placeholder="e.g. Abubakar" required value={formData.familyName} onChange={(e) => setFormData({...formData, familyName: e.target.value})} />
                    </div>
                    <div className="input-row">
                      <div className="input-group"><label>Members (Min 4)</label><input type="number" min="4" required onChange={handleSizeChange} /></div>
                      <div className="input-group">
                        <label>Security Key</label>
                        <input type="password" placeholder="A-z, 0-9, @#$" required value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} />
                      </div>
                    </div>
                    <button type="submit" className="auth-submit-btn">Next: Member Info</button>
                  </>
                )}
              </form>
            </div>
          ) : step === 2 ? (
            <form onSubmit={handleGoToReview}>
              <div className="members-grid-area">
                <AnimatePresence mode="popLayout">
                  {formData.members.map((member, index) => {
                    const isComplete = member.name && member.dob && member.relationship;
                    return (
                      <motion.div key={index} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`smart-member-card ${isComplete ? 'valid-card' : ''}`}>
                        <header className="card-top">
                          <span className="card-label">{index === 0 ? '🏠 Head' : `👤 Member ${index + 1}`}</span>
                          <span className="age-badge">{member.dob ? `${calculateAge(member.dob)}y` : '--'}</span>
                        </header>
                        <input type="text" placeholder="Full Name" required value={member.name} onChange={(e) => updateMember(index, 'name', e.target.value)} />
                        <div className="input-row-mini">
                          <input type="date" required onChange={(e) => updateMember(index, 'dob', e.target.value)} />
                          <select required onChange={(e) => updateMember(index, 'gender', e.target.value)}>
                            <option value="">Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                          </select>
                        </div>
                        <select required value={member.relationship} disabled={!member.gender} onChange={(e) => updateMember(index, 'relationship', e.target.value)}>
                          <option value="">Relationship</option>
                          {getFilteredRelationships(member.gender, index).map(rel => <option key={rel} value={rel}>{rel}</option>)}
                        </select>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>

              {error && error.includes("twin") && (
                <div className="twin-confirmation-box">
                  <input type="checkbox" id="twinCheck" checked={isTwinConfirmed} onChange={(e) => setIsTwinConfirmed(e.target.checked)} />
                  <label htmlFor="twinCheck">Confirm: Multiple birth detected (Twins/Triplets).</label>
                </div>
              )}

              <div className="auth-footer-btns">
                <button type="button" className="btn-secondary" onClick={() => setStep(1)}>Back</button>
                <button type="submit" className="auth-submit-btn">Review Folder</button>
              </div>
            </form>
          ) : (
            <div className="preview-container">
              <div className="preview-summary-card">
                <p>Family: <strong>{formData.familyName}</strong></p>
                <p>Size: <strong>{formData.familySize} Members</strong></p>
              </div>
              <div className="preview-list">
                {formData.members.map((m, i) => (
                  <div key={i} className="preview-row">
                    <span className="p-role">{m.relationship}</span>
                    <span className="p-name">{m.name}</span>
                    <span className="p-age">{calculateAge(m.dob)} yrs</span>
                  </div>
                ))}
              </div>
              <div className="auth-footer-btns">
                <button type="button" className="btn-secondary" onClick={() => setStep(2)}>Edit Details</button>
                <button type="button" className="auth-submit-btn" onClick={handleFinalSubmit}>Confirm & Generate ID</button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

export default Auth;