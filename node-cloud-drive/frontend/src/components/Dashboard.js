import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Toast from './Toast';
import './Dashboard.css';

const Dashboard = () => {
  const [user, setUser] = useState(null); // <-- Added this line to fix the ReferenceError
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAppearance, setShowAppearance] = useState(false);
  const [phone, setPhone] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const [settingsName, setSettingsName] = useState('');
  const [settingsEmail, setSettingsEmail] = useState('');
  const [settingsPhone, setSettingsPhone] = useState('');
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5001/api';
  const profileRef = useRef(null);

  const addToast = useCallback((message, type = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(toast => toast.id !== id));
  }, []);

  const fetchFiles = useCallback(async () => {
    try {
      const response = await axios.get(`${API_URL}/files`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFiles(response.data);
    } catch (error) {
      addToast('Failed to load files', 'error');
    }
  }, [API_URL, token, addToast]);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (err) {
        setUser(null);
      }
    }

    const storedPhone = localStorage.getItem('profilePhone');
    if (storedPhone) {
      setPhone(storedPhone);
    }

    const storedDarkMode = localStorage.getItem('darkMode');
    setDarkMode(storedDarkMode === 'true');

    if (!token) {
      navigate('/login');
      return;
    }
    fetchFiles();
  }, [token, navigate, fetchFiles]);

  useEffect(() => {
    if (!user) return;
    setSettingsName(user.username || '');
    setSettingsEmail(user.email || '');
    setSettingsPhone(localStorage.getItem('profilePhone') || '');
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfile(false);
        setShowSettings(false);
        setShowAppearance(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFileSelect = (e) => {
    setSelectedFile(e.target.files[0]);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) return;

    setLoading(true);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      await axios.post(`${API_URL}/files/upload`, formData, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      addToast('File uploaded successfully!', 'success');
      setSelectedFile(null);
      fetchFiles();
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Upload failed. Please try again.';
      addToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (fileId) => {
    try {
      const response = await axios.get(`${API_URL}/files/download/${fileId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      window.open(response.data.url, '_blank');
      addToast('Download started!', 'success');
    } catch (error) {
      addToast('Download failed. Please try again.', 'error');
    }
  };

  const handleDelete = async (fileId) => {
    if (!window.confirm('Are you sure you want to delete this file?')) return;

    try {
      await axios.delete(`${API_URL}/files/${fileId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      addToast('File deleted successfully!', 'success');
      fetchFiles();
    } catch (error) {
      addToast('Delete failed. Please try again.', 'error');
    }
  };

  const toggleProfile = () => {
    setShowProfile((prev) => !prev);
    setShowSettings(false);
    setShowAppearance(false);
  };

  const toggleSettings = () => {
    setShowSettings((prev) => !prev);
    setShowProfile(false);
    setShowAppearance(false);
  };

  const toggleAppearance = () => {
    setShowAppearance((prev) => !prev);
    setShowProfile(false);
    setShowSettings(false);
  };

  const handleSaveProfile = () => {
    localStorage.setItem('profilePhone', phone);
    setSettingsPhone(phone);
    addToast('Mobile number saved successfully', 'success');
  };

  const handleSaveSettings = () => {
    const updatedUser = {
      ...user,
      username: settingsName,
      email: settingsEmail
    };
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
    localStorage.setItem('profilePhone', settingsPhone);
    setPhone(settingsPhone);
    addToast('Settings saved successfully', 'success');
  };

  const handleToggleDarkMode = () => {
    const nextMode = !darkMode;
    setDarkMode(nextMode);
    localStorage.setItem('darkMode', nextMode.toString());
  };

  const handleSwitchAccount = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setShowProfile(false);
    addToast('Switching account...', 'info');
    setTimeout(() => navigate('/login'), 600);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setShowProfile(false);
    addToast('Signed out successfully', 'success');
    setTimeout(() => navigate('/login'), 1000);
  };

  const formatBytes = (bytes) => {
    if (!bytes) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  };

  return (
    <div className={`dashboard ${darkMode ? 'dark-mode' : 'light-mode'}`}>
      {/* Toast Notifications */}
      <div className="toast-container">
        {toasts.map(toast => (
          <Toast
            key={toast.id}
            message={toast.message}
            type={toast.type}
            onClose={() => removeToast(toast.id)}
          />
        ))}
      </div>

      <header className="dashboard-header">
        <div className="dashboard-title-group">
          <h1 className="dashboard-title">CloudDrive</h1>
        </div>
        <div className="header-actions">
          <nav className="dashboard-nav">
            <button
              type="button"
              className={`nav-item ${showSettings ? 'active' : ''}`}
              onClick={toggleSettings}
            >
              ⚙️ Settings
            </button>
            <button
              type="button"
              className={`nav-item ${showAppearance ? 'active' : ''}`}
              onClick={toggleAppearance}
            >
              🎨 Appearance
            </button>
          </nav>
          <div className="profile-menu" ref={profileRef}>
            <button type="button" className="profile-avatar-btn" onClick={toggleProfile}>
              <span className="avatar-initials">
                {user?.username?.charAt(0)?.toUpperCase() || 'U'}
              </span>
            </button>
            {showProfile && (
              <div className="profile-dropdown">
                        <div className="profile-dropdown-top">
                  <div className="profile-dropdown-avatar">{user?.username?.charAt(0)?.toUpperCase() || 'U'}</div>
                  <div className="profile-dropdown-title-group">
                    <div className="profile-dropdown-title">{user?.username || 'Cloud User'}</div>
                    <div className="profile-dropdown-subtitle">Access all features with your CloudDrive account</div>
                  </div>
                </div>
                <div className="profile-main-stats">
                  <div className="profile-stat-card">
                    <div className="profile-stat-value">{files.length}</div>
                    <div className="profile-stat-label">Uploaded Files</div>
                  </div>
                  <div className="profile-stat-card">
                    <div className="profile-stat-value">{formatBytes(files.reduce((sum, file) => sum + (file.size || 0), 0))}</div>
                    <div className="profile-stat-label">Total Storage</div>
                  </div>
                </div>
                <div className="profile-action-grid">
                  <button type="button" className="profile-action-card">My Lists</button>
                  <button type="button" className="profile-action-card">Notebook</button>
                  <button type="button" className="profile-action-card">Progress</button>
                  <button type="button" className="profile-action-card profile-action-card-highlight">Points</button>
                </div>
                <div className="profile-link-list">
                  <button type="button" className="profile-link-item" onClick={() => setShowProfile(false)}>Try New Features</button>
                  <button type="button" className="profile-link-item" onClick={() => setShowProfile(false)}>Orders</button>
                  <button type="button" className="profile-link-item" onClick={() => setShowProfile(false)}>My Playgrounds</button>
                </div>
                <button type="button" className="profile-secondary-btn" onClick={handleSwitchAccount}>
                  Switch Account
                </button>
                <button type="button" className="logout-dropdown-btn" onClick={handleLogout}>
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <section className="upload-section">
        <h2 className="upload-title">Upload Your Files</h2>
        <form onSubmit={handleUpload} className="upload-form">
          <div className="file-input-wrapper">
            <input
              type="file"
              id="file-input"
              className="file-input"
              onChange={handleFileSelect}
              required
            />
            <label htmlFor="file-input" className="file-input-label">
              📁 Choose File
            </label>
            {selectedFile && (
              <div className="selected-file">
                📄 {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
              </div>
            )}
          </div>
          <button type="submit" className="upload-btn" disabled={loading || !selectedFile}>
            {loading && <span className="loading-spinner"></span>}
            {loading ? 'Uploading...' : '🚀 Upload File'}
          </button>
        </form>
      </section>

      {(showSettings || showAppearance) && (
        <section className="settings-section">
          <div className="settings-grid">
            {showSettings && (
              <div className="settings-card">
                <h2 className="settings-title">Profile Settings</h2>
                <div className="settings-field">
                  <label>Name</label>
                  <input value={settingsName} onChange={(e) => setSettingsName(e.target.value)} />
                </div>
                <div className="settings-field">
                  <label>Email</label>
                  <input type="email" value={settingsEmail} onChange={(e) => setSettingsEmail(e.target.value)} />
                </div>
                <div className="settings-field">
                  <label>Mobile Number</label>
                  <input type="tel" value={settingsPhone} onChange={(e) => setSettingsPhone(e.target.value)} placeholder="Enter your mobile number" />
                </div>
                <button type="button" className="save-settings-btn" onClick={handleSaveSettings}>
                  Save Settings
                </button>
              </div>
            )}
            {showAppearance && (
              <div className="settings-card appearance-card">
                <h2 className="settings-title">Appearance</h2>
                <div className="appearance-row">
                  <span>Dark Mode</span>
                  <label className="switch">
                    <input type="checkbox" checked={darkMode} onChange={handleToggleDarkMode} />
                    <span className="slider"></span>
                  </label>
                </div>
                <div className="appearance-note">Toggle between light and dark layouts for the dashboard.</div>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="files-section">
        <h2 className="files-title">Your Files ({files.length})</h2>
        {files.length === 0 ? (
          <div className="no-files">
            <div className="no-files-icon">📂</div>
            <p>No files uploaded yet. Start by uploading your first file!</p>
          </div>
        ) : (
          <div className="files-grid">
            {files.map(file => (
              <div key={file.id} className="file-card">
                <div className="file-name">📄 {file.filename}</div>
              <div className="file-meta">{formatBytes(file.size)}</div>
                <div className="file-actions">
                  <button onClick={() => handleDownload(file.id)} className="download-btn">
                    ⬇️ Download
                  </button>
                  <button onClick={() => handleDelete(file.id)} className="delete-btn">
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Dashboard;
