/**
 * User Registration Component
 *
 * This component handles the registration process for both regular users (farmers)
 * and equipment providers. It provides a dynamic form that adapts based on the
 * user type, collecting appropriate information for each role.
 *
 * Features:
 * - Dynamic form fields based on user type
 * - Input validation and error handling
 * - Password confirmation
 * - Business information collection for providers
 * - Integration with backend authentication API
 *
 * Author: Development Team
 * Purpose: User onboarding and account creation
 */

import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_CONFIG from '../../config/api';
import '../../Designs/Signup.css';

import bgImage from '../../Assets/Signup.png';

const SuccessMessage = ({ userType, navigate, userData }) => {
  const handleDashboardClick = () => {
    const storedUser = JSON.parse(localStorage.getItem('user'));
    const actualUserType = storedUser?.userType || storedUser?.role || userType;
    
    if (actualUserType === 'provider' || actualUserType === 'Provider') {
      navigate('/provider-home');
    } else {
      navigate('/user-home');
    }
  };

  return (
    <div className="activation-message">
      <h2>🎉 Account Created Successfully!</h2>
      <p>Welcome, {userData.name}! Your account has been created and you are now logged in.</p>
      <div className="success-details">
        <p><strong>Email:</strong> {userData.email}</p>
        <p><strong>Account Type:</strong> {userType === 'user' ? 'User' : 'Provider'}</p>
        <p><strong>Actual User Type from API:</strong> {userData.userType || userData.role}</p>
      </div>
      <button onClick={handleDashboardClick} className="signin-button">
        Go to Dashboard
      </button>
    </div>
  );
};

export default function Signup() {
  const { userType } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    password: '',
    confirmPassword: ''
  });

  const [signupSuccess, setSignupSuccess] = useState(false);
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    // Validation
    if (form.password !== form.confirmPassword) {
      alert('Passwords do not match');
      setLoading(false);
      return;
    }

    if (form.password.length < 6) {
      alert('Password must be at least 6 characters long');
      setLoading(false);
      return;
    }

    try {
      const signupData = {
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone,
        address: form.address,
        userType, // This should be 'user' or 'provider'
        createdAt: new Date().toISOString()
      };

      // Add business fields for providers
      if (userType === 'provider') {
        signupData.businessName = form.businessName || '';
        signupData.businessType = form.businessType || 'Equipment Rental';
        signupData.licenseNumber = form.licenseNumber || '';
      }

      // Debug: Check what endpoints we're using
      const userEndpoint = API_CONFIG.getAuthUrl(API_CONFIG.AUTH.USER_SIGNUP);
      const providerEndpoint = API_CONFIG.getAuthUrl(API_CONFIG.AUTH.PROVIDER_SIGNUP);
      
      console.log('🔍 Debug - User Type:', userType);
      console.log('🔍 Debug - User Endpoint:', userEndpoint);
      console.log('🔍 Debug - Provider Endpoint:', providerEndpoint);
      console.log('🔍 Debug - Signup Data:', signupData);

      // Use API_CONFIG for proper environment handling
      const endpoint = userType === 'provider'
        ? API_CONFIG.getAuthUrl(API_CONFIG.AUTH.PROVIDER_SIGNUP)
        : API_CONFIG.getAuthUrl(API_CONFIG.AUTH.USER_SIGNUP);

      console.log('🔍 Debug - Selected Endpoint:', endpoint);

      const response = await axios.post(endpoint, signupData);
      console.log('🔍 Debug - API Response:', response.data);

      if (response.data.success) {
        // Store token and user data
        const { token, user } = response.data;
        
        console.log('🔍 Debug - User data from API:', user);
        
        // Save to localStorage
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
        
        // Set success state with user data
        setUserData(user);
        setSignupSuccess(true);
        
        // Redirect based on user type after a short delay
        setTimeout(() => {
          const actualUserType = user.userType || user.role || userType;
          console.log('🔍 Debug - Actual user type for navigation:', actualUserType);
          if (actualUserType === 'provider' || actualUserType === 'Provider') {
            navigate('/provider-home');
          } else {
            navigate('/user-home');
          }
        }, 3000);
      }
    } catch (err) {
      console.error('Signup error:', err);
      const errorMessage = err.response?.data?.error || 
                          err.response?.data?.details || 
                          err.response?.data?.message || 
                          'Signup failed. Please try again.';
      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page-container">
      <div
        className="signup-background"
        style={{ backgroundImage: `url(${bgImage})` }}
      ></div>

      <div className="signup-form-container">
        {!signupSuccess ? (
          <>
            <h2>{userType === 'user' ? 'User' : 'Provider'} Signup</h2>
            <p className="signup-subtitle">Create your account and start {userType === 'user' ? 'renting equipment' : 'offering services'}</p>
            
            <form onSubmit={handleSubmit}>
              {/* Basic Information */}
              <div className="form-group">
                <input 
                  name="name" 
                  placeholder="Full Name" 
                  value={form.name} 
                  onChange={handleChange} 
                  required 
                />
              </div>
              
              <div className="form-group">
                <input 
                  name="phone" 
                  placeholder="Phone Number" 
                  value={form.phone} 
                  onChange={handleChange} 
                  required 
                />
              </div>
              
              <div className="form-group">
                <input 
                  name="email" 
                  type="email" 
                  placeholder="Email Address" 
                  value={form.email} 
                  onChange={handleChange} 
                  required 
                />
              </div>
              
              <div className="form-group">
                <input 
                  name="address" 
                  placeholder="Address" 
                  value={form.address} 
                  onChange={handleChange} 
                  required 
                />
              </div>

              {/* Business fields for providers */}
              {userType === 'provider' && (
                <div className="business-fields">
                  <h3>Business Information</h3>
                  <div className="form-group">
                    <input
                      name="businessName"
                      placeholder="Business Name"
                      value={form.businessName || ''}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <select
                      name="businessType"
                      value={form.businessType || 'Equipment Rental'}
                      onChange={handleChange}
                      required
                    >
                      <option value="Equipment Rental">Equipment Rental</option>
                      <option value="Farm Services">Farm Services</option>
                      <option value="Agricultural Contractor">Agricultural Contractor</option>
                      <option value="Equipment Dealer">Equipment Dealer</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <input
                      name="licenseNumber"
                      placeholder="License Number (Optional)"
                      value={form.licenseNumber || ''}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              )}

              {/* Password fields */}
              <div className="form-group">
                <input 
                  name="password" 
                  type="password" 
                  placeholder="Password (min. 6 characters)" 
                  value={form.password} 
                  onChange={handleChange} 
                  required 
                  minLength="6" 
                />
              </div>
              
              <div className="form-group">
                <input 
                  name="confirmPassword" 
                  type="password" 
                  placeholder="Confirm Password" 
                  value={form.confirmPassword} 
                  onChange={handleChange} 
                  required 
                />
              </div>

              <button type="submit" disabled={loading}>
                {loading ? 'Creating Account...' : `Create ${userType === 'user' ? 'User' : 'Provider'} Account`}
              </button>
            </form>

            <div className="signin-link">
              <p>Already have an account? <span onClick={() => navigate(`/signin/${userType}`)}>Sign In</span></p>
            </div>
          </>
        ) : (
          <SuccessMessage userType={userType} navigate={navigate} userData={userData} />
        )}
      </div>
    </div>
  );
}