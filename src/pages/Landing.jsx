import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import './Landing.css';

function Landing() {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const slogans = [
    { icon: "🛡️", text: "Prevention is the first step to a long and happy life." },
    { icon: "👨‍👩‍👧", text: "Healthy families build a stronger community." },
    { icon: "📊", text: "Your health data: the roadmap to your future." },
    { icon: "🤝", text: "Care today, for a better and brighter tomorrow." }
  ];

  return (
    <div className="landing-wrapper">
      {/* 0. STICKY NAVBAR */}
      <nav className={`navbar ${isScrolled ? 'scrolled' : ''}`}>
        <div className="nav-logo">Lafiya<span>Hub</span></div>
        <div className="nav-actions">
          <Link to="/auth" className="nav-link-text">Login</Link>
          <Link to="/auth?mode=register" className="nav-btn-register">Register</Link>
        </div>
      </nav>

      {/* 1. HERO SECTION */}
      <header className="hero-section">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }} 
          animate={{ opacity: 1, scale: 1 }} 
          transition={{ duration: 1, ease: "easeOut" }}
          className="hero-content"
        >
          <div className="badge">Trusted by Families in Kano</div>
          <h1>Lafiya <span className="highlight">Health Hub</span></h1>
          <p className="hero-subtitle">Empowering Families through Prevention and Care.</p>
          <div className="hero-btns">
            <Link to="/auth?mode=register" className="btn-primary">Start Your Journey</Link>
          </div>
        </motion.div>
      </header>

      {/* 2. TRUST BAR */}
      <div className="trust-bar">
        <motion.span whileHover={{ scale: 1.05 }}>🔒 256-bit Encryption</motion.span>
        <span className="divider">|</span>
        <motion.span whileHover={{ scale: 1.05 }}>⚡ Real-time Tracking</motion.span>
        <span className="divider">|</span>
        <motion.span whileHover={{ scale: 1.05 }}>👨‍⚕️ Doctor-Approved</motion.span>
      </div>

      {/* 3. SLOGAN SECTION */}
      <section className="slogan-section">
        <div className="section-header">
          <h2>Our Core Pillars</h2>
          <p>Built on the foundation of wellness and family unity.</p>
        </div>
        <div className="slogan-grid">
          {slogans.map((item, index) => (
            <motion.div 
              key={index}
              className="slogan-card"
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.2, duration: 0.6 }}
            >
              <div className="icon-box">{item.icon}</div>
              <p>"{item.text}"</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 4. ENHANCED DISCLAIMER */}
      <section className="disclaimer-area">
        <motion.div 
          className="disclaimer-card"
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <div className="disclaimer-header">
            <h3>🩺 Important Clarifications</h3>
            <div className="status-badge">Official Disclaimer</div>
          </div>
          
          <div className="clarification-grid">
            <div className="clarification-item">
              <span className="check">✅</span>
              <div>
                <strong>What we do</strong>
                <p>We help you track vitals and manage records to assist your medical provider.</p>
              </div>
            </div>
            <div className="clarification-item">
              <span className="cross">⚠️</span>
              <div>
                <strong>Not for Emergencies</strong>
                <p>If you have an urgent medical crisis, contact your local hospital immediately.</p>
              </div>
            </div>
          </div>
          <p className="final-note">*Lafiya is a digital tool, not a clinical replacement for professional diagnosis.</p>
        </motion.div>
      </section>

      {/* 5. PROFESSIONAL FOOTER */}
      <footer className="landing-footer">
        <div className="footer-content">
          <div className="footer-brand">
            <h2>Lafiya <span className="highlight">Health Hub</span></h2>
            <p>Empowering the next generation of healthy families.</p>
          </div>
          <div className="footer-contact">
            <h4>Get in Touch</h4>
            <a href="tel:07016074246" className="contact-link">📞 07016074246</a>
            <a href="mailto:yayassman@gmail.com" className="contact-link">✉️ yayassman@gmail.com</a>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2026 Lafiya Health Hub. All rights reserved.</p>
          <div className="footer-links">
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Landing;