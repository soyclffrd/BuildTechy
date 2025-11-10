import { useState, useEffect, useRef } from 'react';
import apiService from '../services/api';

const Lessons = () => {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    duration: '',
    order: '',
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef(null);
  const dropZoneRef = useRef(null);

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    if (selectedCourse) {
      loadLessons(selectedCourse);
    } else {
      setLessons([]);
    }
  }, [selectedCourse]);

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
      
      setCourses(trainerCourses);
      if (trainerCourses.length > 0) {
        setSelectedCourse(trainerCourses[0].id);
      } else {
        setSelectedCourse(null);
        setError('You don\'t have any courses yet. Please create a course first.');
      }
    } catch (error) {
      console.error('Error loading courses:', error);
      setError(error.message || 'Failed to load courses');
    } finally {
      setIsLoading(false);
    }
  };

  const loadLessons = async (courseId) => {
    try {
      setError('');
      const data = await apiService.request(`/courses/${courseId}/lessons`, { includeAuth: true });
      setLessons(data?.lessons || []);
    } catch (error) {
      console.error('Error loading lessons:', error);
      setLessons([]);
      setError(error.message || 'Failed to load lessons for this course');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      validateAndSetFile(file);
    }
  };

  const validateAndSetFile = (file) => {
    setFileError('');
    
    // Check file type
    const validTypes = ['application/pdf', 'video/mp4', 'video/mpeg', 'video/quicktime'];
    const validExtensions = ['.pdf', '.mp4', '.mpeg', '.mov'];
    const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
    
    if (!validTypes.includes(file.type) && !validExtensions.includes(fileExtension)) {
      setFileError('Please upload a PDF or MP4 video file');
      return;
    }

    // Check file size (max 100MB)
    const maxSize = 100 * 1024 * 1024; // 100MB in bytes
    if (file.size > maxSize) {
      setFileError('File size must be less than 100MB');
      return;
    }

    setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const file = e.dataTransfer.files?.[0];
    if (file) {
      validateAndSetFile(file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleFileClick = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    fileInputRef.current?.click();
  };

  const removeFile = () => {
    setSelectedFile(null);
    setFileError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate course selection
    if (!selectedCourse) {
      setError('Please select a course first');
      setTimeout(() => setError(''), 5000);
      return;
    }
    
    // Validate required fields
    if (!formData.title || !formData.title.trim()) {
      setError('Lesson title is required');
      setTimeout(() => setError(''), 5000);
      return;
    }
    
    setIsUploading(true);
    setError('');
    setSuccess('');
    // Don't clear fileError here - only clear it on successful submission
    // This preserves file validation errors if they exist
    
    try {
      if (editingLesson) {
        // Update existing lesson
        // Use POST with _method=PUT for FormData (Laravel method spoofing)
        const formDataToSend = new FormData();
        formDataToSend.append('_method', 'PUT');
        formDataToSend.append('title', formData.title || '');
        formDataToSend.append('content', formData.content || '');
        // Always send duration - empty string means unlimited (will be converted to null on backend)
        formDataToSend.append('duration', formData.duration === '' || formData.duration === null ? '' : formData.duration);
        formDataToSend.append('order', formData.order || '');
        
        if (selectedFile) {
          formDataToSend.append('file', selectedFile);
        }

        console.log('Updating lesson:', editingLesson.id, 'with data:', {
          title: formData.title,
          content: formData.content,
          duration: formData.duration,
          order: formData.order,
          hasFile: !!selectedFile
        });
        
        const response = await apiService.request(`/lessons/${editingLesson.id}`, {
          method: 'POST',
          body: formDataToSend,
          includeAuth: true,
          isFormData: true,
        });
        
        console.log('Lesson update response:', response);
        
        if (response && response.id) {
          setSuccess('Lesson updated successfully!');
          
          // Only clear file after successful submission
          setShowModal(false);
          setEditingLesson(null);
          setFormData({ title: '', content: '', duration: '', order: '' });
          setSelectedFile(null);
          setFileError('');
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
          
          // Reload lessons to show updated data
          await loadLessons(selectedCourse);
          setTimeout(() => setSuccess(''), 3000);
        } else {
          throw new Error('Update failed: Invalid response from server');
        }
      } else {
        // Create new lesson
        const formDataToSend = new FormData();
        formDataToSend.append('title', formData.title);
        formDataToSend.append('content', formData.content);
        formDataToSend.append('course_id', selectedCourse);
        
        if (formData.duration) {
          formDataToSend.append('duration', formData.duration);
        }
        if (formData.order) {
          formDataToSend.append('order', formData.order);
        }
        if (selectedFile) {
          formDataToSend.append('file', selectedFile);
        }

        await apiService.request(`/lessons`, {
          method: 'POST',
          body: formDataToSend,
          includeAuth: true,
          isFormData: true,
        });
        
        setSuccess('Lesson created successfully!');
        
        // Only clear file after successful submission
        setShowModal(false);
        setEditingLesson(null);
        setFormData({ title: '', content: '', duration: '', order: '' });
        setSelectedFile(null);
        setFileError('');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        
        loadLessons(selectedCourse);
        setTimeout(() => setSuccess(''), 3000);
      }
    } catch (error) {
      console.error('Error saving lesson:', error);
      // Don't clear the file on error - preserve it so user can retry
      const errorMessage = error.message || 'Failed to save lesson';
      setFileError(errorMessage);
      setError(errorMessage);
      // Keep the file and form data so user can fix and retry
      // DO NOT clear selectedFile here - preserve it
    } finally {
      setIsUploading(false);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingLesson(null);
    setFormData({ title: '', content: '', duration: '', order: '' });
    setSelectedFile(null);
    setFileError('');
    setError('');
    setSuccess('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleEdit = (lesson, e) => {
    e.stopPropagation(); // Prevent row click
    setEditingLesson(lesson);
    setFormData({
      title: lesson.title || '',
      content: lesson.content || '',
      // If duration is null (unlimited), set to empty string so user can see it's blank
      duration: lesson.duration === null || lesson.duration === undefined ? '' : lesson.duration.toString(),
      order: lesson.order || '',
    });
    setSelectedFile(null);
    setFileError('');
    setShowModal(true);
  };

  const handleDelete = async (lessonId, e) => {
    e.stopPropagation(); // Prevent row click
    if (!window.confirm('Are you sure you want to delete this lesson?')) {
      return;
    }

    try {
      await apiService.request(`/lessons/${lessonId}`, {
        method: 'DELETE',
        includeAuth: true,
      });
      setSuccess('Lesson deleted successfully!');
      loadLessons(selectedCourse);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError(error.message || 'Failed to delete lesson');
      setTimeout(() => setError(''), 5000);
    }
  };

  const handleRowClick = (lesson) => {
    setSelectedLesson(lesson);
    setShowDetailsModal(true);
  };

  const handleCloseDetailsModal = () => {
    setShowDetailsModal(false);
    setSelectedLesson(null);
  };

  if (isLoading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Loading...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Lessons</h2>
          <p className="text-sm text-gray-600 mt-1">Manage lessons for your courses</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          disabled={!selectedCourse}
          className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
        >
          + Add Lesson
        </button>
      </div>

      {/* Course Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Select Course</label>
        <select
          value={selectedCourse || ''}
          onChange={(e) => setSelectedCourse(Number(e.target.value))}
          className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          <option value="">Select a course</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.title}
            </option>
          ))}
        </select>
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
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <p className="text-gray-600 mb-4">You don't have any courses yet</p>
          <p className="text-sm text-gray-500">Create a course first to add lessons</p>
        </div>
      ) : !selectedCourse ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <p className="text-gray-600">Please select a course to view its lessons</p>
        </div>
      ) : lessons.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <p className="text-gray-600 mb-4">No lessons for this course yet</p>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Add First Lesson
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Order
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Title
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Duration
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {lessons.map((lesson) => (
                  <tr 
                    key={lesson.id} 
                    onClick={() => handleRowClick(lesson)}
                    className="hover:bg-gray-50 transition-colors cursor-pointer"
                  >
                    <td className="px-6 py-4 text-sm text-gray-900">{lesson.order || '-'}</td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{lesson.title}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{lesson.duration ? `${lesson.duration} min` : 'Unlimited'}</td>
                    <td className="px-6 py-4 text-sm" onClick={(e) => e.stopPropagation()}>
                      <div className="flex gap-2">
                        <button 
                          onClick={(e) => handleEdit(lesson, e)}
                          className="px-3 py-1 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          Edit
                        </button>
                        <button 
                          onClick={(e) => handleDelete(lesson.id, e)}
                          className="px-3 py-1 text-xs bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Lesson Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-2xl font-bold text-gray-800">
                {editingLesson ? 'Edit Lesson' : 'Add New Lesson'}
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

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Lesson Title</label>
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
                <label className="block text-sm font-medium text-gray-700 mb-2">Content</label>
                <textarea
                  name="content"
                  value={formData.content}
                  onChange={handleChange}
                  rows="4"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Duration (minutes)</label>
                  <input
                    type="number"
                    name="duration"
                    value={formData.duration}
                    onChange={handleChange}
                    placeholder="Leave blank for unlimited"
                    min="0"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="mt-1 text-xs text-gray-500">Leave blank for unlimited time</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Order</label>
                  <input
                    type="number"
                    name="order"
                    value={formData.order}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="pt-4 border-t">
                <label className="block text-sm font-medium text-gray-700 mb-2">Upload Video or PDF (Optional)</label>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileSelect}
                  accept=".pdf,.mp4,.mpeg,.mov"
                  className="hidden"
                />
                <div
                  ref={dropZoneRef}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleFileClick(e);
                  }}
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                    selectedFile
                      ? 'border-blue-500 bg-blue-50'
                      : fileError
                      ? 'border-red-300 bg-red-50'
                      : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
                  }`}
                >
                  {selectedFile ? (
                    <div className="space-y-2">
                      <svg className="w-12 h-12 text-blue-500 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      <p className="text-sm font-medium text-gray-900">{selectedFile.name}</p>
                      <p className="text-xs text-gray-500">
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFile();
                        }}
                        className="mt-2 px-3 py-1 text-xs bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <>
                      <svg className="w-12 h-12 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                      <p className="text-sm text-gray-600">Click to upload or drag and drop</p>
                      <p className="text-xs text-gray-500 mt-1">Video (MP4) or PDF files (Max 100MB)</p>
                    </>
                  )}
                </div>
                {fileError && (
                  <p className="mt-2 text-sm text-red-600">{fileError}</p>
                )}
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={isUploading}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isUploading ? 'Saving...' : editingLesson ? 'Update Lesson' : 'Add Lesson'}
                </button>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={isUploading}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lesson Details Modal */}
      {showDetailsModal && selectedLesson && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-3xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-2xl font-bold text-gray-800">Lesson Details</h3>
              <button
                onClick={handleCloseDetailsModal}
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
                <p className="text-base text-gray-900 font-semibold">{selectedLesson.title || 'N/A'}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">Content</label>
                <p className="text-base text-gray-900 whitespace-pre-wrap">{selectedLesson.content || 'No content available'}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Order</label>
                  <p className="text-base text-gray-900">{selectedLesson.order || 'N/A'}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Duration</label>
                              <p className="text-base text-gray-900">{selectedLesson.duration ? `${selectedLesson.duration} minutes` : 'Unlimited'}</p>
                </div>
              </div>

              {selectedLesson.file_path && (
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Attached File</label>
                  <div className="flex items-center gap-2 p-3 bg-gray-50 rounded-lg">
                    <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <a
                      href={selectedLesson.file_path}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-700 underline"
                    >
                      View File
                    </a>
                  </div>
                </div>
              )}

              <div className="pt-4 border-t">
                <div className="flex gap-3">
                  <button
                    onClick={(e) => {
                      handleCloseDetailsModal();
                      handleEdit(selectedLesson, e);
                    }}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Edit Lesson
                  </button>
                  <button
                    onClick={handleCloseDetailsModal}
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

export default Lessons;

