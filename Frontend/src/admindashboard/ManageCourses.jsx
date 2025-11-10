import { useState, useEffect } from 'react';
import apiService from '../services/api';

const ManageCourses = () => {
  const [courses, setCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [reviewingCourse, setReviewingCourse] = useState(null);
  const [courseDetails, setCourseDetails] = useState(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all'); // 'all', 'pending', 'approved', 'rejected'
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      setIsLoading(true);
      const data = await apiService.request('/courses', {
        includeAuth: true,
      });
      setCourses(data || []);
    } catch (error) {
      setError(error.message || 'Failed to load courses');
    } finally {
      setIsLoading(false);
    }
  };

  const loadCourseDetails = async (courseId) => {
    try {
      setIsLoadingDetails(true);
      const [courseData, lessonsData] = await Promise.all([
        apiService.request(`/courses/${courseId}`, {
          includeAuth: true,
        }).catch(() => null),
        apiService.request(`/courses/${courseId}/lessons`, {
          includeAuth: true,
        }).catch(() => null),
      ]);
      
      setCourseDetails({
        course: courseData || lessonsData?.course,
        lessons: lessonsData?.lessons || [],
      });
    } catch (error) {
      setError(error.message || 'Failed to load course details');
    } finally {
      setIsLoadingDetails(false);
    }
  };

  const handleReview = async (course) => {
    setReviewingCourse(course);
    await loadCourseDetails(course.id);
  };

  const handleApprove = async (courseId) => {
    try {
      setError('');
      setSuccess('');
      await apiService.request(`/courses/${courseId}/approve`, {
        method: 'POST',
        includeAuth: true,
      });
      setSuccess('Course approved successfully!');
      setReviewingCourse(null);
      setCourseDetails(null);
      loadCourses();
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError(error.message || 'Failed to approve course');
      setTimeout(() => setError(''), 5000);
    }
  };

  const handleReject = async (courseId) => {
    if (!window.confirm('Are you sure you want to reject this course?')) {
      return;
    }

    try {
      setError('');
      setSuccess('');
      await apiService.request(`/courses/${courseId}/reject`, {
        method: 'POST',
        includeAuth: true,
      });
      setSuccess('Course rejected successfully!');
      setReviewingCourse(null);
      setCourseDetails(null);
      loadCourses();
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError(error.message || 'Failed to reject course');
      setTimeout(() => setError(''), 5000);
    }
  };

  const handleDelete = async (courseId) => {
    if (!window.confirm('Are you sure you want to delete this course? This action cannot be undone.')) {
      return;
    }

    try {
      setError('');
      setSuccess('');
      await apiService.request(`/courses/${courseId}`, {
        method: 'DELETE',
        includeAuth: true,
      });
      setSuccess('Course deleted successfully!');
      loadCourses();
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError(error.message || 'Failed to delete course');
      setTimeout(() => setError(''), 5000);
    }
  };

  const filteredCourses = courses.map(course => ({
    ...course,
    status: course.status || 'pending' // Ensure all courses without status are marked as pending
  })).filter(course => {
    const matchesStatus = filterStatus === 'all' || course.status === filterStatus;
    const matchesSearch = searchQuery === '' || 
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (course.trainer?.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (course.category || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  // Pagination
  const totalPages = Math.ceil(filteredCourses.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedCourses = filteredCourses.slice(startIndex, startIndex + itemsPerPage);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus, searchQuery]);

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading courses...</p>
      </div>
    );
  }

    return (
      <div className="p-4 sm:p-5 md:p-6 lg:p-8">
      <div className="flex flex-col gap-4 mb-5 sm:mb-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1 sm:mb-2">
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-gray-800">Manage Courses</h2>
              <span className="px-3 py-1 bg-gradient-to-r from-red-600 to-pink-600 text-white text-xs sm:text-sm font-semibold rounded-full shadow-md">
                Total: {courses.length}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-gray-600">Review, approve, and manage courses uploaded by trainers</p>
          </div>
        </div>
        
        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="Search by title, trainer, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-2 pl-10 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 bg-white"
            />
            <svg className="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 bg-white shadow-sm"
          >
            <option value="all">All Courses</option>
            <option value="pending">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border-l-4 border-red-500 text-red-700 rounded">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 p-3 bg-green-50 border-l-4 border-green-500 text-green-700 rounded">
          {success}
        </div>
      )}

      {filteredCourses.length === 0 ? (
        <div className="text-center py-12">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <p className="text-gray-600">{searchQuery ? 'No courses found matching your search.' : 'No courses found.'}</p>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto bg-white rounded-lg shadow-md">
            <table className="w-full">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                <tr>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Title</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Trainer</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Category</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Status</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Enrollment</th>
                  <th className="px-3 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {paginatedCourses.map((course) => {
                const enrollmentCount = course.enrollment_count || 0;
                const enrollmentLimit = course.enrollment_limit || null;
                const status = course.status || 'pending'; // Default to pending for new courses

                return (
                  <tr key={course.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-3 sm:px-4 py-3 text-sm text-gray-900 font-medium">{course.title}</td>
                    <td className="px-3 sm:px-4 py-3 text-sm text-gray-600">{course.trainer?.name || 'N/A'}</td>
                    <td className="px-3 sm:px-4 py-3">
                      {course.category && (
                        <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                          {course.category}
                        </span>
                      )}
                    </td>
                    <td className="px-3 sm:px-4 py-3">
                      <span className={`px-2.5 py-1 text-xs font-medium rounded-full ${
                        status === 'approved'
                          ? 'bg-green-100 text-green-800'
                          : status === 'rejected'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {status}
                      </span>
                    </td>
                    <td className="px-3 sm:px-4 py-3 text-sm text-gray-600">
                      {enrollmentLimit ? `${enrollmentCount}/${enrollmentLimit}` : enrollmentCount > 0 ? `${enrollmentCount}` : '0'}
                    </td>
                    <td className="px-3 sm:px-4 py-3">
                      <div className="flex flex-wrap gap-1 sm:gap-2">
                        {/* Review Button - Always visible */}
                        <button
                          onClick={() => handleReview(course)}
                          className="px-3 py-1.5 text-xs sm:text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                          title="Review course details"
                        >
                          Review
                        </button>
                        {/* Approve button - Show for courses that are NOT approved (pending or rejected) */}
                        {status !== 'approved' && (
                          <button
                            onClick={() => handleApprove(course.id)}
                            className="px-3 py-1.5 text-xs sm:text-sm bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 transition-all duration-200 font-medium shadow-sm hover:shadow-md"
                            title={status === 'rejected' ? 'Approve this rejected course' : 'Approve this pending course'}
                          >
                            ✓ Approve
                          </button>
                        )}
                        {/* Reject button - Show for courses that are NOT rejected (pending or approved) */}
                        {status !== 'rejected' && (
                          <button
                            onClick={() => handleReject(course.id)}
                            className="px-3 py-1.5 text-xs sm:text-sm bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors font-medium"
                            title={status === 'approved' ? 'Reject this approved course' : 'Reject this pending course'}
                          >
                            ✗ Reject
                          </button>
                        )}
                        {/* Delete button - Always visible */}
                        <button
                          onClick={() => handleDelete(course.id)}
                          className="px-3 py-1.5 text-xs sm:text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                          title="Delete this course"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-4 px-2">
            <div className="text-sm text-gray-600">
              Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, filteredCourses.length)} of {filteredCourses.length} courses
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Previous
              </button>
              <div className="flex gap-1">
                {[...Array(totalPages)].map((_, i) => {
                  const page = i + 1;
                  if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                    return (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`px-3 py-2 text-sm rounded-lg transition-colors ${
                          currentPage === page
                            ? 'bg-gradient-to-r from-red-600 to-pink-600 text-white'
                            : 'border border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        {page}
                      </button>
                    );
                  } else if (page === currentPage - 2 || page === currentPage + 2) {
                    return <span key={page} className="px-2 py-2 text-sm text-gray-400">...</span>;
                  }
                  return null;
                })}
              </div>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </>
      )}

      {/* Review Modal */}
      {reviewingCourse && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full p-6 max-h-[90vh] overflow-y-auto my-4">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-2xl font-bold text-gray-800 mb-2">Review Course</h3>
                <p className="text-sm text-gray-600">Review course details before approval</p>
              </div>
              <button
                onClick={() => {
                  setReviewingCourse(null);
                  setCourseDetails(null);
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {isLoadingDetails ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Loading course details...</p>
              </div>
            ) : courseDetails ? (
              <div className="space-y-6">
                {/* Course Information */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-gray-800 mb-3">Course Information</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Title</p>
                      <p className="text-base text-gray-900 mt-1">{courseDetails.course?.title || reviewingCourse.title}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Trainer</p>
                      <p className="text-base text-gray-900 mt-1">
                        {courseDetails.course?.trainer?.name || reviewingCourse.trainer?.name || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Category</p>
                      <p className="text-base text-gray-900 mt-1">
                        {courseDetails.course?.category || reviewingCourse.category || 'N/A'}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-600">Status</p>
                      <span className={`inline-block mt-1 px-2.5 py-1 text-xs font-medium rounded-full ${
                        (courseDetails.course?.status || reviewingCourse.status || 'pending') === 'approved'
                          ? 'bg-green-100 text-green-800'
                          : (courseDetails.course?.status || reviewingCourse.status || 'pending') === 'rejected'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {courseDetails.course?.status || reviewingCourse.status || 'pending'}
                      </span>
                    </div>
                    {reviewingCourse.enrollment_limit && (
                      <div>
                        <p className="text-sm font-medium text-gray-600">Enrollment Limit</p>
                        <p className="text-base text-gray-900 mt-1">
                          {reviewingCourse.enrollment_count || 0}/{reviewingCourse.enrollment_limit}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Description */}
                {courseDetails.course?.description && (
                  <div>
                    <h4 className="text-lg font-semibold text-gray-800 mb-3">Description</h4>
                    <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-4 whitespace-pre-wrap">
                      {courseDetails.course.description}
                    </p>
                  </div>
                )}

                {/* Lessons */}
                <div>
                  <h4 className="text-lg font-semibold text-gray-800 mb-3">
                    Lessons ({courseDetails.lessons?.length || 0})
                  </h4>
                  {courseDetails.lessons && courseDetails.lessons.length > 0 ? (
                    <div className="space-y-2">
                      {courseDetails.lessons.map((lesson, index) => (
                        <div key={lesson.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                          <div className="flex items-start gap-3">
                            <span className="flex-shrink-0 w-8 h-8 bg-red-600 text-white rounded-full flex items-center justify-center text-sm font-semibold">
                              {lesson.order || index + 1}
                            </span>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-gray-900">{lesson.title}</p>
                              {lesson.duration && (
                                <p className="text-xs text-gray-500 mt-1">Duration: {lesson.duration} minutes</p>
                              )}
                              {lesson.content && (
                                <p className="text-xs text-gray-600 mt-2 line-clamp-2">{lesson.content}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <p className="text-sm text-yellow-800">No lessons available for this course yet.</p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-200">
                  {/* Approve button - Show for courses that are NOT approved */}
                  {(() => {
                    const currentStatus = (courseDetails.course?.status || reviewingCourse?.status || 'pending').toLowerCase().trim();
                    return currentStatus !== 'approved';
                  })() && (
                    <button
                      onClick={() => handleApprove(reviewingCourse.id)}
                      className="flex-1 px-6 py-3 bg-gradient-to-r from-green-600 to-green-700 text-white rounded-lg hover:from-green-700 hover:to-green-800 transition-all duration-200 font-medium shadow-md hover:shadow-lg"
                    >
                      ✓ Approve Course
                    </button>
                  )}
                  {/* Reject button - Show for courses that are NOT rejected */}
                  {(() => {
                    const currentStatus = (courseDetails.course?.status || reviewingCourse?.status || 'pending').toLowerCase().trim();
                    return currentStatus !== 'rejected';
                  })() && (
                    <button
                      onClick={() => handleReject(reviewingCourse.id)}
                      className="flex-1 px-6 py-3 bg-gradient-to-r from-yellow-600 to-yellow-700 text-white rounded-lg hover:from-yellow-700 hover:to-yellow-800 transition-all duration-200 font-medium shadow-md hover:shadow-lg"
                    >
                      ✗ Reject Course
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setReviewingCourse(null);
                      setCourseDetails(null);
                    }}
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-600">Failed to load course details</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageCourses;
