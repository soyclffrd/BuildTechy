import { useState, useEffect } from 'react';
import apiService from '../services/api';

// PDF Export function
const exportToPDF = (data, title) => {
  // Create a simple HTML table for PDF
  let htmlContent = `
    <html>
      <head>
        <title>${title}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { color: #333; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #f2f2f2; font-weight: bold; }
          tr:nth-child(even) { background-color: #f9f9f9; }
        </style>
      </head>
      <body>
        <h1>${title}</h1>
        <p>Generated on: ${new Date().toLocaleString()}</p>
  `;

  if (data.length === 0) {
    htmlContent += '<p>No data available.</p>';
  } else {
    htmlContent += '<table>';
    // Get headers from first object
    const headers = Object.keys(data[0]);
    htmlContent += '<thead><tr>';
    headers.forEach(header => {
      htmlContent += `<th>${header.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</th>`;
    });
    htmlContent += '</tr></thead><tbody>';
    
    data.forEach(row => {
      htmlContent += '<tr>';
      headers.forEach(header => {
        htmlContent += `<td>${row[header] || 'N/A'}</td>`;
      });
      htmlContent += '</tr>';
    });
    htmlContent += '</tbody></table>';
  }

  htmlContent += '</body></html>';

  // Create blob and download
  const blob = new Blob([htmlContent], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const ReportsCertificates = () => {
  const [activities, setActivities] = useState([]);
  const [performance, setPerformance] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('activities'); // 'activities', 'performance', 'certificates'

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [activitiesData, performanceData, certificatesData] = await Promise.all([
        apiService.request('/reports/activities', { includeAuth: true }).catch(() => []),
        apiService.request('/reports/performance', { includeAuth: true }).catch(() => []),
        apiService.request('/certificates', { includeAuth: true }).catch(() => []),
      ]);

      setActivities(activitiesData || []);
      setPerformance(performanceData || []);
      setCertificates(certificatesData || []);
    } catch (error) {
      setError(error.message || 'Failed to load reports');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading reports...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-5 md:p-6 lg:p-8">
      <div className="mb-5 sm:mb-6">
        <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-800 mb-1 sm:mb-2">Reports & Certificates</h2>
        <p className="text-xs sm:text-sm text-gray-600">View activity reports, performance metrics, and manage certificates</p>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 rounded">
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6 bg-gray-50 rounded-lg p-1">
        <div className="flex flex-wrap gap-1">
          <button
            onClick={() => setActiveTab('activities')}
            className={`flex-1 min-w-[100px] px-4 py-2 text-sm font-medium rounded transition-colors ${
              activeTab === 'activities'
                ? 'bg-gradient-to-r from-red-600 to-pink-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Activities
          </button>
          <button
            onClick={() => setActiveTab('performance')}
            className={`flex-1 min-w-[100px] px-4 py-2 text-sm font-medium rounded transition-colors ${
              activeTab === 'performance'
                ? 'bg-gradient-to-r from-red-600 to-pink-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Performance
          </button>
          <button
            onClick={() => setActiveTab('certificates')}
            className={`flex-1 min-w-[100px] px-4 py-2 text-sm font-medium rounded transition-colors ${
              activeTab === 'certificates'
                ? 'bg-gradient-to-r from-red-600 to-pink-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Certificates
          </button>
        </div>
      </div>

      {/* Activities Report */}
      {activeTab === 'activities' && (
        <div>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Activity Report</h3>
            <button
              onClick={() => exportToPDF(activities, 'Activity Report')}
              className="px-4 py-2 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-lg hover:from-red-700 hover:to-pink-700 transition-all duration-200 shadow-md hover:shadow-lg font-medium text-sm"
            >
              📄 Export PDF
            </button>
          </div>
          {activities.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600">No activities found</p>
            </div>
          ) : (
            <div className="overflow-x-auto bg-white rounded-lg shadow-md">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                  <tr>
                    <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Worker</th>
                    <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Course</th>
                    <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Last Activity</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {activities.map((activity, index) => (
                    <tr key={index} className="hover:bg-gray-50 transition-colors">
                      <td className="px-3 sm:px-4 py-3 text-sm text-gray-900 font-medium">{activity.worker}</td>
                      <td className="px-3 sm:px-4 py-3 text-sm text-gray-600 break-words">{activity.course}</td>
                      <td className="px-3 sm:px-4 py-3 text-sm text-gray-600">{activity.last_activity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Performance Report */}
      {activeTab === 'performance' && (
        <div>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Performance Report</h3>
            <button
              onClick={() => exportToPDF(performance, 'Performance Report')}
              className="px-4 py-2 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-lg hover:from-red-700 hover:to-pink-700 transition-all duration-200 shadow-md hover:shadow-lg font-medium text-sm"
            >
              📄 Export PDF
            </button>
          </div>
          {performance.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-600">No performance data found</p>
            </div>
          ) : (
            <div className="overflow-x-auto bg-white rounded-lg shadow-md">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                  <tr>
                    <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Worker</th>
                    <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Completed Courses</th>
                    <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Average Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {performance.map((perf, index) => (
                    <tr key={index} className="hover:bg-gray-50 transition-colors">
                      <td className="px-3 sm:px-4 py-3 text-sm text-gray-900 font-medium">{perf.worker}</td>
                      <td className="px-3 sm:px-4 py-3 text-sm text-gray-600">{perf.completed_courses}</td>
                      <td className="px-3 sm:px-4 py-3 text-sm text-gray-600">
                        <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                          perf.average_score >= 80
                            ? 'bg-green-100 text-green-800'
                            : perf.average_score >= 70
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {perf.average_score}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Certificates */}
      {activeTab === 'certificates' && (
        <div>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
            <h3 className="text-lg font-semibold text-gray-800">Certificates</h3>
            <button
              onClick={() => {
                const certData = certificates.map(cert => ({
                  Worker: typeof cert.worker === 'object' ? cert.worker.name : cert.worker,
                  Course: typeof cert.course === 'object' ? cert.course.title : cert.course,
                  'Issued At': cert.issued_at
                    ? new Date(cert.issued_at).toLocaleDateString()
                    : cert.created_at
                    ? new Date(cert.created_at).toLocaleDateString()
                    : 'N/A',
                }));
                exportToPDF(certData, 'Certificates Report');
              }}
              className="px-4 py-2 bg-gradient-to-r from-red-600 to-pink-600 text-white rounded-lg hover:from-red-700 hover:to-pink-700 transition-all duration-200 shadow-md hover:shadow-lg font-medium text-sm"
            >
              📄 Export PDF
            </button>
          </div>
          {certificates.length === 0 ? (
            <div className="text-center py-12">
              <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-gray-600">No certificates found</p>
            </div>
          ) : (
            <div className="overflow-x-auto bg-white rounded-lg shadow-md">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                  <tr>
                    <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Worker</th>
                    <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Course</th>
                    <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Issued At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {certificates.map((certificate) => (
                    <tr key={certificate.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-3 sm:px-4 py-3 text-sm text-gray-900 font-medium">
                        {typeof certificate.worker === 'object' ? certificate.worker.name : certificate.worker}
                      </td>
                      <td className="px-3 sm:px-4 py-3 text-sm text-gray-600 break-words">
                        {typeof certificate.course === 'object' ? certificate.course.title : certificate.course}
                      </td>
                      <td className="px-3 sm:px-4 py-3 text-sm text-gray-600">
                        {certificate.issued_at
                          ? new Date(certificate.issued_at).toLocaleDateString()
                          : certificate.created_at
                          ? new Date(certificate.created_at).toLocaleDateString()
                          : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ReportsCertificates;

