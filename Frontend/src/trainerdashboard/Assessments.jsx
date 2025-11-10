import { useState, useEffect } from 'react';
import apiService from '../services/api';

const Assessments = () => {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showResults, setShowResults] = useState(null);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    time_limit: '',
    passing_score: 70,
  });
  const [questions, setQuestions] = useState([
    {
      id: Date.now(),
      question: '',
      options: ['', '', '', ''],
      correct_answer: 0,
      points: 1,
    }
  ]);

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    if (selectedCourse) {
      loadQuizzes(selectedCourse);
    } else {
      setQuizzes([]);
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

  const loadQuizzes = async (courseId) => {
    try {
      setError('');
      const data = await apiService.request(`/quizzes?course_id=${courseId}`, { includeAuth: true });
      setQuizzes(data || []);
    } catch (error) {
      console.error('Error loading quizzes:', error);
      setQuizzes([]);
      setError(error.message || 'Failed to load quizzes');
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleQuestionChange = (questionId, field, value) => {
    setQuestions(prev => prev.map(q => 
      q.id === questionId 
        ? { ...q, [field]: value }
        : q
    ));
  };

  const handleOptionChange = (questionId, optionIndex, value) => {
    setQuestions(prev => prev.map(q => 
      q.id === questionId 
        ? { ...q, options: q.options.map((opt, idx) => idx === optionIndex ? value : opt) }
        : q
    ));
  };

  const handleCorrectAnswerChange = (questionId, answerIndex) => {
    setQuestions(prev => prev.map(q => 
      q.id === questionId 
        ? { ...q, correct_answer: answerIndex }
        : q
    ));
  };

  const addQuestion = () => {
    setQuestions(prev => [...prev, {
      id: Date.now() + Math.random(),
      question: '',
      options: ['', '', '', ''],
      correct_answer: 0,
      points: 1,
    }]);
  };

  const removeQuestion = (questionId) => {
    if (questions.length > 1) {
      setQuestions(prev => prev.filter(q => q.id !== questionId));
    } else {
      setError('At least one question is required');
      setTimeout(() => setError(''), 3000);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Validate form
    if (!formData.title.trim()) {
      setError('Assessment title is required');
      setTimeout(() => setError(''), 5000);
      return;
    }

    if (!selectedCourse) {
      setError('Please select a course');
      setTimeout(() => setError(''), 5000);
      return;
    }

    // Validate questions
    const validQuestions = questions.filter(q => q.question.trim() && q.options.filter(opt => opt.trim()).length >= 2);
    if (validQuestions.length === 0) {
      setError('At least one valid question is required. Each question must have a question text and at least 2 options.');
      setTimeout(() => setError(''), 5000);
      return;
    }

    // Check if all questions have at least 2 non-empty options
    for (let q of questions) {
      const nonEmptyOptions = q.options.filter(opt => opt.trim());
      if (nonEmptyOptions.length < 2) {
        setError('Each question must have at least 2 options');
        setTimeout(() => setError(''), 5000);
        return;
      }
    }

    try {
      const quizData = {
        course_id: selectedCourse,
        title: formData.title,
        description: formData.description || '',
        time_limit: formData.time_limit || null,
        passing_score: formData.passing_score || 70,
        questions: questions.map((q, index) => ({
          question: q.question,
          options: q.options.filter(opt => opt.trim()), // Remove empty options
          correct_answer: q.correct_answer,
          points: q.points || 1,
          order: index,
        })),
      };

      if (editingQuiz) {
        // Update existing quiz
        await apiService.request(`/quizzes/${editingQuiz.id}`, {
          method: 'PUT',
          body: quizData,
          includeAuth: true,
        });
        setSuccess('Assessment updated successfully!');
      } else {
        // Create new quiz
        await apiService.request('/quizzes', {
          method: 'POST',
          body: quizData,
          includeAuth: true,
        });
        setSuccess('Assessment created successfully!');
      }

      setShowModal(false);
      setEditingQuiz(null);
      resetForm();
      await loadQuizzes(selectedCourse);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      console.error('Error saving assessment:', error);
      setError(error.message || `Failed to ${editingQuiz ? 'update' : 'create'} assessment`);
      setTimeout(() => setError(''), 5000);
    }
  };

  const handleEdit = async (quiz) => {
    try {
      // Fetch full quiz details with questions
      const quizData = await apiService.request(`/quizzes/${quiz.id}`, {
        includeAuth: true,
      });

      setEditingQuiz(quizData);
      setFormData({
        title: quizData.title || '',
        description: quizData.description || '',
        time_limit: quizData.time_limit || '',
        passing_score: quizData.passing_score || 70,
      });

      // Set questions
      if (quizData.questions && quizData.questions.length > 0) {
        setQuestions(quizData.questions.map(q => ({
          id: q.id || Date.now() + Math.random(),
          question: q.question || '',
          options: Array.isArray(q.options) ? [...q.options, '', '', ''].slice(0, 4) : ['', '', '', ''],
          correct_answer: q.correct_answer || 0,
          points: q.points || 1,
        })));
      } else {
        setQuestions([{
          id: Date.now(),
          question: '',
          options: ['', '', '', ''],
          correct_answer: 0,
          points: 1,
        }]);
      }

      setShowModal(true);
    } catch (error) {
      console.error('Error loading quiz:', error);
      setError(error.message || 'Failed to load assessment details');
      setTimeout(() => setError(''), 5000);
    }
  };

  const handleDelete = async (quizId) => {
    if (!window.confirm('Are you sure you want to delete this assessment?')) {
      return;
    }

    try {
      await apiService.request(`/quizzes/${quizId}`, {
        method: 'DELETE',
        includeAuth: true,
      });
      setSuccess('Assessment deleted successfully!');
      await loadQuizzes(selectedCourse);
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
      setError(error.message || 'Failed to delete assessment');
      setTimeout(() => setError(''), 5000);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      time_limit: '',
      passing_score: 70,
    });
    setQuestions([{
      id: Date.now(),
      question: '',
      options: ['', '', '', ''],
      correct_answer: 0,
      points: 1,
    }]);
    setEditingQuiz(null);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingQuiz(null);
    resetForm();
    setError('');
    setSuccess('');
  };

  // Mock results data - TODO: Replace with actual API call
  const mockResults = [
    { id: 1, workerName: 'John Doe', score: 85, totalQuestions: 10, completedAt: '2024-01-15' },
    { id: 2, workerName: 'Sarah Smith', score: 92, totalQuestions: 10, completedAt: '2024-01-14' },
    { id: 3, workerName: 'Mike Johnson', score: 78, totalQuestions: 10, completedAt: '2024-01-13' },
  ];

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
          <h2 className="text-2xl font-bold text-gray-800">Assessments</h2>
          <p className="text-sm text-gray-600 mt-1">Manage quizzes and assessments for your courses</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          disabled={!selectedCourse}
          className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
        >
          + Add Assessment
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
          <p className="text-sm text-gray-500">Create a course first to add assessments</p>
        </div>
      ) : !selectedCourse ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <p className="text-gray-600">Please select a course to view its assessments</p>
        </div>
      ) : quizzes.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="text-gray-600 mb-4">No assessments for this course yet</p>
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Add First Assessment
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {quizzes.map((quiz) => (
            <div
              key={quiz.id}
              className="bg-white rounded-xl shadow-md border border-gray-200 p-6"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">{quiz.title || 'Untitled Assessment'}</h3>
                  <p className="text-sm text-gray-600 mb-2">{quiz.description || 'No description'}</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                      {quiz.questions?.length || 0} Questions
                    </span>
                    {quiz.time_limit && (
                      <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-800 rounded">
                        {quiz.time_limit} min
                      </span>
                    )}
                    <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">
                      Pass: {quiz.passing_score}%
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowResults(quiz.id)}
                    className="px-3 py-1.5 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    View Results
                  </button>
                  <button
                    onClick={() => handleEdit(quiz)}
                    className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(quiz.id)}
                    className="px-3 py-1.5 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Results Modal */}
      {showResults && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-2xl font-bold text-gray-800">Assessment Results</h3>
              <button
                onClick={() => setShowResults(null)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Worker Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Score
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Questions
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Completed At
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {mockResults.map((result) => (
                    <tr key={result.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">{result.workerName}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        <span className={`px-2 py-1 text-xs font-medium rounded ${
                          result.score >= 80 ? 'bg-green-100 text-green-800' :
                          result.score >= 60 ? 'bg-yellow-100 text-yellow-800' :
                          'bg-red-100 text-red-800'
                        }`}>
                          {result.score}%
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">{result.totalQuestions}</td>
                      <td className="px-6 py-4 text-sm text-gray-600">{result.completedAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Assessment Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start mb-6">
              <h3 className="text-2xl font-bold text-gray-800">
                {editingQuiz ? 'Edit Assessment' : 'Add New Assessment'}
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
                <label className="block text-sm font-medium text-gray-700 mb-2">Assessment Title *</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter assessment title"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows="3"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter assessment description"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Time Limit (minutes)</label>
                  <input
                    type="number"
                    name="time_limit"
                    value={formData.time_limit}
                    onChange={handleChange}
                    min="1"
                    placeholder="Leave blank for unlimited"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <p className="mt-1 text-xs text-gray-500">Leave blank for unlimited time</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Passing Score (%)</label>
                  <input
                    type="number"
                    name="passing_score"
                    value={formData.passing_score}
                    onChange={handleChange}
                    min="0"
                    max="100"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-medium text-gray-700">Questions *</p>
                  <button
                    type="button"
                    onClick={addQuestion}
                    className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    + Add Question
                  </button>
                </div>
                <div className="space-y-4">
                  {questions.map((q, qIndex) => (
                    <div key={q.id} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                      <div className="flex items-start justify-between mb-3">
                        <span className="text-sm font-medium text-gray-700">Question {qIndex + 1}</span>
                        {questions.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeQuestion(q.id)}
                            className="text-red-600 hover:text-red-700 text-sm"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={q.question}
                        onChange={(e) => handleQuestionChange(q.id, 'question', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg mb-3"
                        placeholder={`Question ${qIndex + 1}`}
                        required
                      />
                      <div className="space-y-2">
                        {q.options.map((option, optIndex) => (
                          <div key={optIndex} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name={`correct_${q.id}`}
                              checked={q.correct_answer === optIndex}
                              onChange={() => handleCorrectAnswerChange(q.id, optIndex)}
                              className="w-4 h-4 text-blue-600"
                            />
                            <input
                              type="text"
                              value={option}
                              onChange={(e) => handleOptionChange(q.id, optIndex, e.target.value)}
                              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg"
                              placeholder={`Option ${String.fromCharCode(65 + optIndex)}`}
                            />
                          </div>
                        ))}
                      </div>
                      <div className="mt-3 flex items-center gap-4">
                        <div>
                          <label className="text-xs text-gray-600">Points:</label>
                          <input
                            type="number"
                            min="1"
                            value={q.points}
                            onChange={(e) => handleQuestionChange(q.id, 'points', parseInt(e.target.value) || 1)}
                            className="ml-2 w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all duration-200 font-medium"
                >
                  {editingQuiz ? 'Update Assessment' : 'Create Assessment'}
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
    </div>
  );
};

export default Assessments;
