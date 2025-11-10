import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiService from '../services/api';

const CourseDetail = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [quizAttempts, setQuizAttempts] = useState([]);
  const [completedLessons, setCompletedLessons] = useState(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [isMarkingComplete, setIsMarkingComplete] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [isTakingQuiz, setIsTakingQuiz] = useState(false);
  const [isSubmittingQuiz, setIsSubmittingQuiz] = useState(false);
  const [quizResult, setQuizResult] = useState(null);
  const [showFinalExam, setShowFinalExam] = useState(false);
  const [completedQuizzes, setCompletedQuizzes] = useState(new Set());
  const [finalExamCompleted, setFinalExamCompleted] = useState(false);
  const [activeTab, setActiveTab] = useState('lessons'); // 'lessons', 'quizzes', 'exam'

  useEffect(() => {
    loadCourseData();
    loadQuizzes();
    loadQuizAttempts();
    loadCompletedLessons();
  }, [courseId]);

  const loadCourseData = async () => {
    try {
      setIsLoading(true);
      const data = await apiService.request(`/courses/${courseId}/lessons`, {
        includeAuth: true,
      });
      setCourse(data.course);
      // Sort lessons by order field, then by id
      const lessonsData = (data.lessons || []).sort((a, b) => {
        const orderA = a.order ?? a.id;
        const orderB = b.order ?? b.id;
        return orderA - orderB;
      });
      setLessons(lessonsData);
      setSelectedLesson((prevLesson) => {
        if (!prevLesson && lessonsData.length > 0) {
          return lessonsData[0];
        }
        if (prevLesson) {
          const updated = lessonsData.find((lesson) => lesson.id === prevLesson.id);
          return updated || (lessonsData.length > 0 ? lessonsData[0] : null);
        }
        return null;
      });
      
      // Load completed lesson IDs from the response
      if (data.completed_lesson_ids) {
        setCompletedLessons(new Set(data.completed_lesson_ids));
      }
    } catch (error) {
      setError(error.message || 'Failed to load course');
    } finally {
      setIsLoading(false);
    }
  };

  const loadQuizzes = async () => {
    try {
      const data = await apiService.request(`/quizzes?course_id=${courseId}`, {
        includeAuth: true,
      });
      setQuizzes(data || []);
    } catch (error) {
      console.error('Error loading quizzes:', error);
      setQuizzes([]);
    }
  };

  const loadQuizAttempts = async () => {
    try {
      const data = await apiService.request(`/quiz-attempts?course_id=${courseId}`, {
        includeAuth: true,
      });
      setQuizAttempts(data || []);
      // Mark quizzes as completed if worker has passed attempts
      const completedIds = new Set();
      (data || []).forEach(attempt => {
        if (attempt.passed) {
          completedIds.add(attempt.quiz_id);
        }
      });
      setCompletedQuizzes(completedIds);
    } catch (error) {
      console.error('Error loading quiz attempts:', error);
      setQuizAttempts([]);
    }
  };

  const loadCompletedLessons = async () => {
    // Completed lessons are now loaded in loadCourseData
    // This function is kept for potential future use
  };

  const handleMarkLessonComplete = async (lessonId) => {
    if (isMarkingComplete) return;
    
    setIsMarkingComplete(true);
    try {
      const result = await apiService.request(`/lessons/${lessonId}/complete`, {
        method: 'POST',
        includeAuth: true,
      });
      
      // Mark lesson as completed
      setCompletedLessons(prev => new Set([...prev, lessonId]));
      
      // Reload course data to update progress
      await loadCourseData();
      
      // Auto-advance to next lesson if available
      const currentIndex = lessons.findIndex(l => l.id === lessonId);
      if (currentIndex < lessons.length - 1) {
        const nextLesson = lessons[currentIndex + 1];
        setSelectedLesson(nextLesson);
      }
    } catch (error) {
      setError(error.message || 'Failed to mark lesson as completed');
      setTimeout(() => setError(''), 5000);
    } finally {
      setIsMarkingComplete(false);
    }
  };

  const handleNextLesson = () => {
    if (!selectedLesson) return;
    const currentIndex = lessons.findIndex(l => l.id === selectedLesson.id);
    if (currentIndex < lessons.length - 1) {
      setSelectedLesson(lessons[currentIndex + 1]);
    }
  };

  const handlePreviousLesson = () => {
    if (!selectedLesson) return;
    const currentIndex = lessons.findIndex(l => l.id === selectedLesson.id);
    if (currentIndex > 0) {
      setSelectedLesson(lessons[currentIndex - 1]);
    }
  };

  const openBlobInNewTab = (blob) => {
    const url = window.URL.createObjectURL(blob);
    window.open(url);
    setTimeout(() => window.URL.revokeObjectURL(url), 60000);
  };

  const fetchLessonFile = async (lessonId, options = {}) => {
    const token = localStorage.getItem('token');
    const inlineParam = options.inline ? '?inline=1' : '';
    const response = await fetch(`${apiService.baseURL}/lessons/${lessonId}/file${inlineParam}`, {
      method: 'GET',
      headers: {
        Accept: 'application/octet-stream',
        Authorization: token ? `Bearer ${token}` : undefined
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || 'Failed to retrieve lesson file');
    }

    return response;
  };

  const handleViewFile = async (lesson) => {
    try {
      const response = await fetchLessonFile(lesson.id, { inline: true });
      const blob = await response.blob();
      openBlobInNewTab(blob);
    } catch (err) {
      console.error('View file error:', err);
      setError(err.message || 'Failed to view file');
      setTimeout(() => setError(''), 5000);
    }
  };

  const handleDownloadFile = async (lesson) => {
    try {
      const response = await fetchLessonFile(lesson.id);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const extension = lesson.file_path ? lesson.file_path.split('.').pop() : 'file';
      link.href = url;
      link.download = `${(lesson.title || 'lesson').replace(/[^A-Za-z0-9_\-]/g, '_')}.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => window.URL.revokeObjectURL(url), 60000);
    } catch (err) {
      console.error('Download file error:', err);
      setError(err.message || 'Failed to download file');
      setTimeout(() => setError(''), 5000);
    }
  };

  const handleStartQuiz = async (quiz) => {
    setSelectedQuiz(quiz);
    setQuizAnswers({});
    setQuizResult(null);
    setIsTakingQuiz(true);
    // Load full quiz details with questions
    try {
      const data = await apiService.request(`/quizzes/${quiz.id}`, {
        includeAuth: true,
      });
      setSelectedQuiz(data);
    } catch (error) {
      setError(error.message || 'Failed to load quiz details');
    }
  };

  const handleAnswerChange = (questionId, answerIndex) => {
    setQuizAnswers(prev => ({
      ...prev,
      [questionId]: answerIndex
    }));
  };

  const handleSubmitQuiz = async () => {
    if (!selectedQuiz) return;

    setIsSubmittingQuiz(true);
    setError('');

    try {
      const answers = {};
      selectedQuiz.questions?.forEach(question => {
        answers[question.id] = quizAnswers[question.id] ?? null;
      });

      const result = await apiService.request('/quiz-attempts', {
        method: 'POST',
        body: {
          quiz_id: selectedQuiz.id,
          answers: answers,
          started_at: new Date().toISOString(),
        },
        includeAuth: true,
      });

      setQuizResult(result.result);
      setCompletedQuizzes(prev => new Set([...prev, selectedQuiz.id]));
      
      // Reload quiz attempts
      await loadQuizAttempts();
      
      // Close quiz after showing result
      setTimeout(() => {
        setIsTakingQuiz(false);
        setSelectedQuiz(null);
        setQuizAnswers({});
        setQuizResult(null);
      }, 3000);
    } catch (error) {
      setError(error.message || 'Failed to submit quiz');
    } finally {
      setIsSubmittingQuiz(false);
    }
  };

  const handleCloseQuiz = () => {
    setIsTakingQuiz(false);
    setSelectedQuiz(null);
    setQuizAnswers({});
    setQuizResult(null);
    setError('');
  };

  const handleFinalExamComplete = () => {
    setFinalExamCompleted(true);
    setShowFinalExam(false);
  };

  const allQuizzesCompleted = completedQuizzes.size === quizzes.length;
  const courseCompleted = allQuizzesCompleted && finalExamCompleted;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading course...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
          <button
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm w-full">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 py-3 sm:py-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0">
            <div className="w-full sm:w-auto">
              <button
                onClick={() => navigate('/dashboard')}
                className="text-blue-600 hover:text-blue-700 mb-2 flex items-center text-sm sm:text-base"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to Dashboard
              </button>
              <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 break-words">{course?.title}</h1>
              {course?.trainer && (
                <p className="text-xs sm:text-sm text-gray-600">Trainer: {course.trainer.name}</p>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 py-3 sm:py-4 lg:py-6 xl:py-8 w-full">
        {/* Completion Message */}
        {courseCompleted && (
          <div className="mb-4 sm:mb-6 p-4 sm:p-6 bg-green-50 border-2 border-green-500 rounded-lg text-center">
            <div className="flex justify-center mb-3">
              <svg className="w-12 h-12 sm:w-16 sm:h-16 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-green-800 mb-2">
              Congratulations!
            </h2>
            <p className="text-sm sm:text-base lg:text-lg text-green-700 mb-4">
              You have successfully completed <strong>{course?.title}</strong>!
            </p>
            <p className="text-xs sm:text-sm text-green-600 mb-4">
              You can now proceed and take your certificate.
            </p>
            <button
              onClick={() => navigate(`/certificate/${courseId}`)}
              className="px-4 sm:px-6 py-2 sm:py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium text-sm sm:text-base"
            >
              Get Your Certificate
            </button>
          </div>
        )}

        {/* Tabs */}
        <div className="mb-4 sm:mb-6 bg-white rounded-lg shadow-md p-1">
          <div className="flex flex-wrap gap-1">
            <button
              onClick={() => setActiveTab('lessons')}
              className={`flex-1 min-w-[100px] px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded transition-colors ${
                activeTab === 'lessons'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Lessons
            </button>
            <button
              onClick={() => setActiveTab('quizzes')}
              className={`flex-1 min-w-[100px] px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded transition-colors ${
                activeTab === 'quizzes'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Quizzes ({completedQuizzes.size}/{quizzes.length})
            </button>
            <button
              onClick={() => setActiveTab('exam')}
              disabled={!allQuizzesCompleted}
              className={`flex-1 min-w-[100px] px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded transition-colors ${
                activeTab === 'exam'
                  ? 'bg-blue-600 text-white'
                  : allQuizzesCompleted
                  ? 'text-gray-600 hover:bg-gray-100'
                  : 'text-gray-400 cursor-not-allowed bg-gray-100'
              }`}
            >
              Final Exam {finalExamCompleted && '✓'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6 xl:gap-8">
          {/* Sidebar */}
          <div className="lg:col-span-1 order-2 lg:order-1 min-w-0">
            <div className="bg-white rounded-lg shadow-md p-3 sm:p-4 lg:p-6 lg:sticky lg:top-4 max-h-[calc(100vh-8rem)] lg:max-h-[calc(100vh-6rem)] overflow-y-auto">
              {activeTab === 'lessons' && (
                <>
                  <h2 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800 mb-2 sm:mb-3 lg:mb-4">Course Lessons</h2>
                  {lessons.length === 0 ? (
                    <p className="text-gray-600 text-xs sm:text-sm">No lessons available yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {lessons.map((lesson, index) => {
                        const isCompleted = completedLessons.has(lesson.id);
                        return (
                          <button
                            key={lesson.id}
                            onClick={() => setSelectedLesson(lesson)}
                            className={`w-full text-left p-2 sm:p-3 rounded-lg transition-colors ${
                              selectedLesson?.id === lesson.id
                                ? 'bg-blue-100 text-blue-700 border-2 border-blue-500'
                                : isCompleted
                                ? 'bg-green-50 text-green-700 border border-green-300'
                                : 'bg-gray-50 hover:bg-gray-100 text-gray-700'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center flex-1 min-w-0">
                                <span className={`flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-xs sm:text-sm font-semibold mr-2 sm:mr-3 ${
                                  isCompleted ? 'bg-green-600 text-white' : 'bg-blue-600 text-white'
                                }`}>
                                  {isCompleted ? '✓' : (lesson.order || index + 1)}
                                </span>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm sm:text-base font-medium truncate">{lesson.title}</p>
                                  {lesson.duration && (
                                    <p className="text-xs text-gray-500">{lesson.duration} min</p>
                                  )}
                                </div>
                              </div>
                              {isCompleted && (
                                <svg className="w-5 h-5 text-green-600 flex-shrink-0 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {activeTab === 'quizzes' && (
                <>
                  <h2 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800 mb-2 sm:mb-3 lg:mb-4">Course Quizzes</h2>
                  {quizzes.length === 0 ? (
                    <p className="text-gray-600 text-xs sm:text-sm">No quizzes available yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {quizzes.map((quiz, index) => {
                        const isCompleted = completedQuizzes.has(quiz.id);
                        const attempt = quizAttempts.find(a => a.quiz_id === quiz.id);
                        return (
                          <button
                            key={quiz.id}
                            onClick={() => !isTakingQuiz && handleStartQuiz(quiz)}
                            disabled={isTakingQuiz}
                            className={`w-full text-left p-2 sm:p-3 rounded-lg transition-colors ${
                              selectedQuiz?.id === quiz.id
                                ? 'bg-blue-100 text-blue-700 border-2 border-blue-500'
                                : isCompleted
                                ? 'bg-green-50 text-green-700 border border-green-300'
                                : 'bg-gray-50 hover:bg-gray-100 text-gray-700'
                            } ${isTakingQuiz ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center flex-1 min-w-0">
                                <span className="flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-xs sm:text-sm font-semibold mr-2 sm:mr-3">
                                  {index + 1}
                                </span>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm sm:text-base font-medium truncate">{quiz.title}</p>
                                  <p className="text-xs text-gray-500 truncate">{quiz.description || 'No description'}</p>
                                  {attempt && (
                                    <p className="text-xs mt-1">
                                      Score: <span className={attempt.passed ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold'}>
                                        {attempt.score}%
                                      </span>
                                    </p>
                                  )}
                                </div>
                              </div>
                              {isCompleted && (
                                <svg className="w-5 h-5 text-green-600 flex-shrink-0 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {activeTab === 'exam' && allQuizzesCompleted && (
                <>
                  <h2 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800 mb-2 sm:mb-3 lg:mb-4">Final Exam</h2>
                  <div className="p-3 sm:p-4 bg-yellow-50 border border-yellow-200 rounded-lg mb-4">
                    <p className="text-xs sm:text-sm text-yellow-800 mb-2">
                      <strong>Important:</strong> Complete all quizzes before taking the final exam.
                    </p>
                    <p className="text-xs text-yellow-700">
                      The final exam covers all course material and is required for certification.
                    </p>
                  </div>
                  {!finalExamCompleted && (
                    <button
                      onClick={() => setShowFinalExam(true)}
                      className="w-full px-3 sm:px-4 py-2 text-xs sm:text-sm lg:text-base bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                    >
                      Start Final Exam
                    </button>
                  )}
                  {finalExamCompleted && (
                    <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-xs sm:text-sm text-green-700 font-medium">
                        ✓ Final Exam Completed
                      </p>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Content Area */}
          <div className="lg:col-span-2 order-1 lg:order-2 min-w-0">
            {activeTab === 'lessons' && (
              <>
                {selectedLesson ? (
                  <div className="bg-white rounded-lg shadow-md p-3 sm:p-4 lg:p-6 xl:p-8">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex-1">
                        <h2 className="text-base sm:text-lg lg:text-xl xl:text-2xl font-bold text-gray-800 mb-2 break-words">
                          {selectedLesson.title}
                        </h2>
                        {selectedLesson.duration && (
                          <p className="text-xs sm:text-sm text-gray-600">
                            Duration: {selectedLesson.duration} minutes
                          </p>
                        )}
                      </div>
                      {completedLessons.has(selectedLesson.id) && (
                        <span className="px-3 py-1 text-xs sm:text-sm font-medium bg-green-100 text-green-800 rounded-full flex-shrink-0 ml-4">
                          Completed
                        </span>
                      )}
                    </div>
                    
                    <div className="prose max-w-none mb-6">
                      <p className="text-xs sm:text-sm lg:text-base text-gray-700 whitespace-pre-wrap break-words">
                        {selectedLesson.content || selectedLesson.description || 'No content available for this lesson.'}
                      </p>
                    </div>

                    {/* PDF/Video File Section */}
                    {selectedLesson.file_path && (
                      <div className="mb-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                        <h3 className="text-sm sm:text-base font-semibold text-gray-800 mb-3">Attached File</h3>
                        <div className="flex flex-col sm:flex-row gap-3">
                          <button
                            onClick={() => handleViewFile(selectedLesson)}
                            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm sm:text-base"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                            View File
                          </button>
                          <button
                            onClick={() => handleDownloadFile(selectedLesson)}
                            className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm sm:text-base"
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                            </svg>
                            Download File
                          </button>
                        </div>
                        <p className="text-xs text-gray-500 mt-2">
                          {selectedLesson.file_path.includes('.pdf') ? 'PDF Document' : 'Video File'}
                        </p>
                      </div>
                    )}

                    {/* Navigation and Complete Button */}
                    <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-gray-200">
                      <div className="flex gap-3 flex-1">
                        <button
                          onClick={handlePreviousLesson}
                          disabled={lessons.findIndex(l => l.id === selectedLesson.id) === 0}
                          className={`px-4 py-2 rounded-lg font-medium text-sm sm:text-base transition-colors ${
                            lessons.findIndex(l => l.id === selectedLesson.id) === 0
                              ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                              : 'bg-gray-600 text-white hover:bg-gray-700'
                          }`}
                        >
                          ← Previous
                        </button>
                        <button
                          onClick={handleNextLesson}
                          disabled={lessons.findIndex(l => l.id === selectedLesson.id) === lessons.length - 1}
                          className={`px-4 py-2 rounded-lg font-medium text-sm sm:text-base transition-colors ${
                            lessons.findIndex(l => l.id === selectedLesson.id) === lessons.length - 1
                              ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                              : 'bg-gray-600 text-white hover:bg-gray-700'
                          }`}
                        >
                          Next →
                        </button>
                      </div>
                      {!completedLessons.has(selectedLesson.id) && (
                        <button
                          onClick={() => handleMarkLessonComplete(selectedLesson.id)}
                          disabled={isMarkingComplete}
                          className={`px-4 py-2 rounded-lg font-medium text-sm sm:text-base transition-colors ${
                            isMarkingComplete
                              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                              : 'bg-green-600 text-white hover:bg-green-700'
                          }`}
                        >
                          {isMarkingComplete ? 'Marking...' : '✓ Mark as Complete'}
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="bg-white rounded-lg shadow-md p-6 sm:p-8 lg:p-12 text-center">
                    <svg
                      className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400 mx-auto mb-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                      />
                    </svg>
                    <p className="text-base sm:text-lg text-gray-600">Select a lesson to view its content</p>
                    <p className="text-xs sm:text-sm text-gray-500 mt-2">
                      {lessons.length > 0
                        ? `Choose from ${lessons.length} available lesson${lessons.length > 1 ? 's' : ''}`
                        : 'No lessons available'}
                    </p>
                  </div>
                )}
              </>
            )}

            {activeTab === 'quizzes' && (
              <>
                {isTakingQuiz && selectedQuiz ? (
                  <div className="bg-white rounded-lg shadow-md p-3 sm:p-4 lg:p-6 xl:p-8">
                    {quizResult ? (
                      <div className="text-center">
                        <div className={`mb-4 p-4 rounded-lg ${quizResult.passed ? 'bg-green-50 border-2 border-green-500' : 'bg-red-50 border-2 border-red-500'}`}>
                          <h2 className={`text-xl sm:text-2xl font-bold mb-2 ${quizResult.passed ? 'text-green-800' : 'text-red-800'}`}>
                            {quizResult.passed ? '✓ Quiz Passed!' : '✗ Quiz Failed'}
                          </h2>
                          <p className="text-lg sm:text-xl font-semibold mb-1">
                            Score: {quizResult.score}%
                          </p>
                          <p className="text-sm text-gray-600">
                            {quizResult.total_points} / {quizResult.max_points} points
                          </p>
                          <p className="text-sm mt-2">
                            Passing Score: {quizResult.passing_score}%
                          </p>
                        </div>
                        <p className="text-sm text-gray-600">Redirecting back to quizzes...</p>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between mb-4">
                          <h2 className="text-base sm:text-lg lg:text-xl xl:text-2xl font-bold text-gray-800 break-words">
                            {selectedQuiz.title}
                          </h2>
                          <button
                            onClick={handleCloseQuiz}
                            className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800 border border-gray-300 rounded-lg hover:bg-gray-50"
                          >
                            Close
                          </button>
                        </div>
                        {selectedQuiz.description && (
                          <p className="text-xs sm:text-sm text-gray-600 mb-4">{selectedQuiz.description}</p>
                        )}
                        {selectedQuiz.time_limit && (
                          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                            <p className="text-sm text-blue-800">
                              <strong>Time Limit:</strong> {selectedQuiz.time_limit} minutes
                            </p>
                          </div>
                        )}
                        {error && (
                          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                            {error}
                          </div>
                        )}
                        <div className="space-y-6">
                          {selectedQuiz.questions?.map((question, index) => (
                            <div key={question.id} className="border-b border-gray-200 pb-6 last:border-0">
                              <div className="flex items-start mb-3">
                                <span className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-semibold mr-3">
                                  {index + 1}
                                </span>
                                <div className="flex-1">
                                  <h3 className="text-sm sm:text-base font-semibold text-gray-800 mb-3">
                                    {question.question}
                                  </h3>
                                  <div className="space-y-2">
                                    {question.options?.map((option, optIndex) => (
                                      <label
                                        key={optIndex}
                                        className={`flex items-center p-3 rounded-lg border-2 cursor-pointer transition-colors ${
                                          quizAnswers[question.id] === optIndex
                                            ? 'border-blue-500 bg-blue-50'
                                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                                        }`}
                                      >
                                        <input
                                          type="radio"
                                          name={`question-${question.id}`}
                                          value={optIndex}
                                          checked={quizAnswers[question.id] === optIndex}
                                          onChange={() => handleAnswerChange(question.id, optIndex)}
                                          className="mr-3 text-blue-600 focus:ring-blue-500"
                                        />
                                        <span className="text-sm sm:text-base text-gray-700">{option}</span>
                                      </label>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="mt-6 pt-4 border-t border-gray-200">
                          <div className="flex flex-col sm:flex-row gap-3">
                            <button
                              onClick={handleSubmitQuiz}
                              disabled={isSubmittingQuiz || Object.keys(quizAnswers).length === 0}
                              className={`flex-1 px-4 sm:px-6 py-2 sm:py-3 rounded-lg font-medium text-sm sm:text-base transition-colors ${
                                isSubmittingQuiz || Object.keys(quizAnswers).length === 0
                                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                                  : 'bg-blue-600 text-white hover:bg-blue-700'
                              }`}
                            >
                              {isSubmittingQuiz ? 'Submitting...' : 'Submit Quiz'}
                            </button>
                            <button
                              onClick={handleCloseQuiz}
                              className="px-4 sm:px-6 py-2 sm:py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium text-sm sm:text-base"
                            >
                              Cancel
                            </button>
                          </div>
                          <p className="text-xs text-gray-500 mt-2 text-center">
                            {Object.keys(quizAnswers).length} of {selectedQuiz.questions?.length || 0} questions answered
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                ) : selectedQuiz ? (
                  <div className="bg-white rounded-lg shadow-md p-3 sm:p-4 lg:p-6 xl:p-8">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-base sm:text-lg lg:text-xl xl:text-2xl font-bold text-gray-800 break-words">
                        {selectedQuiz.title}
                      </h2>
                      {completedQuizzes.has(selectedQuiz.id) && (
                        <span className="px-3 py-1 text-xs sm:text-sm font-medium bg-green-100 text-green-800 rounded">
                          Completed
                        </span>
                      )}
                    </div>
                    {selectedQuiz.description && (
                      <p className="text-xs sm:text-sm text-gray-600 mb-4">{selectedQuiz.description}</p>
                    )}
                    {selectedQuiz.questions && (
                      <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                        <p className="text-sm text-gray-700">
                          <strong>Questions:</strong> {selectedQuiz.questions.length}
                        </p>
                        {selectedQuiz.time_limit && (
                          <p className="text-sm text-gray-700">
                            <strong>Time Limit:</strong> {selectedQuiz.time_limit} minutes
                          </p>
                        )}
                        {selectedQuiz.passing_score && (
                          <p className="text-sm text-gray-700">
                            <strong>Passing Score:</strong> {selectedQuiz.passing_score}%
                          </p>
                        )}
                      </div>
                    )}
                    <div className="border-t border-gray-200 pt-4">
                      {!completedQuizzes.has(selectedQuiz.id) ? (
                        <button
                          onClick={() => handleStartQuiz(selectedQuiz)}
                          className="px-4 sm:px-6 py-2 sm:py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm sm:text-base"
                        >
                          Start Quiz
                        </button>
                      ) : (
                        <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                          <p className="text-sm text-green-700 font-medium">✓ Quiz Completed</p>
                          {quizAttempts.find(a => a.quiz_id === selectedQuiz.id) && (
                            <p className="text-xs text-green-600 mt-1">
                              Score: {quizAttempts.find(a => a.quiz_id === selectedQuiz.id).score}%
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="bg-white rounded-lg shadow-md p-6 sm:p-8 lg:p-12 text-center">
                    <svg
                      className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400 mx-auto mb-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    <p className="text-base sm:text-lg text-gray-600">Select a quiz to take</p>
                    <p className="text-xs sm:text-sm text-gray-500 mt-2">
                      Complete all {quizzes.length} quizzes to unlock the final exam
                    </p>
                  </div>
                )}
              </>
            )}

            {activeTab === 'exam' && (
              <>
                {!allQuizzesCompleted ? (
                  <div className="bg-white rounded-lg shadow-md p-6 sm:p-8 lg:p-12 text-center">
                    <svg
                      className="w-12 h-12 sm:w-16 sm:h-16 text-yellow-400 mx-auto mb-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                      />
                    </svg>
                    <p className="text-base sm:text-lg text-gray-600 mb-2">Final Exam Locked</p>
                    <p className="text-xs sm:text-sm text-gray-500">
                      Complete all {quizzes.length} quizzes to unlock the final exam
                    </p>
                    <p className="text-xs text-gray-400 mt-2">
                      Progress: {completedQuizzes.size}/{quizzes.length} quizzes completed
                    </p>
                  </div>
                ) : showFinalExam ? (
                  <div className="bg-white rounded-lg shadow-md p-3 sm:p-4 lg:p-6 xl:p-8">
                    <h2 className="text-base sm:text-lg lg:text-xl xl:text-2xl font-bold text-gray-800 mb-4 break-words">
                      Final Exam
                    </h2>
                    <div className="border-t border-gray-200 pt-4">
                      <p className="text-xs sm:text-sm text-gray-600 mb-4">
                        Final exam content and questions will be displayed here. This is a placeholder for the final exam interface.
                      </p>
                      {!finalExamCompleted && (
                        <button
                          onClick={handleFinalExamComplete}
                          className="px-4 sm:px-6 py-2 sm:py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium text-sm sm:text-base"
                        >
                          Complete Final Exam (Demo)
                        </button>
                      )}
                    </div>
                  </div>
                ) : finalExamCompleted ? (
                  <div className="bg-white rounded-lg shadow-md p-6 sm:p-8 lg:p-12 text-center">
                    <svg
                      className="w-12 h-12 sm:w-16 sm:h-16 text-green-600 mx-auto mb-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                    <p className="text-base sm:text-lg text-gray-600 mb-2">Final Exam Completed!</p>
                    <p className="text-xs sm:text-sm text-gray-500">
                      You have successfully completed the final exam. Check the completion message above to get your certificate.
                    </p>
                  </div>
                ) : (
                  <div className="bg-white rounded-lg shadow-md p-6 sm:p-8 lg:p-12 text-center">
                    <svg
                      className="w-12 h-12 sm:w-16 sm:h-16 text-gray-400 mx-auto mb-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                    <p className="text-base sm:text-lg text-gray-600 mb-2">Ready for Final Exam</p>
                    <p className="text-xs sm:text-sm text-gray-500 mb-4">
                      All quizzes completed! Click "Start Final Exam" in the sidebar to begin.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default CourseDetail;
