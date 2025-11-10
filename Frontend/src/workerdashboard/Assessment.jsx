import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import apiService from '../services/api';

const Assessment = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [score, setScore] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [existingAssessment, setExistingAssessment] = useState(null);

  useEffect(() => {
    loadCourseData();
    loadExistingAssessment();
  }, [courseId]);

  const loadCourseData = async () => {
    try {
      const data = await apiService.request(`/courses/${courseId}/lessons`, {
        includeAuth: true,
      });
      setCourse(data.course);
    } catch (error) {
      setError(error.message || 'Failed to load course');
    }
  };

  const loadExistingAssessment = async () => {
    try {
      const assessments = await apiService.request('/assessments', {
        includeAuth: true,
      });
      const assessment = assessments.find(
        (a) => a.course_id === parseInt(courseId) || a.course?.id === parseInt(courseId)
      );
      if (assessment) {
        setExistingAssessment(assessment);
        setScore(assessment.score?.toString() || '');
      }
    } catch (error) {
      console.error('Failed to load existing assessment:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const scoreNum = parseInt(score);
    if (isNaN(scoreNum) || scoreNum < 0 || scoreNum > 100) {
      setError('Score must be a number between 0 and 100');
      return;
    }

    setIsSubmitting(true);

    try {
      const data = await apiService.request(`/assessments/${courseId}/submit`, {
        method: 'POST',
        body: { score: scoreNum },
        includeAuth: true,
      });

      setSuccess(
        `Assessment submitted successfully! You ${data.result === 'passed' ? 'passed' : 'failed'} with a score of ${scoreNum}%.`
      );

      // Reload existing assessment
      await loadExistingAssessment();

      // If passed, show option to download certificate
      if (data.result === 'passed') {
        setTimeout(() => {
          if (window.confirm('Congratulations! You passed! Would you like to download your certificate?')) {
            navigate(`/certificate/${courseId}`);
          }
        }, 2000);
      }
    } catch (error) {
      setError(error.message || 'Failed to submit assessment');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm w-full">
        <div className="max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 py-3 sm:py-4">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0">
            <div className="w-full sm:w-auto">
              <button
                onClick={() => navigate(`/course/${courseId}`)}
                className="text-blue-600 hover:text-blue-700 mb-2 flex items-center text-sm sm:text-base"
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to Course
              </button>
              <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800 break-words">
                Assessment: {course?.title || 'Course Assessment'}
              </h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-3 sm:px-4 lg:px-6 xl:px-8 py-3 sm:py-4 lg:py-6 xl:py-8 w-full">
        <div className="bg-white rounded-lg shadow-md p-3 sm:p-4 lg:p-6 xl:p-8">
          {existingAssessment && (
            <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-xs sm:text-sm font-medium text-blue-800 mb-2">Previous Assessment</p>
              <p className="text-sm sm:text-base text-blue-700">
                Your previous score: <span className="font-bold">{existingAssessment.score}%</span>
                {existingAssessment.score >= 70 ? (
                  <span className="ml-2 text-green-600 font-semibold">✓ Passed</span>
                ) : (
                  <span className="ml-2 text-red-600 font-semibold">✗ Failed</span>
                )}
              </p>
              <p className="text-xs text-blue-600 mt-1">
                You can retake the assessment to improve your score.
              </p>
            </div>
          )}

          <div className="mb-4 sm:mb-6">
            <h2 className="text-base sm:text-lg font-semibold text-gray-800 mb-2">Assessment Instructions</h2>
            <ul className="list-disc list-inside text-sm sm:text-base text-gray-600 space-y-1 sm:space-y-2">
              <li>Enter your assessment score (0-100)</li>
              <li>Passing score is 70% or higher</li>
              <li>You can retake the assessment if needed</li>
              <li>Upon passing, you'll be eligible for a certificate</li>
            </ul>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
            <div>
              <label htmlFor="score" className="block text-sm font-medium text-gray-700 mb-2">
                Assessment Score (0-100)
              </label>
              <input
                type="number"
                id="score"
                min="0"
                max="100"
                value={score}
                onChange={(e) => setScore(e.target.value)}
                className="w-full px-3 sm:px-4 py-2 text-sm sm:text-base border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter your score (0-100)"
                required
              />
              <p className="mt-1 text-xs text-gray-500">
                Enter your assessment score. Minimum passing score is 70%.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
              <button
                type="submit"
                disabled={isSubmitting}
                className={`flex-1 px-4 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base rounded-lg font-semibold text-white transition-colors ${
                  isSubmitting
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2'
                }`}
              >
                {isSubmitting ? 'Submitting...' : 'Submit Assessment'}
              </button>
              <button
                type="button"
                onClick={() => navigate(`/course/${courseId}`)}
                className="px-4 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default Assessment;

