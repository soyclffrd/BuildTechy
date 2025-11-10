import { useState, useEffect, useMemo } from 'react';
import apiService from '../services/api';

const DashboardOverview = () => {
  const [stats, setStats] = useState({
    totalCourses: 0,
    pendingApprovals: 0,
    activeLearners: 0,
    averageRating: 4.5,
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);

      const [coursesResponse, enrollmentsResponse] = await Promise.all([
        apiService.request('/courses', { includeAuth: true }).catch(() => []),
        apiService.request('/enrollments', { includeAuth: true }).catch(() => []),
      ]);

      const courses = Array.isArray(coursesResponse) ? coursesResponse : [];
      const enrollments = Array.isArray(enrollmentsResponse) ? enrollmentsResponse : [];

      const totalCourses = courses.length;
      const pendingApprovals = courses.filter(
        (course) => (course.status || 'pending').toLowerCase() === 'pending'
      ).length;

      const uniqueLearners = new Set(
        enrollments.map((enrollment) => enrollment.worker?.id || enrollment.worker_id)
      );

      setStats((prev) => ({
        ...prev,
        totalCourses,
        pendingApprovals,
        activeLearners: uniqueLearners.size,
      }));

      const activityEntries = enrollments
        .filter((enrollment) => enrollment.last_activity_at)
        .map((enrollment) => {
          const workerName = enrollment.worker?.name || 'Worker';
          const courseTitle = enrollment.course?.title || 'course';
          const progress = Math.round(Number(enrollment.progress_percentage ?? 0));
          const description = enrollment.last_activity_description || 'updated their progress';
          return {
            id: `enrollment-${enrollment.id}`,
            message: `${workerName} ${description} in "${courseTitle}" (${progress}% complete)`,
            timestamp: enrollment.last_activity_at,
          };
        })
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, 6)
        .map((entry) => ({
          ...entry,
          time: formatRelativeTime(entry.timestamp),
        }));

      setRecentActivity(activityEntries);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const statCards = useMemo(
    () => [
      {
        title: 'Total Courses Created',
        value: stats.totalCourses,
        icon: '📚',
        color: 'from-blue-500 to-blue-600',
        bgColor: 'bg-blue-50',
      },
      {
        title: 'Pending Approvals',
        value: stats.pendingApprovals,
        icon: '⏳',
        color: 'from-yellow-500 to-yellow-600',
        bgColor: 'bg-yellow-50',
      },
      {
        title: 'Active Learners',
        value: stats.activeLearners,
        icon: '👥',
        color: 'from-green-500 to-green-600',
        bgColor: 'bg-green-50',
      },
      {
        title: 'Average Course Rating',
        value: stats.averageRating.toFixed(1),
        icon: '⭐',
        color: 'from-purple-500 to-purple-600',
        bgColor: 'bg-purple-50',
      },
    ],
    [stats]
  );

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
        {statCards.map((card, index) => (
          <div
            key={index}
            className="bg-white rounded-xl shadow-md border border-gray-200 p-6 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">{card.title}</p>
                <p className={`text-3xl font-bold bg-gradient-to-r ${card.color} bg-clip-text text-transparent`}>
                  {card.value}
                </p>
              </div>
              <div className={`w-14 h-14 ${card.bgColor} rounded-lg flex items-center justify-center text-2xl`}>
                {card.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-md border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800">Recent Activity</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Activity
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Time
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {recentActivity.length === 0 ? (
                <tr>
                  <td colSpan="2" className="px-6 py-8 text-center text-gray-500">
                    No recent activity
                  </td>
                </tr>
              ) : (
                recentActivity.map((activity) => (
                  <tr key={activity.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm text-gray-900">{activity.message}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{activity.time}</td>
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

const formatRelativeTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();

  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) return 'Just now';

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;

  return date.toLocaleDateString();
};

export default DashboardOverview;

