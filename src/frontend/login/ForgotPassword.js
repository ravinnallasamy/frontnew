import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_CONFIG from '../../config/api';
import '../../Designs/Login.css';

export default function ForgotPassword() {
  const { userType } = useParams(); // 'user' or 'provider'
  const navigate = useNavigate();
  
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [step, setStep] = useState(1); // 1: Enter email, 2: Enter new password
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // First, verify if email exists by attempting to send reset request
      const response = await axios.post(API_CONFIG.getAuthUrl(API_CONFIG.AUTH.FORGOT_PASSWORD), {
        email,
        userType,
        newPassword: 'temporary' // We'll update this in step 2
      });

      if (response.data.success) {
        setStep(2); // Move to password entry step
      }
    } catch (err) {
      // For security, always proceed to step 2 even if email doesn't exist
      setStep(2);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    
    if (newPassword !== confirmPassword) {
      alert('Passwords do not match');
      return;
    }
    
    if (newPassword.length < 6) {
      alert('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(API_CONFIG.getAuthUrl(API_CONFIG.AUTH.FORGOT_PASSWORD), {
        email,
        userType,
        newPassword
      });

      if (response.data.success) {
        setSuccess(true);
        // Redirect to login after 3 seconds
        setTimeout(() => {
          navigate(`/signin/${userType}`);
        }, 3000);
      }
    } catch (err) {
      const errorMessage = err.response?.data?.error || 
                          err.response?.data?.details || 
                          'Password reset failed. Please try again.';
      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page-container">
      <div className="login-container">
        
        {/* Step 1: Enter Email */}
        {step === 1 && !success && (
          <>
            <h2 className="login-title">Reset Password</h2>
            <p className="login-subtitle">Enter your email to reset your password</p>
            
            <form className="login-form" onSubmit={handleEmailSubmit}>
              <div className="form-group">
                <input
                  type="email"
                  className="login-input"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              
              <button 
                type="submit" 
                className="login-button" 
                disabled={loading || !email}
              >
                {loading ? 'Checking...' : 'Continue'}
              </button>
              
              <div className="login-links">
                <span 
                  className="back-to-login"
                  onClick={() => navigate(`/signin/${userType}`)}
                >
                  ← Back to Login
                </span>
              </div>
            </form>
          </>
        )}

        {/* Step 2: Enter New Password */}
        {step === 2 && !success && (
          <>
            <h2 className="login-title">Create New Password</h2>
            <p className="login-subtitle">Enter your new password for {email}</p>
            
            <form className="login-form" onSubmit={handlePasswordReset}>
              <div className="form-group">
                <input
                  type="password"
                  className="login-input"
                  placeholder="New password (min. 6 characters)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  minLength="6"
                />
              </div>
              
              <div className="form-group">
                <input
                  type="password"
                  className="login-input"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              
              <button 
                type="submit" 
                className="login-button" 
                disabled={loading || !newPassword || !confirmPassword}
              >
                {loading ? 'Resetting...' : 'Reset Password'}
              </button>
              
              <div className="login-links">
                <span 
                  className="back-to-email"
                  onClick={() => setStep(1)}
                >
                  ← Back to email entry
                </span>
              </div>
            </form>
          </>
        )}

        {/* Success Message */}
        {success && (
          <>
            <div className="success-message">
              <h2 className="login-title">✅ Password Reset Successfully!</h2>
              <p className="success-text">
                Your password has been reset successfully. You can now login with your new password.
              </p>
              <p className="redirect-text">
                Redirecting to login page...
              </p>
              <button 
                className="login-button"
                onClick={() => navigate(`/signin/${userType}`)}
              >
                Go to Login Now
              </button>
            </div>
          </>
        )}

      </div>
    </div>
  );
}