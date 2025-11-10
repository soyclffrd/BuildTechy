import { useState, useEffect } from 'react';
import apiService from '../services/api';

const Reports = () => {
  const [analytics, setAnalytics] = useState({
    averageCompletionRate: 0,
    topRatedCourses: [],
    totalEnrollments: 0,
    averageScore: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setIsLoading(true);
      
      // Fetch courses and enrollments
      const [courses, enrollments] = await Promise.all([
        apiService.request('/courses', { includeAuth: true }).catch(() => []),
        apiService.request('/enrollments', { includeAuth: true }).catch(() => []),
      ]);

      // Calculate analytics (mock calculations)
      const totalEnrollments = enrollments.length || 0;
      const averageCompletionRate = 75; // Mock
      const averageScore = 82; // Mock
      const topRatedCourses = (courses || []).slice(0, 5).map(course => ({
        ...course,
        rating: (Math.random() * 2 + 3).toFixed(1), // Mock rating 3-5
        enrollments: Math.floor(Math.random() * 50) + 10,
      })).sort((a, b) => parseFloat(b.rating) - parseFloat(a.rating));

      setAnalytics({
        averageCompletionRate,
        topRatedCourses,
        totalEnrollments,
        averageScore,
      });
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownloadReport = () => {
    // Mock PDF download
    alert('PDF report download functionality would be implemented here');
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading reports...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Reports & Analytics</h2>
          <p className="text-sm text-gray-600 mt-1">View performance metrics and analytics</p>
        </div>
        <button
          onClick={handleDownloadReport}
          className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium shadow-md hover:shadow-lg flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Download Report (PDF)
        </button>
      </div>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Average Completion Rate</p>
              <p className="text-3xl font-bold text-blue-600">{analytics.averageCompletionRate}%</p>
            </div>
            <div className="w-14 h-14 bg-blue-50 rounded-lg flex items-center justify-center text-2xl">
              📊
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Average Assessment Score</p>
              <p className="text-3xl font-bold text-green-600">{analytics.averageScore}%</p>
            </div>
            <div className="w-14 h-14 bg-green-50 rounded-lg flex items-center justify-center text-2xl">
              ⭐
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Enrollments</p>
              <p className="text-3xl font-bold text-purple-600">{analytics.totalEnrollments}</p>
            </div>
            <div className="w-14 h-14 bg-purple-50 rounded-lg flex items-center justify-center text-2xl">
              👥
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Active Courses</p>
              <p className="text-3xl font-bold text-orange-600">{analytics.topRatedCourses.length}</p>
            </div>
            <div className="w-14 h-14 bg-orange-50 rounded-lg flex items-center justify-center text-2xl">
              📚
            </div>
          </div>
        </div>
      </div>

      {/* Top Rated Courses */}
      <div className="bg-white rounded-xl shadow-md border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800">Top Rated Courses</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Course Title
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Rating
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Enrollments
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {analytics.topRatedCourses.length === 0 ? (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-gray-500">
                    No courses available
                  </td>
                </tr>
              ) : (
                analytics.topRatedCourses.map((course) => (
                  <tr key={course.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{course.title}</td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex items-center gap-1">
                        <span className="text-yellow-500">⭐</span>
                        <span className="text-gray-900 font-medium">{course.rating}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{course.enrollments}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                        (course.status || 'pending') === 'approved'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {course.status || 'Pending'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Reports;

