import { API_BASE_URL, API_ENDPOINTS } from '../config/api';

/**
 * API Service Utility
 * Handles all API requests with proper error handling and token management
 */

class ApiService {
  constructor() {
    this.baseURL = API_BASE_URL;
  }

  /**
   * Get authentication token from localStorage
   */
  getToken() {
    return localStorage.getItem('token');
  }

  /**
   * Get default headers for API requests
   */
  getHeaders(includeAuth = false) {
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    if (includeAuth) {
      const token = this.getToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    return headers;
  }

  /**
   * Handle API response
   */
  async handleResponse(response) {
    const contentType = response.headers.get('content-type');
    const isJson = contentType && contentType.includes('application/json');
    
    let data;
    try {
      if (isJson) {
        data = await response.json();
      } else {
        const text = await response.text();
        data = text ? { message: text } : { message: 'An error occurred' };
      }
    } catch (parseError) {
      // If JSON parsing fails, create a default error object
      data = { message: `HTTP error! status: ${response.status}` };
    }

    if (!response.ok) {
      // Handle validation errors from Laravel
      if (data.errors) {
        const error = new Error(data.message || 'Validation failed');
        error.errors = data.errors;
        error.status = response.status;
        throw error;
      }
      
      // Handle other error messages
      const error = new Error(data.message || `HTTP error! status: ${response.status}`);
      error.status = response.status;
      throw error;
    }

    return data;
  }

  /**
   * Make API request
   */
  async request(endpoint, options = {}) {
    const {
      method = 'GET',
      body = null,
      headers = {},
      includeAuth = false,
      isFormData = false,
    } = options;

    const url = `${this.baseURL}${endpoint}`;
    const defaultHeaders = this.getHeaders(includeAuth);

    const config = {
      method,
      headers: {
        ...defaultHeaders,
        ...headers,
      },
      credentials: 'include', // Important for CORS with credentials
    };

    // If FormData, don't set Content-Type header (browser will set it with boundary)
    if (isFormData && body instanceof FormData) {
      // Remove Content-Type header for FormData - browser will set it automatically
      delete config.headers['Content-Type'];
      config.body = body;
    } else if (body) {
      config.body = JSON.stringify(body);
    }

    try {
      console.log('Making API request:', { url, method, body: body ? 'present' : 'none', isFormData });
      const response = await fetch(url, config);
      console.log('API response received:', { status: response.status, statusText: response.statusText });
      return await this.handleResponse(response);
    } catch (error) {
      // Network error or other fetch errors
      console.error('API Request failed:', {
        url,
        method,
        error: error.message,
        errorName: error.name,
        baseURL: this.baseURL,
      });
      
      if (error.name === 'TypeError' && (error.message.includes('fetch') || error.message.includes('Failed to fetch'))) {
        const errorMessage = `Network error: Unable to connect to the server at ${this.baseURL}. Please ensure the backend server is running.`;
        throw new Error(errorMessage);
      }
      throw error;
    }
  }

  /**
   * Login user
   */
  async login(email, password) {
    return this.request(API_ENDPOINTS.login, {
      method: 'POST',
      body: { email, password },
    });
  }

  /**
   * Register new user
   */
  async register(userData) {
    return this.request(API_ENDPOINTS.register, {
      method: 'POST',
      body: userData,
    });
  }

  /**
   * Logout user
   */
  async logout() {
    return this.request(API_ENDPOINTS.logout, {
      method: 'POST',
      includeAuth: true,
    });
  }

  /**
   * Get current user
   */
  async getCurrentUser() {
    return this.request(API_ENDPOINTS.user, {
      includeAuth: true,
    });
  }
}

// Export singleton instance
export default new ApiService();

