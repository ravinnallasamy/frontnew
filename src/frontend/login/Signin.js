import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import API_CONFIG from '../../config/api';
import '../../Designs/Login.css';

import Signinimage from '../../Assets/Signin.png';

export default function Signin() {
  const { userType } = useParams();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Use API_CONFIG for proper environment handling
      const endpoint = userType === 'user'
        ? API_CONFIG.getAuthUrl(API_CONFIG.AUTH.USER_SIGNIN)
        : API_CONFIG.getAuthUrl(API_CONFIG.AUTH.PROVIDER_SIGNIN);

      const loginData = { email, password };
      const response = await axios.post(endpoint, loginData);

      if (response.data && response.data.token) {
        // Store authentication data properly
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('userType', userType);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        
        // Also store in sessionStorage for security
        sessionStorage.setItem('token', response.data.token);

        console.log('Login successful:', response.data.user);
        alert("Login successful!");

        // Redirect based on user type
        if (userType === 'user') {
          navigate('/user-home');
        } else {
          navigate('/provider-home');
        }
      } else {
        alert("Invalid response from server");
      }

    } catch (err) {
      console.error('Login error:', err);
      const errorMessage = err.response?.data?.error || 
                          err.response?.data?.details || 
                          err.response?.data?.message || 
                          "Login failed. Please check your credentials and try again.";
      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page-container">
      <div 
        className="login-background"
        style={{ backgroundImage: `url(${Signinimage})` }}
      ></div>

      <div className="login-container">
        <h2 className="login-title">
          {userType === 'user' ? 'User' : 'Provider'} Login
        </h2>
        
        <form className="login-form" onSubmit={handleLogin}>
          <div className="form-group">
            <input
              type="email"
              className="login-input"
              placeholder="Email Address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>
          
          <div className="form-group">
            <input
              type="password"
              className="login-input"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength="6"
            />
          </div>
          
          <button 
            type="submit" 
            className="login-button"
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Login'}
          </button>
          
          <div className="login-links">
            <span
              className="forgot-password-link"
              onClick={() => navigate(`/forgot-password/${userType}`)}
            >
              Forgot password?
            </span>
            
            <div className="signup-link">
              Don't have an account?{' '}
              <span onClick={() => navigate(`/signup/${userType}`)}>
                Sign up here
              </span>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}