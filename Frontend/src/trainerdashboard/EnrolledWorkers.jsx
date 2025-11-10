import { useState, useEffect, useMemo } from 'react';
import apiService from '../services/api';

const EnrolledWorkers = () => {
  const [enrollments, setEnrollments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadEnrollments();
  }, []);

  const loadEnrollments = async () => {
    try {
      setIsLoading(true);
      const data = await apiService.request('/enrollments', { includeAuth: true });
      setEnrollments(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error loading enrollments:', error);
      setEnrollments([]);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredEnrollments = useMemo(() => {
    const searchLower = searchQuery.trim().toLowerCase();
    if (!searchLower) {
      return enrollments;
    }

    return enrollments.filter((enrollment) => {
      const workerName = enrollment.worker?.name || '';
      const courseTitle = enrollment.course?.title || '';

      return (
        workerName.toLowerCase().includes(searchLower) ||
        courseTitle.toLowerCase().includes(searchLower)
      );
    });
  }, [enrollments, searchQuery]);

  const getProgressColor = (value) => {
    if (value >= 80) return 'bg-green-500';
    if (value >= 50) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const formatDate = (value) => {
    if (!value) return '-';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '-';
    return date.toLocaleDateString();
  };

  const formatRelativeTime = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';

    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes === 1 ? '' : 's'} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays === 1 ? '' : 's'} ago`;

    return date.toLocaleDateString();
  };

  const formatActivityLabel = (enrollment) => {
    const workerName = enrollment.worker?.name || 'Worker';
    const courseTitle = enrollment.course?.title || 'course';
    const progress = Math.round(Number(enrollment.progress_percentage ?? 0));
    const description = enrollment.last_activity_description || 'updated their progress';

    return `${workerName} ${description} in "${courseTitle}" (${progress}% complete)`;
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading enrolled workers...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Enrolled Workers</h2>
          <p className="text-sm text-gray-600 mt-1">
            Track learner progress across your courses in real time
          </p>
        </div>
        <div className="relative w-full sm:w-auto">
          <input
            type="text"
            placeholder="Search by worker or course..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full sm:w-64 px-4 py-2 pl-10 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          />
          <svg
            className="absolute left-3 top-2.5 w-5 h-5 text-gray-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      {filteredEnrollments.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <p className="text-gray-600">
            {searchQuery ? 'No workers found matching your search.' : 'No workers enrolled yet.'}
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Worker
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Course
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Progress
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Last Activity
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Completion Date
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredEnrollments.map((enrollment) => {
                  const progress = Math.round(Number(enrollment.progress_percentage ?? 0));
                  return (
                    <tr key={enrollment.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        <div className="flex flex-col">
                          <span>{enrollment.worker?.name || 'Unknown'}</span>
                          <span className="text-xs text-gray-500">{enrollment.worker?.email || ''}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        <div className="flex flex-col">
                          <span>{enrollment.course?.title || 'Unknown Course'}</span>
                          <span className="text-xs text-gray-500 capitalize">
                            {enrollment.course?.status || 'pending'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-[120px]">
                            <div
                              className={`h-2 rounded-full ${getProgressColor(progress)}`}
                              style={{ width: `${Math.min(progress, 100)}%` }}
                            />
                          </div>
                          <span className="text-sm text-gray-700 font-medium min-w-[3rem] text-right">
                            {progress}%
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                          {enrollment.completed_lessons}/{enrollment.total_lessons} lessons complete
                        </p>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        <p>{formatActivityLabel(enrollment)}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {formatRelativeTime(enrollment.last_activity_at)}
                        </p>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {formatDate(enrollment.completed_at)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default EnrolledWorkers;

