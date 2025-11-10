import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import apiService from '../services/api';
import WorkerSidebar from './WorkerSidebar';

const WorkerDashboard = () => {
  const [user, setUser] = useState(null);
  const [courses, setCourses] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [progress, setProgress] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [myCoursesViewMode, setMyCoursesViewMode] = useState('card'); // 'card' or 'table'
  const [availableCoursesViewMode, setAvailableCoursesViewMode] = useState('card'); // 'card' or 'table'
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [activeSection, setActiveSection] = useState('overview');
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  // Route guard: Redirect admins to admin dashboard
  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    if (userData.role === 'admin') {
      navigate('/admin', { replace: true });
      return;
    }
  }, [navigate]);

  useEffect(() => {
    // Only load data if user is not an admin
    const userData = JSON.parse(localStorage.getItem('user') || '{}');
    if (userData.role !== 'admin') {
      loadDashboardData();
    }
  }, []);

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

  // Track active section on scroll
  useEffect(() => {
    const sections = ['overview', 'my-courses', 'available-courses'];
    const observerOptions = {
      root: null,
      rootMargin: '-20% 0px -60% 0px',
      threshold: 0
    };

    const observerCallback = (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveSection(entry.target.id);
        }
      });
    };

    const observers = sections.map((sectionId) => {
      const element = document.getElementById(sectionId);
      if (element) {
        const observer = new IntersectionObserver(observerCallback, observerOptions);
        observer.observe(element);
        return observer;
      }
      return null;
    }).filter(Boolean);

    return () => {
      observers.forEach((observer) => observer.disconnect());
    };
  }, []);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      
      // Get user data
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      setUser(userData);

      // Load all data in parallel
      const [coursesData, enrollmentsData, progressData, certificatesData] = await Promise.all([
        apiService.request('/courses', { includeAuth: true }).catch(() => []),
        apiService.request('/enrollments', { includeAuth: true }).catch(() => []),
        apiService.request('/progress', { includeAuth: true }).catch(() => []),
        apiService.request('/certificates', { includeAuth: true }).catch(() => []),
      ]);

      setCourses(coursesData || []);
      setEnrollments(enrollmentsData || []);
      setProgress(progressData || []);
      setCertificates(certificatesData || []);
    } catch (error) {
      setError(error.message || 'Failed to load dashboard data');
      console.error('Dashboard error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnroll = async (courseId) => {
    try {
      await apiService.request('/enrollments', {
        method: 'POST',
        body: { course_id: courseId },
        includeAuth: true,
      });
      loadDashboardData(); // Reload data
    } catch (error) {
      alert(error.message || 'Failed to enroll in course');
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
    setRefreshKey(prev => prev + 1);
    setIsRefreshing(true);
    loadDashboardData().finally(() => {
      setTimeout(() => setIsRefreshing(false), 500);
    });
  };

  const isEnrolled = (courseId) => {
    return enrollments.some((enrollment) => {
      return enrollment.course_id === courseId;
    });
  };

  const getEnrollment = (courseId) => {
    return enrollments.find((enrollment) => enrollment.course_id === courseId);
  };

  const getCourseProgress = (courseId) => {
    const enrollment = getEnrollment(courseId);
    return enrollment?.progress || '0%';
  };

  const getProgressDetails = (courseId) => {
    return progress.find((p) => p.course_id === courseId);
  };

  const getEnrollmentStatus = (enrollment) => {
    // All enrollments are now auto-approved, so always return approved
    return { status: 'approved', message: 'Enrolled' };
  };

  const canAccessCourse = (enrollment) => {
    // Workers can access courses immediately after enrollment (no approval needed)
    return true;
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

  // Filter available courses (not enrolled and must have trainer)
  const availableCourses = courses.filter((course) => 
    !isEnrolled(course.id) && course.trainer_id && course.trainer
  );

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex">
      {/* Sidebar */}
      <WorkerSidebar 
        isOpen={showSidebar} 
        setIsOpen={setShowSidebar}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        onCollapseChange={setIsSidebarCollapsed}
      />

      {/* Main Content Area - Adjusts margin based on sidebar collapse state */}
      <div className={`flex-1 flex flex-col transition-all duration-300 min-h-screen w-full ${
        isSidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64'
      }`}>
        {/* Enhanced Header - Sticky (z-index lower than sidebar) */}
        <header className="bg-white shadow-md w-full border-b border-gray-200 sticky top-0 z-40">
          <div className="px-3 sm:px-4 lg:px-6 xl:px-8 py-4 sm:py-5">
            <div className="flex flex-row justify-between items-center gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                {/* Mobile Menu Button - Always visible on mobile */}
                <button
                  onClick={() => setShowSidebar(!showSidebar)}
                  className="lg:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
                  aria-label="Toggle sidebar"
                >
                  <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center shadow-lg flex-shrink-0">
                  <svg className="w-6 h-6 sm:w-7 sm:h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent truncate">
                    SkillLink
                  </h1>
                  <p className="text-xs sm:text-sm text-gray-600 truncate">Welcome back, {user?.name || 'Worker'}!</p>
                </div>
              </div>
            
            {/* Right Side Actions - Refresh Button and Profile Dropdown */}
            <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
              {/* Refresh Button */}
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="p-2 sm:p-2.5 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-all duration-200 shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Refresh"
                title="Refresh"
              >
                <svg 
                  className={`w-5 h-5 sm:w-6 sm:h-6 text-gray-600 ${isRefreshing ? 'animate-spin' : ''}`} 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>

              {/* Profile Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                  className="flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white text-sm sm:text-base font-semibold flex-shrink-0">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-xs sm:text-sm font-medium text-gray-700">{user?.name || 'User'}</p>
                    <p className="text-xs text-gray-500 truncate max-w-[120px]">{user?.email || ''}</p>
                  </div>
                  <svg
                    className={`w-4 h-4 sm:w-5 sm:h-5 text-gray-500 transition-transform duration-200 ${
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
                      <p className="text-sm font-semibold text-gray-900">{user?.name || 'User'}</p>
                      <p className="text-xs text-gray-500 truncate">{user?.email || ''}</p>
                    </div>
                    <button
                      onClick={() => {
                        setShowProfileDropdown(false);
                        navigate('/profile');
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
          <div className="w-full px-3 sm:px-4 lg:px-6 xl:px-8 py-4 sm:py-6 lg:py-8 xl:py-10">
          {error && (
            <div className="mb-4 sm:mb-6 p-3 sm:p-4 text-sm sm:text-base bg-red-50 border-l-4 border-red-500 text-red-700 rounded-lg shadow-sm">
              {error}
            </div>
          )}

          {/* 1. Enhanced Overview Section */}
          <section id="overview" className="mb-6 sm:mb-8 lg:mb-10 scroll-mt-4">
          <div className="flex items-center gap-2 mb-4 sm:mb-6">
            <div className="w-1 h-6 sm:h-8 bg-gradient-to-b from-blue-600 to-indigo-600 rounded-full"></div>
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800">Overview</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
            <div className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 p-4 sm:p-5 lg:p-6 border border-gray-100 hover:border-blue-200">
              <div className="flex items-center">
                <div className="p-3 sm:p-4 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-lg flex-shrink-0">
                  <svg className="w-6 h-6 sm:w-7 sm:h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                  </svg>
                </div>
                <div className="ml-3 sm:ml-4 min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Enrolled Courses</p>
                  <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mt-1">{enrollments.length}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 p-4 sm:p-5 lg:p-6 border border-gray-100 hover:border-green-200">
              <div className="flex items-center">
                <div className="p-3 sm:p-4 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg flex-shrink-0">
                  <svg className="w-6 h-6 sm:w-7 sm:h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="ml-3 sm:ml-4 min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Certificates</p>
                  <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mt-1">{certificates.length}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 p-4 sm:p-5 lg:p-6 border border-gray-100 hover:border-purple-200">
              <div className="flex items-center">
                <div className="p-3 sm:p-4 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-lg flex-shrink-0">
                  <svg className="w-6 h-6 sm:w-7 sm:h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div className="ml-3 sm:ml-4 min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 truncate">Available Courses</p>
                  <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mt-1">{availableCourses.length}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

          {/* 2. Enhanced My Courses Section */}
          <section id="my-courses" className="mb-6 sm:mb-8 lg:mb-10 scroll-mt-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
            <div className="flex items-center gap-2">
              <div className="w-1 h-6 sm:h-8 bg-gradient-to-b from-blue-600 to-indigo-600 rounded-full"></div>
              <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800">My Courses</h2>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs sm:text-sm text-gray-600">View:</label>
              <select
                value={myCoursesViewMode}
                onChange={(e) => setMyCoursesViewMode(e.target.value)}
                className="px-3 py-1.5 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-sm"
              >
                <option value="card">Card View</option>
                <option value="table">Table View</option>
              </select>
            </div>
          </div>

          {enrollments.length === 0 ? (
            <div className="bg-white rounded-xl shadow-md p-6 sm:p-8 lg:p-12 text-center border border-gray-100">
              <svg className="w-16 h-16 sm:w-20 sm:h-20 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <p className="text-sm sm:text-base lg:text-lg text-gray-600">You haven't enrolled in any courses yet.</p>
              <p className="text-xs sm:text-sm text-gray-500 mt-2">Browse available courses below to get started!</p>
            </div>
          ) : myCoursesViewMode === 'card' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
              {enrollments.map((enrollment) => {
                const courseId = enrollment.course_id;
                const progressDetails = courseId ? getProgressDetails(courseId) : null;
                const progressPercent = parseFloat(getCourseProgress(courseId || 0).replace('%', '')) || 0;
                const enrollmentStatus = getEnrollmentStatus(enrollment);
                const canAccess = canAccessCourse(enrollment);
                const enrollmentCount = enrollment.enrollment_count || 0;
                const enrollmentLimit = enrollment.enrollment_limit || null;

                return (
                  <div key={enrollment.id} className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 min-w-0 border border-gray-100 hover:border-blue-200">
                    <div className="p-4 sm:p-5 lg:p-6">
                      <div className="flex items-start justify-between mb-3">
                        <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800 break-words line-clamp-2 flex-1 pr-2">
                          {enrollment.course_title || enrollment.course || 'Course'}
                        </h3>
                      </div>

                      {enrollmentLimit && (
                        <p className="text-xs text-gray-500 mb-3">
                          Enrolled: {enrollmentCount}/{enrollmentLimit}
                        </p>
                      )}

                      <div className="mb-4">
                        <div className="flex justify-between text-xs sm:text-sm text-gray-600 mb-2">
                          <span>Progress</span>
                          <span className="font-semibold">{getCourseProgress(courseId || 0)}</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-blue-500 to-blue-600 h-2.5 rounded-full transition-all duration-500 shadow-sm"
                            style={{ width: `${progressPercent}%` }}
                          ></div>
                        </div>
                        {progressDetails && (
                          <p className="text-xs text-gray-500 mt-2">
                            {progressDetails.completed_lessons} of {progressDetails.total_lessons} lessons completed
                          </p>
                        )}
                      </div>

                      {courseId && (
                        <button
                          onClick={() => navigate(`/course/${courseId}`)}
                          className="w-full px-4 py-2.5 text-xs sm:text-sm lg:text-base rounded-lg font-medium transition-all duration-200 bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-700 hover:to-indigo-700 shadow-md hover:shadow-lg"
                        >
                          Continue Learning
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Course</th>
                      <th className="px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Status</th>
                      <th className="px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Enrollment</th>
                      <th className="px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Progress</th>
                      <th className="px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {enrollments.map((enrollment) => {
                      const courseId = enrollment.course_id;
                      const progressPercent = parseFloat(getCourseProgress(courseId || 0).replace('%', '')) || 0;
                      const enrollmentStatus = getEnrollmentStatus(enrollment);
                      const canAccess = canAccessCourse(enrollment);
                      const enrollmentCount = enrollment.enrollment_count || 0;
                      const enrollmentLimit = enrollment.enrollment_limit || null;

                      return (
                        <tr key={enrollment.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 text-xs sm:text-sm text-gray-900 font-medium">
                            {enrollment.course_title || enrollment.course || 'Course'}
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2.5 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                              {enrollmentStatus.message}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs sm:text-sm text-gray-600">
                            {enrollmentLimit ? `${enrollmentCount}/${enrollmentLimit}` : 'Unlimited'}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 bg-gray-200 rounded-full h-2 min-w-[60px]">
                                <div
                                  className="bg-gradient-to-r from-blue-500 to-blue-600 h-2 rounded-full transition-all duration-300"
                                  style={{ width: `${progressPercent}%` }}
                                ></div>
                              </div>
                              <span className="text-xs text-gray-600 whitespace-nowrap font-medium">{getCourseProgress(courseId || 0)}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => navigate(`/course/${courseId}`)}
                              className="px-3 py-1.5 text-xs sm:text-sm rounded-lg font-medium transition-all duration-200 bg-blue-600 text-white hover:bg-blue-700 shadow-sm hover:shadow"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

          {/* 3. Enhanced Available Courses Section */}
          <section id="available-courses" className="scroll-mt-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
            <div className="flex items-center gap-2">
              <div className="w-1 h-6 sm:h-8 bg-gradient-to-b from-blue-600 to-indigo-600 rounded-full"></div>
              <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800">Available Courses</h2>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs sm:text-sm text-gray-600">View:</label>
              <select
                value={availableCoursesViewMode}
                onChange={(e) => setAvailableCoursesViewMode(e.target.value)}
                className="px-3 py-1.5 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white shadow-sm"
              >
                <option value="card">Card View</option>
                <option value="table">Table View</option>
              </select>
            </div>
          </div>

          {availableCourses.length === 0 ? (
            <div className="bg-white rounded-xl shadow-md p-6 sm:p-8 lg:p-12 text-center border border-gray-100">
              <svg className="w-16 h-16 sm:w-20 sm:h-20 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <p className="text-sm sm:text-base lg:text-lg text-gray-600">No courses available at the moment.</p>
            </div>
          ) : availableCoursesViewMode === 'card' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
              {availableCourses.map((course) => {
                const enrollmentCount = course.enrollment_count || 0;
                const enrollmentLimit = course.enrollment_limit || null;
                const isFull = enrollmentLimit ? enrollmentCount >= enrollmentLimit : false;

                return (
                  <div
                    key={course.id}
                    className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-xl transition-all duration-300 min-w-0 border border-gray-100 hover:border-green-200"
                  >
                    <div className="p-4 sm:p-5 lg:p-6">
                      <div className="flex items-start justify-between mb-3">
                        <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800 break-words line-clamp-2 flex-1 pr-2">
                          {course.title}
                        </h3>
                        {isFull && (
                          <span className="ml-2 px-2.5 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full flex-shrink-0">
                            Full
                          </span>
                        )}
                      </div>

                      <p className="text-xs sm:text-sm text-gray-600 mb-3 line-clamp-2">
                        {course.description || 'No description available'}
                      </p>

                      {course.trainer && (
                        <p className="text-xs text-gray-500 mb-3 truncate">Trainer: {course.trainer.name}</p>
                      )}

                      {course.category && (
                        <span className="inline-block px-2.5 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full mb-3">
                          {course.category}
                        </span>
                      )}

                      {enrollmentLimit && (
                        <p className="text-xs text-gray-600 mb-3">
                          Enrolled: {enrollmentCount}/{enrollmentLimit}
                        </p>
                      )}

                      <button
                        onClick={() => handleEnroll(course.id)}
                        disabled={isFull}
                        className={`w-full px-4 py-2.5 text-xs sm:text-sm lg:text-base rounded-lg font-medium transition-all duration-200 ${
                          isFull
                            ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                            : 'bg-gradient-to-r from-green-600 to-green-700 text-white hover:from-green-700 hover:to-green-800 shadow-md hover:shadow-lg'
                        }`}
                      >
                        {isFull ? 'Course Full' : 'Enroll Now'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Course</th>
                      <th className="px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Trainer</th>
                      <th className="px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Category</th>
                      <th className="px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Enrollment</th>
                      <th className="px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Status</th>
                      <th className="px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {availableCourses.map((course) => {
                      const enrollmentCount = course.enrollment_count || 0;
                      const enrollmentLimit = course.enrollment_limit || null;
                      const isFull = enrollmentLimit ? enrollmentCount >= enrollmentLimit : false;

                      return (
                        <tr key={course.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 text-xs sm:text-sm text-gray-900 font-medium">{course.title}</td>
                          <td className="px-4 py-3 text-xs sm:text-sm text-gray-600">
                            {course.trainer?.name || 'N/A'}
                          </td>
                          <td className="px-4 py-3">
                            {course.category && (
                              <span className="px-2.5 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                                {course.category}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs sm:text-sm text-gray-600">
                            {enrollmentLimit ? `${enrollmentCount}/${enrollmentLimit}` : 'Unlimited'}
                          </td>
                          <td className="px-4 py-3">
                            {isFull ? (
                              <span className="px-2.5 py-1 text-xs font-medium bg-red-100 text-red-800 rounded-full">Full</span>
                            ) : (
                              <span className="px-2.5 py-1 text-xs font-medium bg-green-100 text-green-800 rounded-full">Available</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              onClick={() => handleEnroll(course.id)}
                              disabled={isFull}
                              className={`px-3 py-1.5 text-xs sm:text-sm rounded-lg font-medium transition-all duration-200 ${
                                isFull
                                  ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                  : 'bg-green-600 text-white hover:bg-green-700 shadow-sm hover:shadow'
                              }`}
                            >
                              {isFull ? 'Full' : 'Enroll'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          </section>
          </div>
        </main>
      </div>
    </div>
  );
};

export default WorkerDashboard;
