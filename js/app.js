/**
 * Main application entry point
 * Bootstraps the router, authentication, and handles initial render
 */

import { Router } from './router.js';
import { Auth } from './auth.js';
import { API } from './api.js';
import { UI } from './ui.js';
import { State } from './state.js';

class App {
  constructor() {
    this.router = new Router();
    this.auth = new Auth();
    this.api = new API();
    this.ui = new UI();
    this.state = new State();
    
    this.isInitialized = false;
  }

  /**
   * Initialize the application
   */
  async init() {
    try {
      console.log('Initializing Random General Knowledge Quiz App...');
      
      // Show loading state
      this.showLoading();
      
      // Initialize authentication
      await this.auth.init();
      
      // Set auth instance on API
      this.api.setAuth(this.auth);
      
      // Handle OAuth callback if present
      await this.handleAuthCallback();
      
      // Set up router event handlers
      this.setupRouterHandlers();
      
      // Set up global event handlers
      this.setupGlobalHandlers();
      
      // Initialize UI
      this.ui.init();
      
      // Start routing
      this.router.init();
      
      this.isInitialized = true;
      this.hideLoading();
      
      console.log('App initialized successfully');
      
    } catch (error) {
      console.error('Failed to initialize app:', error);
      this.handleInitError(error);
    }
  }

