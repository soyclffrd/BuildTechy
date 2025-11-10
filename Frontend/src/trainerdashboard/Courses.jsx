import { useState, useEffect } from 'react';
import apiService from '../services/api';

const Courses = () => {
  const [courses, setCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [viewingCourse, setViewingCourse] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '',
    enrollment_limit: '',
  });

  useEffect(() => {
    loadCourses();
  }, []);

  const loadCourses = async () => {
    try {
      setIsLoading(true);
      setError('');
      const data = await apiService.request('/courses', { includeAuth: true });
      
      // Filter to only show courses owned by the trainer
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      const trainerCourses = (data || []).filter(course => 
        course.trainer_id === userData.id || course.trainer?.id === userData.id
      );
      
      console.log('Loaded courses:', trainerCourses);
      setCourses(trainerCourses);
    } catch (error) {
      console.error('Error loading courses:', error);
      setError(error.message || 'Failed to load courses');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    
    try {
      if (editingCourse) {
        // Update existing course
        // Note: We only send editable fields (title, description, category, enrollment_limit)
        // Status is preserved by the backend - approved courses remain approved
        // Ensure all fields are sent, even if empty
        const updateData = {
          title: formData.title || '',
          description: formData.description || '',
          category: formData.category || '',
          enrollment_limit: formData.enrollment_limit || null,
        };
        
        console.log('Updating course:', editingCourse.id, 'with data:', updateData);
        
        const response = await apiService.request(`/courses/${editingCourse.id}`, {
          method: 'PUT',
          body: updateData,
          includeAuth: true,
        });
        
        console.log('Update response:', response);
        
        // Verify the update was successful by checking the response
        if (response && response.id) {
          console.log('Update successful, response:', response);
          
          // Update the course in the local state immediately
          setCourses(prevCourses => 
            prevCourses.map(course => 
              course.id === editingCourse.id 
                ? { ...course, ...response }
                : course
            )
          );
          
          setSuccess('Course updated successfully!');
          setShowModal(false);
          setEditingCourse(null);
          setFormData({ title: '', description: '', category: '', enrollment_limit: '' });
          
          // Also reload from server to ensure we have the latest data
          setTimeout(async () => {
            await loadCourses();
          }, 100);
          
          setTimeout(() => setSuccess(''), 3000);
        } else {
          console.error('Invalid response:', response);
          throw new Error('Update failed: Invalid response from server');
        }
      } else {
        // Create new course
        await apiService.request('/courses', {
          method: 'POST',
          body: formData,
          includeAuth: true,
        });
        setSuccess('Course created successfully!');
        setShowModal(false);
        setEditingCourse(null);
        setFormData({ title: '', description: '', category: '', enrollment_limit: '' });
        loadCourses();
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (error) {
      setError(error.message || `Failed to ${editingCourse ? 'update' : 'create'} course`);
      setTimeout(() => setError(''), 5000);
    }
  };

  const handleEdit = (course) => {
    setEditingCourse(course);
    setFormData({
      title: course.title || '',
      description: course.description || '',
      category: course.category || '',
      enrollment_limit: course.enrollment_limit || '',
    });
    setShowModal(true);
  };

  const handleView = async (course) => {
    try {
      // Fetch full course details with lessons
      const courseData = await apiService.request(`/courses/${course.id}`, {
        includeAuth: true,
      });
      setViewingCourse(courseData);
      setShowViewModal(true);
    } catch (error) {
      setError(error.message || 'Failed to load course details');
      setTimeout(() => setError(''), 5000);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingCourse(null);
    setFormData({ title: '', description: '', category: '', enrollment_limit: '' });
    setError('');
    setSuccess('');
  };

  const handleCloseViewModal = () => {
    setShowViewModal(false);
    setViewingCourse(null);
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading courses...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">My Courses</h2>
          <p className="text-sm text-gray-600 mt-1">Manage your created courses</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium shadow-md hover:shadow-lg"
        >
          + Create New Course
        </button>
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

      {courses.length === 0 ? (
        <div className="text-center py-12">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <p className="text-gray-600 mb-4">No courses created yet</p>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Create Your First Course
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {courses.map((course) => (
            <div
              key={course.id}
              className="bg-white rounded-xl shadow-md border border-gray-200 p-4 sm:p-6 hover:shadow-lg transition-all duration-200 flex flex-col"
            >
              {/* Course Header */}
              <div className="flex-1 mb-4">
                <h3 className="text-lg sm:text-xl font-semibold text-gray-800 mb-2 line-clamp-2 min-h-[3rem]">
                  {course.title}
                </h3>
                <p className="text-sm text-gray-600 line-clamp-3 mb-4 min-h-[4.5rem]">
                  {course.description || 'No description available'}
                </p>
              </div>

              {/* Badges */}
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <span className={`px-2.5 py-1 text-xs font-medium rounded-full whitespace-nowrap ${
                  (course.status || 'pending') === 'approved'
                    ? 'bg-green-100 text-green-800'
                    : (course.status || 'pending') === 'rejected'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {course.status || 'Pending'}
                </span>
                {course.category && (
                  <span className="px-2.5 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded whitespace-nowrap">
                    {course.category}
                  </span>
                )}
                {course.enrollment_limit && (
                  <span className="px-2.5 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded whitespace-nowrap">
                    Limit: {course.enrollment_limit}
                  </span>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 mt-auto">
                <button
                  onClick={() => handleEdit(course)}
                  className="flex-1 px-3 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleView(course)}
                  className="flex-1 px-3 py-2 text-sm font-medium bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  View
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Course Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-2xl font-bold text-gray-800">
                {editingCourse ? 'Edit Course' : 'Create New Course'}
              </h3>
              <button
                onClick={handleCloseModal}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Course Title</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows="4"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                <input
                  type="text"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Enrollment Limit (optional)</label>
                <input
                  type="number"
                  name="enrollment_limit"
                  value={formData.enrollment_limit}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium"
                >
                  {editingCourse ? 'Update Course' : 'Create Course'}
                </button>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Course Details Modal */}
      {showViewModal && viewingCourse && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-2xl font-bold text-gray-800">Course Details</h3>
              <button
                onClick={handleCloseViewModal}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">Title</label>
                <p className="text-base text-gray-900 font-semibold">{viewingCourse.title || 'N/A'}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">Description</label>
                <p className="text-base text-gray-900 whitespace-pre-wrap">{viewingCourse.description || 'No description available'}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Category</label>
                  <p className="text-base text-gray-900">{viewingCourse.category || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Enrollment Limit</label>
                  <p className="text-base text-gray-900">{viewingCourse.enrollment_limit ? `${viewingCourse.enrollment_limit} students` : 'Unlimited'}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Status</label>
                  <span className={`inline-block px-3 py-1 text-sm font-medium rounded-full ${
                    (viewingCourse.status || 'pending') === 'approved'
                      ? 'bg-green-100 text-green-800'
                      : (viewingCourse.status || 'pending') === 'rejected'
                      ? 'bg-red-100 text-red-800'
                      : 'bg-yellow-100 text-yellow-800'
                  }`}>
                    {viewingCourse.status || 'Pending'}
                  </span>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Lessons</label>
                  <p className="text-base text-gray-900">{viewingCourse.lessons?.length || 0} lesson(s)</p>
                </div>
              </div>

              {viewingCourse.lessons && viewingCourse.lessons.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-2">Lessons</label>
                  <div className="bg-gray-50 rounded-lg p-4 max-h-60 overflow-y-auto">
                    <ul className="space-y-2">
                      {viewingCourse.lessons.map((lesson, index) => (
                        <li key={lesson.id} className="flex items-start gap-2 text-sm text-gray-700">
                          <span className="font-medium text-blue-600">{index + 1}.</span>
                          <span>{lesson.title}</span>
                          {lesson.duration && (
                            <span className="text-gray-500 ml-auto">({lesson.duration} min)</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              <div className="pt-4 border-t">
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      handleCloseViewModal();
                      handleEdit(viewingCourse);
                    }}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Edit Course
                  </button>
                  <button
                    onClick={handleCloseViewModal}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Courses;

