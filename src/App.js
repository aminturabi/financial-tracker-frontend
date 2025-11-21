import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { format, isToday } from 'date-fns';
import { toPng } from 'html-to-image';
import './App.css';

const API_URL = 'http://localhost:5000/api/records';
const AUTH_URL = 'http://localhost:5000/api/auth';

function App() {
  const [user, setUser] = useState(null);
  const [records, setRecords] = useState([]);
  const [formData, setFormData] = useState({
    name: '',
    contact: '',
    totalAmount: '',
    remainingAmount: '',
    date: format(new Date(), 'yyyy-MM-dd')
  });
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [isLogin, setIsLogin] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);

  // Check if user is logged in on app start - SIMPLIFIED
  useEffect(() => {
    console.log('🔐 Checking authentication status...');
    
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      try {
        const userObj = JSON.parse(userData);
        console.log('✅ User found in localStorage:', userObj);
        
        // Set axios headers FIRST
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        console.log('✅ Axios headers set');
        
        // Set user state AFTER headers
        setUser(userObj);
        
      } catch (error) {
        console.error('❌ Error parsing user data:', error);
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    } else {
      console.log('❌ No user data found in localStorage');
    }
    
    setAuthChecked(true);
  }, []);

  // Fetch records only when user is authenticated
  useEffect(() => {
    if (user) {
      console.log('👤 User authenticated, fetching records...');
      fetchRecords();
    }
  }, [user]);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('No authentication token found');
      }

      console.log('📋 Fetching records with token...');
      const response = await axios.get(API_URL, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      setRecords(response.data);
      console.log('✅ Records fetched successfully:', response.data.length);
    } catch (error) {
      console.error('❌ Error fetching records:', error);
      if (error.response?.status === 401) {
        console.log('🔐 Token expired, logging out...');
        handleLogout();
      }
    } finally {
      setLoading(false);
    }
  };

  // FIXED: Simplified authentication handler
  const handleAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const url = isLogin ? `${AUTH_URL}/login` : `${AUTH_URL}/register`;
      console.log('🔐 Making auth request to:', url);
      
      const response = await axios.post(url, loginData);
      console.log('✅ Auth response received:', response.data);

      if (response.data.success) {
        const { token, user: userData } = response.data;

        if (!token || !userData) {
          throw new Error('Invalid response from server');
        }

        console.log('💾 Storing auth data in localStorage...');
        
        // Store in localStorage
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userData));
        
        // Set axios headers
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        console.log('✅ Axios headers set with token');
        
        // Clear login form
        setLoginData({ username: '', password: '' });
        
        // Set success message
        setMessage(`✅ ${isLogin ? 'Login successful!' : 'Registration successful!'}`);
        
        // IMPORTANT FIX: Set user state to trigger main app render
        console.log('🎯 Setting user state:', userData);
        setUser(userData);
        
      } else {
        throw new Error(response.data.message || 'Authentication failed');
      }
    } catch (error) {
      console.error('❌ Auth error:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      
      const errorMessage = error.response?.data?.message 
        || error.message 
        || 'Authentication failed';
        
      setMessage(`❌ ${errorMessage}`);
      setLoading(false);
    }
    // Note: loading is set to false when user state changes and component re-renders
  };

  const handleLogout = () => {
    console.log('🚪 Logging out...');
    
    // Clear localStorage
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    // Clear axios headers
    delete axios.defaults.headers.common['Authorization'];
    
    // Reset state
    setUser(null);
    setRecords([]);
    setLoginData({ username: '', password: '' });
    
    console.log('✅ Logout completed');
  };

  // Add this debug effect to track authentication state
  useEffect(() => {
    console.log('🔄 Authentication state changed:', {
      user: user ? `Logged in as ${user.username}` : 'Not logged in',
      authChecked,
      hasToken: !!localStorage.getItem('token'),
      hasUserData: !!localStorage.getItem('user')
    });
  }, [user, authChecked]);

  // Rest of your methods remain the same (handleSubmit, handleEdit, handleDelete, etc.)
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim() || !formData.contact.trim() || !formData.totalAmount || !formData.remainingAmount || !formData.date) {
      setMessage('❌ Please fill all fields');
      return;
    }

    const total = parseFloat(formData.totalAmount);
    const remaining = parseFloat(formData.remainingAmount);

    if (isNaN(total) || isNaN(remaining) || remaining > total || total < 0 || remaining < 0) {
      setMessage('❌ Invalid amount values');
      return;
    }

    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        throw new Error('No authentication token');
      }

      const recordData = {
        name: formData.name.trim(),
        contact: formData.contact.trim(),
        totalAmount: total,
        remainingAmount: remaining,
        date: formData.date
      };

      const config = {
        headers: { 'Authorization': `Bearer ${token}` }
      };

      if (editingId) {
        await axios.put(`${API_URL}/${editingId}`, recordData, config);
        setMessage('✅ Record updated successfully!');
      } else {
        await axios.post(API_URL, recordData, config);
        setMessage('✅ Record added successfully!');
      }
      
      // Reset form
      setFormData({
        name: '',
        contact: '',
        totalAmount: '',
        remainingAmount: '',
        date: format(new Date(), 'yyyy-MM-dd')
      });
      setEditingId(null);
      
      // Refresh records
      await fetchRecords();
      
    } catch (error) {
      console.error('❌ Error saving record:', error);
      if (error.response?.status === 401) {
        setMessage('❌ Session expired. Please login again.');
        handleLogout();
      } else {
        setMessage(`❌ ${error.response?.data?.message || 'Failed to save record'}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (record) => {
    setFormData({
      name: record.name,
      contact: record.contact,
      totalAmount: record.totalAmount.toString(),
      remainingAmount: record.remainingAmount.toString(),
      date: format(new Date(record.date), 'yyyy-MM-dd')
    });
    setEditingId(record._id);
    setMessage('');
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this record?')) {
      try {
        setLoading(true);
        const token = localStorage.getItem('token');
        
        await axios.delete(`${API_URL}/${id}`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        setMessage('✅ Record deleted successfully!');
        await fetchRecords();
      } catch (error) {
        console.error('❌ Error deleting record:', error);
        if (error.response?.status === 401) {
          setMessage('❌ Session expired. Please login again.');
          handleLogout();
        } else {
          setMessage('❌ Error deleting record');
        }
      } finally {
        setLoading(false);
      }
    }
  };

  const shareAsImage = async (record) => {
    try {
      const element = document.createElement('div');
      element.style.padding = '20px';
      element.style.border = '2px solid #333';
      element.style.borderRadius = '10px';
      element.style.background = 'white';
      element.style.fontFamily = 'Arial, sans-serif';
      element.style.width = '300px';
      element.style.color = '#333';
      
      element.innerHTML = `
        <h2 style="color: #333; margin-bottom: 15px; text-align: center; border-bottom: 2px solid #667eea; padding-bottom: 10px;">
          Financial Record
        </h2>
        <div style="margin-bottom: 10px; font-size: 14px;">
          <strong style="color: #333;">Name:</strong> ${record.name}
        </div>
        <div style="margin-bottom: 10px; font-size: 14px;">
          <strong style="color: #333;">Contact:</strong> ${record.contact}
        </div>
        <div style="margin-bottom: 10px; font-size: 14px;">
          <strong style="color: #333;">Total Amount:</strong> $${record.totalAmount}
        </div>
        <div style="margin-bottom: 10px; font-size: 14px;">
          <strong style="color: #333;">Remaining Amount:</strong> $${record.remainingAmount}
        </div>
        <div style="margin-bottom: 10px; font-size: 14px;">
          <strong style="color: #333;">Paid Amount:</strong> $${record.totalAmount - record.remainingAmount}
        </div>
        <div style="margin-bottom: 10px; font-size: 14px;">
          <strong style="color: #333;">Date:</strong> ${format(new Date(record.date), 'MMM dd, yyyy')}
        </div>
        <div style="margin-top: 15px; padding-top: 10px; border-top: 1px solid #eee; text-align: center; font-size: 12px; color: #666;">
          Generated by Financial Tracker
        </div>
      `;
      
      document.body.appendChild(element);
      const dataUrl = await toPng(element);
      document.body.removeChild(element);
      
      const link = document.createElement('a');
      link.download = `financial-record-${record.name}.png`;
      link.href = dataUrl;
      link.click();
      
      setMessage('✅ Image downloaded successfully!');
    } catch (error) {
      setMessage('❌ Error generating image');
    }
  };

  // Helper functions
  const isOverdue = (record) => {
    const recordDate = new Date(record.date);
    const today = new Date();
    return record.remainingAmount > 0 && !isToday(recordDate);
  };

  const filteredRecords = records.filter(record =>
    record.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    record.contact.includes(searchTerm)
  );

  // Show loading while checking authentication
  if (!authChecked) {
    return (
      <div className="login-container">
        <div className="login-form">
          <h2>Loading...</h2>
          <p>Checking authentication status...</p>
        </div>
      </div>
    );
  }

  // Show login form if user is null
  if (!user) {
    return (
      <div className="login-container">
        <div className="login-form">
          <h2>{isLogin ? 'Login' : 'Register'}</h2>
          <form onSubmit={handleAuth}>
            <input
              type="text"
              placeholder="Username"
              value={loginData.username}
              onChange={(e) => setLoginData({...loginData, username: e.target.value})}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={loginData.password}
              onChange={(e) => setLoginData({...loginData, password: e.target.value})}
              required
              minLength="6"
            />
            <button type="submit" disabled={loading}>
              {loading ? 'Processing...' : (isLogin ? 'Login' : 'Register')}
            </button>
          </form>
          
          {message && (
            <div className={`message ${message.includes('❌') ? 'error' : 'success'}`}>
              {message}
            </div>
          )}
          
          <p className="toggle-text">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <span 
              className="toggle-link" 
              onClick={() => {
                setIsLogin(!isLogin);
                setMessage('');
              }}
            >
              {isLogin ? 'Register' : 'Login'}
            </span>
          </p>
        </div>
      </div>
    );
  }

  // Show main app if user exists
  return (
    <div className="App">
      <header className="app-header">
        <div className="header-content">
          <div>
            <h1>Financial Tracker</h1>
            <p>Welcome, {user.username}!</p>
          </div>
          <button onClick={handleLogout} className="logout-btn">
            Logout
          </button>
        </div>
      </header>

      <div className="container">
        {message && (
          <div className={`message ${message.includes('❌') ? 'error' : 'success'}`}>
            {message}
          </div>
        )}
        
        <div className="search-container">
          <input
            type="text"
            placeholder="Search by name or contact..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
          />
          <span className="search-results">
            Showing {filteredRecords.length} of {records.length} records
          </span>
        </div>

        <div className="main-content">
          <form onSubmit={handleSubmit} className="record-form">
            <h2>{editingId ? 'Edit Record' : 'Add New Record'}</h2>
            
            <input 
              type="text" 
              placeholder="Customer Name *" 
              value={formData.name} 
              onChange={(e) => setFormData({...formData, name: e.target.value})} 
              required 
            />
            
            <input 
              type="text" 
              placeholder="Contact Number *" 
              value={formData.contact} 
              onChange={(e) => setFormData({...formData, contact: e.target.value})} 
              required 
            />
            
            <input 
              type="number" 
              placeholder="Total Amount *" 
              value={formData.totalAmount} 
              onChange={(e) => setFormData({...formData, totalAmount: e.target.value})} 
              required 
              min="0" 
              step="0.01" 
            />
            
            <input 
              type="number" 
              placeholder="Remaining Amount *" 
              value={formData.remainingAmount} 
              onChange={(e) => setFormData({...formData, remainingAmount: e.target.value})} 
              required 
              min="0" 
              step="0.01" 
            />
            
            <input 
              type="date" 
              value={formData.date} 
              onChange={(e) => setFormData({...formData, date: e.target.value})} 
              required 
            />
            
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Processing...' : (editingId ? 'Update Record' : 'Add Record')}
            </button>
            
            {editingId && (
              <button 
                type="button" 
                className="btn-secondary" 
                onClick={() => {
                  setEditingId(null);
                  setFormData({
                    name: '', 
                    contact: '', 
                    totalAmount: '', 
                    remainingAmount: '', 
                    date: format(new Date(), 'yyyy-MM-dd')
                  });
                  setMessage('');
                }}
              >
                Cancel Edit
              </button>
            )}
          </form>

          <div className="records-list">
            <h2>Records ({filteredRecords.length})</h2>
            
            {loading ? (
              <div className="loading">Loading records...</div>
            ) : filteredRecords.length === 0 ? (
              <p className="empty-state">
                {searchTerm ? 'No records match your search' : 'No records found'}
              </p>
            ) : (
              filteredRecords.map(record => (
                <div 
                  key={record._id} 
                  className={`record-card ${isOverdue(record) ? 'overdue' : ''} ${record.remainingAmount === 0 ? 'paid' : ''}`}
                >
                  <div className="record-info">
                    <h3>{record.name}</h3>
                    <p><strong>Contact:</strong> {record.contact}</p>
                    <p><strong>Total:</strong> ${record.totalAmount}</p>
                    <p><strong>Remaining:</strong> ${record.remainingAmount}</p>
                    <p><strong>Paid:</strong> ${record.totalAmount - record.remainingAmount}</p>
                    <p><strong>Date:</strong> {format(new Date(record.date), 'MMM dd, yyyy')}</p>
                    
                    {isOverdue(record) && (
                      <p className="overdue-badge">⚠️ Payment Pending</p>
                    )}
                    
                    {record.remainingAmount === 0 && (
                      <p className="paid-badge">✅ Fully Paid</p>
                    )}
                  </div>
                  
                  <div className="record-actions">
                    <button onClick={() => handleEdit(record)} className="btn-edit">
                      Edit
                    </button>
                    <button onClick={() => shareAsImage(record)} className="btn-share">
                      Share as Image
                    </button>
                    <button onClick={() => handleDelete(record._id)} className="btn-delete">
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
