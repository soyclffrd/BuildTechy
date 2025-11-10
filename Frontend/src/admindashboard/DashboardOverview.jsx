import { useState, useEffect } from 'react';
import apiService from '../services/api';

const DashboardOverview = () => {
  const [metrics, setMetrics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadMetrics();
  }, []);

  const loadMetrics = async () => {
    try {
      setIsLoading(true);
      const data = await apiService.request('/admin/metrics', {
        includeAuth: true,
      });
      setMetrics(data);
    } catch (error) {
      setError(error.message || 'Failed to load metrics');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading metrics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="p-3 bg-red-50 border-l-4 border-red-500 text-red-700 rounded">
          {error}
        </div>
      </div>
    );
  }

  if (!metrics) {
    return null;
  }

  const metricCards = [
    {
      title: 'Total Users',
      value: metrics.total_users || 0,
      icon: '👥',
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Total Workers',
      value: metrics.total_workers || 0,
      icon: '👷',
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Total Trainers',
      value: metrics.total_trainers || 0,
      icon: '👨‍🏫',
      color: 'from-purple-500 to-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      title: 'Total Courses',
      value: metrics.total_courses || 0,
      icon: '📚',
      color: 'from-indigo-500 to-indigo-600',
      bgColor: 'bg-indigo-50',
    },
    {
      title: 'Total Enrollments',
      value: metrics.total_enrollments || 0,
      icon: '📝',
      color: 'from-yellow-500 to-yellow-600',
      bgColor: 'bg-yellow-50',
    },
    {
      title: 'Total Certificates',
      value: metrics.total_certificates || 0,
      icon: '🏆',
      color: 'from-pink-500 to-pink-600',
      bgColor: 'bg-pink-50',
    },
  ];

  const alertCards = [
    {
      title: 'Pending Trainers',
      value: metrics.pending_trainers || 0,
      icon: '⏳',
      color: 'text-yellow-700',
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-300',
      description: 'Trainer accounts awaiting approval',
    },
    {
      title: 'Pending Courses',
      value: metrics.pending_courses || 0,
      icon: '📋',
      color: 'text-orange-700',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-300',
      description: 'Courses awaiting review',
    },
    {
      title: 'Pending Enrollments',
      value: metrics.pending_enrollments || 0,
      icon: '⏱️',
      color: 'text-blue-700',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-300',
      description: 'Enrollments awaiting approval',
    },
    {
      title: 'Inactive Users',
      value: metrics.inactive_users || 0,
      icon: '😴',
      color: 'text-gray-700',
      bgColor: 'bg-gray-50',
      borderColor: 'border-gray-300',
      description: 'Workers inactive for 30+ days',
    },
    {
      title: 'Low Performing Courses',
      value: metrics.low_performing_courses || 0,
      icon: '📉',
      color: 'text-red-700',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-300',
      description: 'Courses with <20% completion or <5 enrollments',
    },
  ];

  return (
    <div className="p-4 sm:p-5 md:p-6 lg:p-8">
      {/* Platform Overview Section */}
      <div className="mb-5 sm:mb-6">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-1.5">Platform Overview</h2>
        <p className="text-sm text-gray-600">Monitor key metrics and platform health</p>
      </div>

      {/* Key Metrics Grid - Responsive grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-3 sm:gap-4 mb-6 sm:mb-7">
        {metricCards.map((card, index) => (
          <div
            key={index}
            className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-5 hover:shadow-md transition-all duration-200"
          >
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-medium text-gray-600 mb-1.5">{card.title}</p>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900">{card.value.toLocaleString()}</p>
              </div>
              <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full ${card.bgColor} flex items-center justify-center text-xl sm:text-2xl flex-shrink-0 ml-3`}>
                {card.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Alerts & Warnings Section */}
      <div className="mb-6 sm:mb-7">
        <h3 className="text-lg sm:text-xl font-semibold text-gray-800 mb-3 sm:mb-4">Alerts & Warnings</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
          {alertCards.map((alert, index) => (
            <div
              key={index}
              className={`${alert.bgColor} border-l-4 ${alert.borderColor} rounded-lg p-3 sm:p-4 shadow-sm hover:shadow-md transition-shadow`}
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className={`text-xs sm:text-sm font-semibold ${alert.color} truncate pr-2`}>{alert.title}</h4>
                <span className="text-lg sm:text-xl flex-shrink-0">{alert.icon}</span>
              </div>
              <p className={`text-2xl sm:text-3xl font-bold ${alert.color} mb-1`}>{alert.value}</p>
              <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">{alert.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Course Status Summary */}
      <div className="bg-gray-50 rounded-xl shadow-sm border border-gray-100 p-4 sm:p-5 md:p-6">
        <h3 className="text-lg sm:text-xl font-semibold text-gray-800 mb-3 sm:mb-4">Course Status Summary</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="text-center p-3 sm:p-4 bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg hover:shadow-md transition-shadow">
            <p className="text-xs sm:text-sm font-medium text-yellow-700 mb-1.5">Pending</p>
            <p className="text-2xl sm:text-3xl font-bold text-yellow-800">{metrics.pending_courses || 0}</p>
          </div>
          <div className="text-center p-3 sm:p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-lg hover:shadow-md transition-shadow">
            <p className="text-xs sm:text-sm font-medium text-green-700 mb-1.5">Approved</p>
            <p className="text-2xl sm:text-3xl font-bold text-green-800">{metrics.approved_courses || 0}</p>
          </div>
          <div className="text-center p-3 sm:p-4 bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg hover:shadow-md transition-shadow">
            <p className="text-xs sm:text-sm font-medium text-gray-700 mb-1.5">Total</p>
            <p className="text-2xl sm:text-3xl font-bold text-gray-800">{metrics.total_courses || 0}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardOverview;