  /**
   * Handle OAuth callback from Cognito
   */
  async handleAuthCallback() {
    const urlParams = new URLSearchParams(window.location.search);
    const code = urlParams.get('code');
    const error = urlParams.get('error');
    
    if (error) {
      console.error('OAuth error:', error);
      this.ui.showToast('Authentication failed', 'error');
      // Clear URL parameters
      window.history.replaceState({}, document.title, window.location.pathname);
      return;
    }
    
    if (code) {
      try {
        console.log('Handling OAuth callback...');
        await this.auth.handleCallback(code);
        this.ui.showToast('Successfully signed in!', 'success');
        
        // Clear URL parameters and redirect to home
        window.history.replaceState({}, document.title, window.location.pathname);
        this.router.navigate('/');
        
      } catch (error) {
        console.error('Failed to handle OAuth callback:', error);
        this.ui.showToast('Failed to complete sign in', 'error');
        // Clear URL parameters
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }

  /**
   * Set up router event handlers
   */
  setupRouterHandlers() {
    // Listen for route changes
    this.router.on('beforeRouteChange', (route) => {
      console.log('Navigating to:', route);
      
      // Check authentication for protected routes
      if (this.isProtectedRoute(route) && !this.auth.isAuthenticated()) {
        console.log('Redirecting to home - authentication required');
        this.ui.showToast('Please sign in to access this page', 'warning');
        this.router.navigate('/');
        return false; // Prevent navigation
      }
      
      return true;
    });

    this.router.on('routeChange', async (route) => {
      try {
        await this.renderRoute(route);
      } catch (error) {
        console.error('Failed to render route:', error);
        this.ui.showError('Failed to load page', error.message);
      }
    });
  }

  /**
   * Set up global event handlers
   */
  setupGlobalHandlers() {
    // Handle keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      // Escape key closes modals/overlays
      if (e.key === 'Escape') {
        this.hideLoading();
      }
    });

    // Handle network status changes
    window.addEventListener('online', () => {
      this.ui.showToast('Connection restored', 'success');
    });

    window.addEventListener('offline', () => {
      this.ui.showToast('Connection lost - some features may not work', 'warning');
    });

    // Handle unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      console.error('Unhandled promise rejection:', event.reason);
      this.ui.showToast('An unexpected error occurred', 'error');
    });

    // Handle global errors
    window.addEventListener('error', (event) => {
      console.error('Global error:', event.error);
      this.ui.showToast('An unexpected error occurred', 'error');
    });
  }

  /**
   * Check if a route requires authentication
   */
  isProtectedRoute(route) {
    // mock API 사용 시엔 프로필만 보호
    if (this.api?.useMockAPI) {
      return route === '/profile';
    }
    // 실서비스 땐 퀴즈/프로필 보호
    return route === '/quiz' || route === '/profile';
  }

  /**
   * Render the current route
   */
  async renderRoute(route) {
    const appContainer = document.getElementById('app');
    
    switch (route) {
      case '/':
        await this.renderHome(appContainer);
        break;
      case '/quiz':
        await this.renderQuiz(appContainer);
        break;
      case '/profile':
        await this.renderProfile(appContainer);
        break;
      default:
        this.render404(appContainer);
        break;
    }
  }

  /**
   * Render home page
   */
  async renderHome(container) {
    const isAuthenticated = this.auth.isAuthenticated();
    
    if (isAuthenticated) {
      // Show authenticated home page
      const user = await this.auth.getCurrentUser();
      container.innerHTML = this.ui.renderAuthenticatedHome(user);
    } else {
      // Show unauthenticated home page
      const showAuthCTA = !this.api.useMockAPI; // mock이면 숨김
      container.innerHTML = this.ui.renderUnauthenticatedHome({ showAuthCTA });
    }

    // Set up event handlers
    this.setupHomeHandlers();
  }

  /**
   * Render quiz page
   */
  async renderQuiz(container) {
    const currentQuiz = this.state.getCurrentQuiz();
    
    if (!currentQuiz) {
      // No active quiz, show quiz setup
      container.innerHTML = this.ui.renderQuizSetup();
      this.setupQuizSetupHandlers();
    } else {
      // Active quiz, show current question or results
      if (currentQuiz.finished) {
        container.innerHTML = this.ui.renderQuizResults(currentQuiz);
        this.setupQuizResultsHandlers();
      } else {
        container.innerHTML = this.ui.renderQuizQuestion(currentQuiz);
        this.setupQuizQuestionHandlers();
      }
    }
  }

  /**
   * Render profile page
   */
  async renderProfile(container) {
    try {
      this.showLoading();
      
      const profile = await this.api.getUserProfile();
      container.innerHTML = this.ui.renderProfile(profile);
      this.setupProfileHandlers();
      
    } catch (error) {
      console.error('Failed to load profile:', error);
      container.innerHTML = this.ui.renderError('Failed to load profile', error.message);
    } finally {
      this.hideLoading();
    }
  }

  /**
   * Render 404 page
   */
  render404(container) {
    container.innerHTML = this.ui.render404();
    this.setup404Handlers();
  }

  /**
   * Set up home page event handlers
   */
  setupHomeHandlers() {
    // Subject selection
    const subjectCards = document.querySelectorAll('.subject-card');
    subjectCards.forEach(card => {
      card.addEventListener('click', () => {
        // Remove selected class from all cards
        subjectCards.forEach(c => c.classList.remove('selected'));
        // Add selected class to clicked card
        card.classList.add('selected');
      });
    });

    // Sign in button
    const signInBtn = document.getElementById('sign-in-btn');
    if (signInBtn) {
      signInBtn.addEventListener('click', () => {
        this.auth.login();
      });
    }

    // Sign out button
    const signOutBtn = document.getElementById('sign-out-btn');
    if (signOutBtn) {
      signOutBtn.addEventListener('click', async () => {
        try {
          await this.auth.logout();
          this.ui.showToast('Successfully signed out', 'success');
          this.router.navigate('/');
        } catch (error) {
          console.error('Failed to sign out:', error);
          this.ui.showToast('Failed to sign out', 'error');
        }
      });
    }

    // Start quiz button
    const startQuizBtn = document.getElementById('start-quiz-btn');
    if (startQuizBtn) {
      startQuizBtn.addEventListener('click', async () => {
        try {
          this.showLoading();
          
          const count = parseInt(document.getElementById('question-count').value);
          const difficulty = document.getElementById('difficulty').value;
          const selectedSubject = document.querySelector('.subject-card.selected')?.dataset.subject || 'mixed';
          
          const quiz = await this.api.createQuiz({ count, difficulty, subject: selectedSubject });
          this.state.initializeQuiz(quiz);
          
          this.router.navigate('/quiz');
          
        } catch (error) {
          console.error('Failed to start quiz:', error);
          this.ui.showToast('Failed to start quiz', 'error');
        } finally {
          this.hideLoading();
        }
      });
    }

    // Profile link
    const profileLink = document.getElementById('profile-link');
    if (profileLink) {
      profileLink.addEventListener('click', (e) => {
        e.preventDefault();
        this.router.navigate('/profile');
      });
    }
  }

  /**
   * Set up quiz setup event handlers
   */
  setupQuizSetupHandlers() {
    // Subject selection
    const subjectCards = document.querySelectorAll('.subject-card');
    subjectCards.forEach(card => {
      card.addEventListener('click', () => {
        // Remove selected class from all cards
        subjectCards.forEach(c => c.classList.remove('selected'));
        // Add selected class to clicked card
        card.classList.add('selected');
      });
    });
    
    const startBtn = document.getElementById('start-quiz-btn');
    if (startBtn) {
      startBtn.addEventListener('click', async () => {
        try {
          this.showLoading();
          
          const count = parseInt(document.getElementById('question-count').value);
          const difficulty = document.getElementById('difficulty').value;
          const selectedSubject = document.querySelector('.subject-card.selected')?.dataset.subject || 'mixed';
          
          const quiz = await this.api.createQuiz({ count, difficulty, subject: selectedSubject });
          this.state.initializeQuiz(quiz);
          
          // Re-render the quiz page with the new quiz
          await this.renderQuiz(document.getElementById('app'));
          
        } catch (error) {
          console.error('Failed to start quiz:', error);
          this.ui.showToast('Failed to start quiz', 'error');
        } finally {
          this.hideLoading();
        }
      });
    }
  }

  /**
   * Set up quiz question event handlers
   */
  setupQuizQuestionHandlers() {
    const choiceBtns = document.querySelectorAll('.choice-btn');
    choiceBtns.forEach((btn, index) => {
      btn.addEventListener('click', () => {
        this.selectChoice(index);
      });
    });

    const submitBtn = document.getElementById('submit-answer-btn');
    if (submitBtn) {
      submitBtn.addEventListener('click', () => {
        this.submitAnswer();
      });
    }

    const nextBtn = document.getElementById('next-question-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        this.nextQuestion();
      });
    }

    const finishBtn = document.getElementById('finish-quiz-btn');
    if (finishBtn) {
      finishBtn.addEventListener('click', () => {
        this.finishQuiz();
      });
    }
  }

  /**
   * Set up quiz results event handlers
   */
  setupQuizResultsHandlers() {
    const playAgainBtn = document.getElementById('play-again-btn');
    if (playAgainBtn) {
      playAgainBtn.addEventListener('click', () => {
        this.state.clearCurrentQuiz();
        this.router.navigate('/quiz');
      });
    }

    const homeBtn = document.getElementById('home-btn');
    if (homeBtn) {
      homeBtn.addEventListener('click', () => {
        this.state.clearCurrentQuiz();
        this.router.navigate('/');
      });
    }
  }

  /**
   * Set up profile page event handlers
   */
  setupProfileHandlers() {
    const homeBtn = document.getElementById('home-btn');
    if (homeBtn) {
      homeBtn.addEventListener('click', () => {
        this.router.navigate('/');
      });
    }
  }

  /**
   * Set up 404 page event handlers
   */
  setup404Handlers() {
    const homeBtn = document.getElementById('home-btn');
    if (homeBtn) {
      homeBtn.addEventListener('click', () => {
        this.router.navigate('/');
      });
    }
  }

  /**
   * Select a quiz choice
   */
  selectChoice(index) {
    const quiz = this.state.getCurrentQuiz();
    if (!quiz || quiz.answeredQuestions.includes(quiz.currentQuestionIndex)) {
      return; // Already answered or no quiz
    }

    // Update visual selection
    const choiceBtns = document.querySelectorAll('.choice-btn');
    choiceBtns.forEach((btn, i) => {
      btn.classList.toggle('selected', i === index);
    });

    // Store selection
    quiz.selectedChoice = index;
    this.state.setCurrentQuiz(quiz);

    // Enable submit button
    const submitBtn = document.getElementById('submit-answer-btn');
    if (submitBtn) {
      submitBtn.disabled = false;
    }
  }

  /**
   * Submit the current answer
   */
  async submitAnswer() {
    try {
      const quiz = this.state.getCurrentQuiz();
      if (!quiz || typeof quiz.selectedChoice !== 'number') {
        return;
      }

      this.showLoading();

      const result = await this.api.submitAnswer({
        gameId: quiz.gameId,
        questionIndex: quiz.currentQuestionIndex,
        choice: quiz.selectedChoice
      });

      // Update quiz state
      quiz.answeredQuestions.push(quiz.currentQuestionIndex);
      quiz.answers.push({
        questionIndex: quiz.currentQuestionIndex,
        selectedChoice: quiz.selectedChoice,
        isCorrect: result.isCorrect,
        correctIndex: result.correctIndex,
        explanation: result.explanation
      });

      if (result.isCorrect) {
        quiz.score++;
      }

      this.state.setCurrentQuiz(quiz);

      // Show feedback
      this.showQuestionFeedback(result);

    } catch (error) {
      console.error('Failed to submit answer:', error);
      this.ui.showToast('Failed to submit answer', 'error');
    } finally {
      this.hideLoading();
    }
  }

  /**
   * Show feedback for the current question
   */
  showQuestionFeedback(result) {
    const feedbackContainer = document.getElementById('feedback-container');
    if (feedbackContainer) {
      feedbackContainer.innerHTML = this.ui.renderQuestionFeedback(result);
      feedbackContainer.style.display = 'block';
    }

    // Update choice button styles
    const choiceBtns = document.querySelectorAll('.choice-btn');
    choiceBtns.forEach((btn, index) => {
      btn.disabled = true;
      if (index === result.correctIndex) {
        btn.classList.add('correct');
      } else if (index === this.state.getCurrentQuiz().selectedChoice && !result.isCorrect) {
        btn.classList.add('incorrect');
      }
    });

    // Hide submit button, show next/finish button
    const submitBtn = document.getElementById('submit-answer-btn');
    if (submitBtn) {
      submitBtn.style.display = 'none';
    }

    const quiz = this.state.getCurrentQuiz();
    const isLastQuestion = quiz.currentQuestionIndex >= quiz.questions.length - 1;
    
    if (isLastQuestion) {
      const finishBtn = document.getElementById('finish-quiz-btn');
      if (finishBtn) {
        finishBtn.style.display = 'block';
      }
    } else {
      const nextBtn = document.getElementById('next-question-btn');
      if (nextBtn) {
        nextBtn.style.display = 'block';
      }
    }
  }

  /**
   * Move to the next question
   */
  nextQuestion() {
    const quiz = this.state.getCurrentQuiz();
    if (!quiz) return;

    quiz.currentQuestionIndex++;
    quiz.selectedChoice = null;
    this.state.setCurrentQuiz(quiz);

    // Re-render the quiz question
    this.renderQuiz(document.getElementById('app'));
  }

  /**
   * Finish the quiz
   */
  async finishQuiz() {
    try {
      this.showLoading();

      const quiz = this.state.getCurrentQuiz();
      const result = await this.api.finishQuiz({ gameId: quiz.gameId });

      // Update quiz with final results
      quiz.finished = true;
      quiz.finalScore = result.score;
      quiz.totalQuestions = result.total;
      quiz.duration = result.durationSec;
      quiz.finishedAt = result.finishedAt;

      this.state.setCurrentQuiz(quiz);

      // Re-render to show results
      await this.renderQuiz(document.getElementById('app'));

    } catch (error) {
      console.error('Failed to finish quiz:', error);
      this.ui.showToast('Failed to finish quiz', 'error');
    } finally {
      this.hideLoading();
    }
  }

  /**
   * Show loading overlay
   */
  showLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
      overlay.setAttribute('aria-hidden', 'false');
    }
  }

  /**
   * Hide loading overlay
   */
  hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
      overlay.setAttribute('aria-hidden', 'true');
    }
  }

  /**
   * Handle initialization error
   */
  handleInitError(error) {
    const appContainer = document.getElementById('app');
    if (appContainer) {
      appContainer.innerHTML = this.ui.renderError(
        'Failed to load application',
        'Please refresh the page to try again.'
      );
    }
    this.hideLoading();
  }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  
  // Make app instance globally available for debugging
  window.quizApp = app;
  
  app.init().catch(console.error);
});
