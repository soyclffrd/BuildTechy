import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import apiService from '../services/api';
import Sidebar from '../components/Sidebar';
import DashboardOverview from './DashboardOverview';
import UserManagement from './UserManagement';
import ManageTrainers from './ManageTrainers';
import ManageCourses from './ManageCourses';
import ManageWorkers from './ManageWorkers';
import ReportsCertificates from './ReportsCertificates';
import SystemSettings from './SystemSettings';

const AdminDashboard = () => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'users', 'trainers', 'courses', 'workers', 'reports', 'settings'
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    loadUserData();
  }, []);

  // Reload user data when component becomes visible (e.g., navigating back from profile)
  useEffect(() => {
    const handleFocus = () => {
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      if (userData.role === 'admin' && (!user || user.id !== userData.id)) {
        loadUserData();
      }
    };
    
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [user]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowProfileDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const loadUserData = async () => {
    try {
      setIsLoading(true);
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      
      // Verify user is admin
      if (userData.role !== 'admin') {
        setError('Access denied. Admin privileges required.');
        setTimeout(() => navigate('/login'), 2000);
        return;
      }
      
      setUser(userData);
    } catch (error) {
      setError(error.message || 'Failed to load user data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      navigate('/login');
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    setRefreshKey(prev => prev + 1);
    // Reset refreshing state after a short delay
    setTimeout(() => setIsRefreshing(false), 1000);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error && !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => navigate('/login')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex">
      {/* Sidebar */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        isOpen={showSidebar}
        setIsOpen={setShowSidebar}
        onClose={() => setShowSidebar(false)} 
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col transition-all duration-300 lg:ml-64 min-h-screen w-full">
        {/* Enhanced Header */}
        <header className="bg-white shadow-sm w-full border-b border-gray-200 sticky top-0 z-30">
          <div className="px-3 sm:px-4 md:px-5 lg:px-6 xl:px-8 py-3 sm:py-3.5 md:py-4">
            <div className="flex flex-row justify-between items-center gap-2 sm:gap-4">
              <div className="flex items-center gap-2.5 sm:gap-3 flex-1 min-w-0">
                {/* Mobile Menu Button */}
                <button
                  onClick={() => setShowSidebar(!showSidebar)}
                  className="lg:hidden p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
                  aria-label="Toggle sidebar"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
                <div className="w-9 h-9 sm:w-10 sm:h-10 md:w-11 md:h-11 bg-gradient-to-br from-red-600 to-pink-600 rounded-lg flex items-center justify-center shadow-md flex-shrink-0">
                  <svg className="w-5 h-5 sm:w-5 sm:h-5 md:w-6 md:h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1 hidden sm:block">
                  <h1 className="text-base sm:text-lg md:text-xl lg:text-2xl font-bold bg-gradient-to-r from-red-600 to-pink-600 bg-clip-text text-transparent truncate leading-tight">
                    Admin Dashboard
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-600 truncate mt-0.5">Welcome back, {user?.name || 'Admin'}!</p>
                </div>
              </div>
            
              {/* Action Buttons - Top Right Corner */}
              <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3 flex-shrink-0">
                {/* Refresh Button */}
                <button
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className="p-2 sm:px-3 sm:py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-all duration-200 border border-gray-300 hover:border-gray-400 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 sm:gap-2"
                  aria-label="Refresh data"
                  title="Refresh data"
                >
                  <svg 
                    className={`w-5 h-5 text-gray-600 ${isRefreshing ? 'animate-spin' : ''}`} 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  <span className="hidden sm:inline text-xs sm:text-sm font-medium">Refresh</span>
                </button>

                {/* Profile Dropdown */}
                <div className="relative flex-shrink-0" ref={dropdownRef}>
                <button
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                  className="flex items-center justify-center gap-1.5 sm:gap-2 md:gap-3 px-2 sm:px-3 md:px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  <div className="w-8 h-8 sm:w-9 sm:h-9 bg-gradient-to-br from-red-500 to-pink-600 rounded-full flex items-center justify-center text-white text-sm sm:text-base font-semibold flex-shrink-0">
                    {user?.name?.charAt(0).toUpperCase() || 'A'}
                  </div>
                  <div className="hidden sm:block text-left min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-gray-700 truncate max-w-[120px] md:max-w-[140px]">{user?.name || 'Admin'}</p>
                    <p className="text-xs text-gray-500 truncate max-w-[120px] md:max-w-[140px]">{user?.email || ''}</p>
                  </div>
                  <svg
                    className={`w-4 h-4 sm:w-5 sm:h-5 text-gray-500 transition-transform duration-200 flex-shrink-0 ${
                      showProfileDropdown ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Dropdown Menu */}
                {showProfileDropdown && (
                  <div className="absolute right-0 mt-2 w-48 sm:w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
                    <div className="px-4 py-3 border-b border-gray-200">
                      <p className="text-sm font-semibold text-gray-900 truncate">{user?.name || 'Admin'}</p>
                      <p className="text-xs text-gray-500 truncate">{user?.email || ''}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 text-xs font-medium bg-red-100 text-red-800 rounded">
                        ADMIN
                      </span>
                    </div>
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false);
                        navigate('/admin/profile');
                      }}
                      className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-gray-50 transition-colors flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                      My Profile
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                      </svg>
                      Logout
                    </button>
                  </div>
                )}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
          <div className="w-full max-w-full px-3 sm:px-4 md:px-5 lg:px-6 xl:px-8 py-4 sm:py-5 md:py-6 lg:py-6 xl:py-8">
            {error && (
              <div className="mb-4 sm:mb-5 p-3 sm:p-4 text-sm sm:text-base bg-red-50 border-l-4 border-red-500 text-red-700 rounded-lg shadow-sm">
                {error}
              </div>
            )}

            {/* Content Container - White Rounded Rectangle - Responsive Width */}
            <div className="bg-white rounded-xl sm:rounded-xl md:rounded-xl lg:rounded-none shadow-md lg:shadow-xl border border-gray-200 lg:border-0 w-full min-h-[calc(100vh-140px)] sm:min-h-[calc(100vh-150px)] md:min-h-[calc(100vh-160px)]">
              {activeTab === 'overview' && <DashboardOverview key={refreshKey} />}
              {activeTab === 'users' && <UserManagement key={refreshKey} />}
              {activeTab === 'trainers' && <ManageTrainers key={refreshKey} />}
              {activeTab === 'courses' && <ManageCourses key={refreshKey} />}
              {activeTab === 'workers' && <ManageWorkers key={refreshKey} />}
              {activeTab === 'reports' && <ReportsCertificates key={refreshKey} />}
              {activeTab === 'settings' && <SystemSettings key={refreshKey} />}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;

