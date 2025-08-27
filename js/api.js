/**
 * API client for communicating with AWS API Gateway
 * Handles all HTTP requests with proper authentication and error handling
 */

import { CONFIG } from './config.js';
import { MockAPI } from './mock.js';

export class API {
  constructor() {
    this.baseUrl = CONFIG.API_BASE_URL;
    this.useMockAPI = CONFIG.USE_MOCK_API;
    
    if (this.useMockAPI) {
      console.log('Using mock API for development');
      this.mockAPI = new MockAPI();
    }
  }

  /**
   * Set authentication instance
   */
  setAuth(auth) {
    this.auth = auth;
  }

  /**
   * Create a new quiz
   */
  async createQuiz(options = {}) {
    const payload = {
      count: options.count || 10,
      difficulty: options.difficulty || 'mixed',
      subject: options.subject || 'mixed'
    };

    if (this.useMockAPI) {
      return this.mockAPI.createQuiz(payload);
    }

    return this.makeRequest('POST', '/quiz/new', payload);
  }

  /**
   * Submit an answer for a quiz question
   */
  async submitAnswer(data) {
    const payload = {
      gameId: data.gameId,
      questionIndex: data.questionIndex,
      choice: data.choice
    };

    if (this.useMockAPI) {
      return this.mockAPI.submitAnswer(payload);
    }

    return this.makeRequest('POST', '/quiz/answer', payload);
  }

  /**
   * Finish a quiz and get final results
   */
  async finishQuiz(data) {
    const payload = {
      gameId: data.gameId
    };

    if (this.useMockAPI) {
      return this.mockAPI.finishQuiz(payload);
    }

    return this.makeRequest('POST', '/quiz/finish', payload);
  }

  /**
   * Get user profile and statistics
   */
  async getUserProfile() {
    if (this.useMockAPI) {
      return this.mockAPI.getUserProfile();
    }

    return this.makeRequest('GET', '/user/profile');
  }

  /**
   * Make HTTP request with proper authentication and error handling
   */
  async makeRequest(method, endpoint, body = null) {
    try {
      const url = `${this.baseUrl}${endpoint}`;
      
      // Get authentication token
      let token = null;
      if (this.auth) {
        token = await this.auth.getIdToken();
      }

      // Build request options
      const options = {
        method,
        headers: {
          'Content-Type': 'application/json'
        }
      };

      // Add authentication header if token is available
      if (token) {
        options.headers['Authorization'] = `Bearer ${token}`;
      }

      // Add body for POST/PUT requests
      if (body && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
        options.body = JSON.stringify(body);
      }

      console.log(`Making ${method} request to ${url}`);

      // Make the request
      const response = await fetch(url, options);

      // Handle different response status codes
      await this.handleResponse(response);

      // Parse and return JSON response
      const data = await response.json();
      console.log(`${method} ${endpoint} response:`, data);
      
      return data;

    } catch (error) {
      console.error(`API request failed: ${method} ${endpoint}`, error);
      throw this.handleError(error);
    }
  }

  /**
   * Handle HTTP response status codes
   */
  async handleResponse(response) {
    if (response.ok) {
      return; // Success
    }

    // Handle specific error status codes
    switch (response.status) {
      case 401:
        // Unauthorized - clear auth and redirect to login
        if (this.auth) {
          this.auth.clearTokens();
        }
        throw new APIError('Authentication required. Please sign in again.', 401);

      case 403:
        // Forbidden
        throw new APIError('You don\'t have permission to perform this action.', 403);

      case 404:
        // Not found
        throw new APIError('The requested resource was not found.', 404);

      case 429:
        // Too many requests
        throw new APIError('Too many requests. Please try again later.', 429);

      case 500:
        // Internal server error
        throw new APIError('Internal server error. Please try again later.', 500);

      case 502:
      case 503:
      case 504:
        // Service unavailable
        throw new APIError('Service temporarily unavailable. Please try again later.', response.status);

      default:
        // Generic error
        let errorMessage = 'An unexpected error occurred.';
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorData.error || errorMessage;
        } catch (e) {
          // Ignore JSON parsing errors
        }
        throw new APIError(errorMessage, response.status);
    }
  }

  /**
   * Handle and transform errors
   */
  handleError(error) {
    if (error instanceof APIError) {
      return error;
    }

    // Handle network errors
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return new APIError(
        'Network error. Please check your internet connection and try again.',
        0,
        'NETWORK_ERROR'
      );
    }

    // Handle CORS errors
    if (error.message.includes('CORS')) {
      return new APIError(
        'CORS error. Please check the API configuration.',
        0,
        'CORS_ERROR'
      );
    }

    // Handle timeout errors
    if (error.name === 'AbortError') {
      return new APIError(
        'Request timed out. Please try again.',
        0,
        'TIMEOUT_ERROR'
      );
    }

    // Generic error
    return new APIError(
      error.message || 'An unexpected error occurred.',
      0,
      'UNKNOWN_ERROR'
    );
  }

  /**
   * Check if the API is available
   */
  async healthCheck() {
    try {
      if (this.useMockAPI) {
        return { status: 'ok', mock: true };
      }

      const response = await fetch(`${this.baseUrl}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        return { status: 'ok', mock: false };
      } else {
        throw new Error('Health check failed');
      }
    } catch (error) {
      throw new APIError('API health check failed', 0, 'HEALTH_CHECK_FAILED');
    }
  }

  /**
   * Retry a request with exponential backoff
   */
  async retryRequest(requestFn, maxRetries = 3, baseDelay = 1000) {
    let lastError;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await requestFn();
      } catch (error) {
        lastError = error;

        // Don't retry for certain error types
        if (error instanceof APIError) {
          if (error.status >= 400 && error.status < 500) {
            // Client errors (4xx) - don't retry
            throw error;
          }
        }

        // Don't retry on last attempt
        if (attempt === maxRetries) {
          break;
        }

        // Calculate delay with exponential backoff
        const delay = baseDelay * Math.pow(2, attempt - 1);
        console.log(`Request failed, retrying in ${delay}ms... (attempt ${attempt}/${maxRetries})`);
        
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw lastError;
  }
}

/**
 * Custom API Error class
 */
class APIError extends Error {
  constructor(message, status = 0, code = 'API_ERROR') {
    super(message);
    this.name = 'APIError';
    this.status = status;
    this.code = code;
    this.timestamp = new Date().toISOString();
  }

  /**
   * Check if error is retryable
   */
  isRetryable() {
    // Retry on server errors (5xx) and network errors
    return this.status >= 500 || this.status === 0;
  }

  /**
   * Check if error requires authentication
   */
  requiresAuth() {
    return this.status === 401;
  }

  /**
   * Get user-friendly error message
   */
  getUserMessage() {
    switch (this.code) {
      case 'NETWORK_ERROR':
        return 'Please check your internet connection and try again.';
      case 'CORS_ERROR':
        return 'Unable to connect to the server. Please try again later.';
      case 'TIMEOUT_ERROR':
        return 'The request timed out. Please try again.';
      default:
        return this.message;
    }
  }
}

// Export APIError for use in other modules
export { APIError };
