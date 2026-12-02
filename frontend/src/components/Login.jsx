import React, { useState } from 'react';
import './Login.css';

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('Aadi');
  const [password, setPassword] = useState('admin123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successBanner, setSuccessBanner] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Forgot Password / Reset Modal state
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [resetStep, setResetStep] = useState(1); // 1: Email, 2: OTP & New Password
  const [resetEmail, setResetEmail] = useState('aadipandit181103@gmail.com');
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetError, setResetError] = useState('');
  const [isSendingCode, setIsSendingCode] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Please enter a valid command operator ID or username.');
      return;
    }

    setIsLoggingIn(true);
    setError('');

    const savedMembers = JSON.parse(localStorage.getItem('rescuai_team_members') || '[]');
    const matchedMember = savedMembers.find(
      m => m.username.toLowerCase() === username.trim().toLowerCase() || m.email.toLowerCase() === username.trim().toLowerCase()
    );

    if (matchedMember && matchedMember.password && password && matchedMember.password !== password) {
      setIsLoggingIn(false);
      setError(`❌ Invalid passcode for user "${matchedMember.username}". Please try again.`);
      return;
    }

    // Simulate high-tech system authentication delay
    setTimeout(() => {
      onLogin({
        username: matchedMember ? matchedMember.username : username,
        email: matchedMember ? matchedMember.email : `${username.toLowerCase()}@rescuai.gov`,
        role: matchedMember ? matchedMember.role : 'Disaster Dispatch Commander (Admin)',
        isAdmin: true,
        accessTime: new Date().toLocaleTimeString()
      });
    }, 600);
  };

  const handleQuickLogin = (roleName, demoUser) => {
    setUsername(demoUser);
    setPassword('admin123');
    setIsLoggingIn(true);
    setTimeout(() => {
      onLogin({
        username: demoUser,
        role: roleName,
        accessTime: new Date().toLocaleTimeString()
      });
    }, 400);
  };

  const handleSendResetCode = (e) => {
    e.preventDefault();
    if (!resetEmail.trim() || !resetEmail.includes('@')) {
      setResetError('Please enter a valid official command email address.');
      return;
    }

    setResetError('');
    setIsSendingCode(true);

    setTimeout(() => {
      setIsSendingCode(false);
      setResetStep(2);
      setResetOtp('7892'); // Auto fill demo OTP for smooth experience
    }, 600);
  };

  const handleUpdatePassword = (e) => {
    e.preventDefault();
    if (!resetOtp.trim()) {
      setResetError('Please enter the 4-digit verification code.');
      return;
    }
    if (!newPassword || newPassword.length < 4) {
      setResetError('New passcode must be at least 4 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setResetError('New passcode and confirm passcode do not match.');
      return;
    }

    setResetError('');
    setPassword(newPassword);
    setShowForgotModal(false);
    setResetStep(1);
    setSuccessBanner('✅ Security Passcode updated successfully! You can now log in.');
  };

  return (
    <div className="login-container">
      <div className="glow-orb"></div>

      <div className="login-card">
        {/* Top Brand Header */}
        <div className="brand-header">
          <div className="brand-icon-wrapper">
            <div className="pulse-ring"></div>
            🛡️
          </div>
          <h1 className="brand-title">RESCUAI</h1>
          <div className="brand-subtitle">AI GEOSPATIAL COMMAND SYSTEM</div>
        </div>

        {/* Top HUD Metrics Bar */}
        <div className="hud-metrics-grid">
          <div className="hud-metric-box">
            <span className="hud-label">GRID NODES</span>
            <span className="hud-value neon-green">8 / 8</span>
          </div>
          <div className="hud-metric-box">
            <span className="hud-label">AI ENGINE</span>
            <span className="hud-value active">ACTIVE</span>
          </div>
          <div className="hud-metric-box">
            <span className="hud-label">RISK SENSORS</span>
            <span className="hud-value">MONITORING</span>
          </div>
        </div>

        {/* System Access Main Heading */}
        <div className="system-access-header">
          <h2 className="system-access-title">System Access</h2>
          <p className="system-access-desc">Authenticate to access disaster response command node</p>
        </div>

        {/* Success Banner */}
        {successBanner && (
          <div className="login-success-banner" style={{ marginBottom: '16px' }}>
            {successBanner}
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="login-error-banner" style={{ marginBottom: '16px' }}>
            ⚠️ {error}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="login-form">
          <div className="input-group">
            <label className="input-label">Username / Operator ID</label>
            <div className="input-wrapper">
              <span className="input-icon">👤</span>
              <input
                type="text"
                className="login-input"
                placeholder="Enter Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="input-group">
            <label className="input-label">Secure Passcode</label>
            <div className="input-wrapper">
              <span className="input-icon">🔒</span>
              <input
                type={showPassword ? "text" : "password"}
                className="login-input"
                placeholder="Enter Secure Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? "Hide password" : "Show password"}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? '👁️' : '🙈'}
              </button>
            </div>
          </div>

          <div className="forgot-wrapper">
            <button
              type="button"
              className="forgot-link"
              onClick={() => {
                setShowForgotModal(true);
                setResetStep(1);
                setResetError('');
              }}
            >
              Forgot Passcode?
            </button>
          </div>

          <button type="submit" className="btn-login" disabled={isLoggingIn}>
            {isLoggingIn ? '⚡ Authenticating Node...' : 'Initialize Command Session ➔'}
          </button>
        </form>

        {/* Quick Demo Access Roles */}
        <div className="preset-roles-section">
          <div className="preset-title">Quick Demo Command Access</div>
          <div className="preset-badges">
            <button
              type="button"
              className="role-badge"
              onClick={() => handleQuickLogin('Rescue Commander', 'Commander Aadi')}
            >
              🛡️ Rescue Commander
            </button>
            <button
              type="button"
              className="role-badge"
              onClick={() => handleQuickLogin('AI Data Analyst', 'AI Operator')}
            >
              🤖 AI Satellite Lead
            </button>
            <button
              type="button"
              className="role-badge"
              onClick={() => handleQuickLogin('Field Rescue Team', 'Dispatch Officer')}
            >
              🚑 Field Dispatch
            </button>
          </div>
        </div>
      </div>

      {/* Forgot Password Reset Modal */}
      {showForgotModal && (
        <div className="reset-modal-backdrop" onClick={() => setShowForgotModal(false)}>
          <div className="reset-modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="reset-modal-header">
              <div className="reset-modal-title">
                <span>🔑 Passcode Recovery Node</span>
              </div>
              <button className="reset-close-btn" onClick={() => setShowForgotModal(false)}>✕</button>
            </div>

            {resetError && (
              <div className="login-error-banner" style={{ marginBottom: '14px' }}>
                ⚠️ {resetError}
              </div>
            )}

            {resetStep === 1 ? (
              <form onSubmit={handleSendResetCode} className="login-form">
                <p className="reset-modal-desc">
                  Enter your registered official email address to receive a secure 4-digit verification code.
                </p>
                <div className="input-group">
                  <label className="input-label">Command Email Address</label>
                  <div className="input-wrapper">
                    <span className="input-icon">📧</span>
                    <input
                      type="email"
                      className="login-input"
                      placeholder="e.g. aadipandit181103@gmail.com"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="btn-login" disabled={isSendingCode}>
                  {isSendingCode ? '📡 Transmitting Code...' : 'Send Verification OTP 📧'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleUpdatePassword} className="login-form">
                <div className="otp-sent-badge">
                  ✉️ Verification code sent to <strong>{resetEmail}</strong>
                </div>

                <div className="input-group">
                  <label className="input-label">4-Digit Verification Code (OTP)</label>
                  <div className="input-wrapper">
                    <span className="input-icon">🔢</span>
                    <input
                      type="text"
                      className="login-input"
                      placeholder="Enter 4-digit OTP"
                      value={resetOtp}
                      onChange={(e) => setResetOtp(e.target.value)}
                      maxLength={6}
                      required
                    />
                  </div>
                </div>

                <div className="input-group">
                  <label className="input-label">New Secure Passcode</label>
                  <div className="input-wrapper">
                    <span className="input-icon">🔑</span>
                    <input
                      type={showResetPassword ? "text" : "password"}
                      className="login-input"
                      placeholder="Enter new password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowResetPassword(!showResetPassword)}
                    >
                      {showResetPassword ? '👁️' : '🙈'}
                    </button>
                  </div>
                </div>

                <div className="input-group">
                  <label className="input-label">Confirm New Passcode</label>
                  <div className="input-wrapper">
                    <span className="input-icon">🔑</span>
                    <input
                      type={showResetPassword ? "text" : "password"}
                      className="login-input"
                      placeholder="Re-enter new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="btn-login">
                  Update & Save Passcode 🔒
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
