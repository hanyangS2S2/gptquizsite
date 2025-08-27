/**
 * UI rendering functions and components
 * Handles all DOM rendering and user interface generation
 */

export class UI {
  constructor() {
    this.toastContainer = null;
  }

  /**
   * Initialize UI components
   */
  init() {
    this.toastContainer = document.getElementById('toast-container');
  }

  /**
   * Render unauthenticated home page
   */
  renderUnauthenticatedHome({ showAuthCTA = true } = {}) {
    return `
      <div class="main-content">
        <header class="header">
          <div class="container">
            <div class="header-content">
              <a href="#" class="logo">
                <i class="fas fa-brain" aria-hidden="true"></i>
                Random GK Quiz
              </a>
            </div>
          </div>
        </header>

        <div class="content">
          <div class="container">
            <div class="text-center" style="max-width: 800px; margin: 0 auto;">
              <h1>🧠 Test Your General Knowledge</h1>
              <p class="mb-xl" style="font-size: 1.125rem; color: var(--text-secondary);">
                Challenge yourself with fun quizzes across different subjects! Pick your favorite topic and start learning.
              </p>
              
              <div class="card">
                <h2>🎯 Choose Your Subject</h2>
                <div class="subject-selector" id="subject-selector">
                  <div class="subject-card" data-subject="Science">
                    <span class="emoji">🔬</span>
                    <span class="name">Science</span>
                  </div>
                  <div class="subject-card" data-subject="History">
                    <span class="emoji">🏛️</span>
                    <span class="name">History</span>
                  </div>
                  <div class="subject-card" data-subject="Geography">
                    <span class="emoji">🌍</span>
                    <span class="name">Geography</span>
                  </div>
                  <div class="subject-card" data-subject="Culture">
                    <span class="emoji">🎨</span>
                    <span class="name">Culture</span>
                  </div>
                  <div class="subject-card" data-subject="Sports">
                    <span class="emoji">⚽</span>
                    <span class="name">Sports</span>
                  </div>
                  <div class="subject-card" data-subject="Technology">
                    <span class="emoji">💻</span>
                    <span class="name">Technology</span>
                  </div>
                  <div class="subject-card selected" data-subject="mixed">
                    <span class="emoji">🎲</span>
                    <span class="name">Mixed Topics</span>
                  </div>
                </div>
                
                <div class="form-group">
                  <label for="question-count" class="form-label">Number of Questions</label>
                  <select id="question-count" class="form-select">
                    <option value="5">5 Questions (Quick)</option>
                    <option value="10" selected>10 Questions (Standard)</option>
                    <option value="20">20 Questions (Extended)</option>
                  </select>
                </div>
                
                <div class="form-group">
                  <label for="difficulty" class="form-label">Difficulty Level</label>
                  <select id="difficulty" class="form-select">
                    <option value="mixed" selected>Mixed Difficulty</option>
                    <option value="easy">Easy</option>
                    <option value="med">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                
                <button id="start-quiz-btn" class="btn btn-primary btn-lg">
                  <i class="fas fa-play" aria-hidden="true"></i>
                  Start Quiz Now!
                </button>
                
                ${showAuthCTA ? `
                  <p style="margin-top: 1rem; font-size: 0.875rem; color: var(--text-secondary);">
                    Want to track your progress?
                    <button id="sign-in-btn" class="btn-outline" style="border: none; background: none; color: var(--primary-color); text-decoration: underline; padding: 0;">
                      Sign in with Cognito
                    </button>
                  </p>
                ` : ''}
              </div>

              <div class="mt-xl">
                <h3>Features</h3>
                <div class="stats-grid">
                  <div class="stat-card">
                    <div class="stat-value">
                      <i class="fas fa-question-circle" aria-hidden="true"></i>
                    </div>
                    <div class="stat-label">Random Questions</div>
                    <p style="font-size: 0.875rem; margin-top: 0.5rem;">
                      Questions across multiple categories and difficulty levels
                    </p>
                  </div>
                  
                  <div class="stat-card">
                    <div class="stat-value">
                      <i class="fas fa-chart-line" aria-hidden="true"></i>
                    </div>
                    <div class="stat-label">Track Progress</div>
                    <p style="font-size: 0.875rem; margin-top: 0.5rem;">
                      Monitor your performance and improvement over time
                    </p>
                  </div>
                  
                  <div class="stat-card">
                    <div class="stat-value">
                      <i class="fas fa-lightbulb" aria-hidden="true"></i>
                    </div>
                    <div class="stat-label">Learn & Improve</div>
                    <p style="font-size: 0.875rem; margin-top: 0.5rem;">
                      Get explanations for correct answers to enhance learning
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Render authenticated home page
   */
  renderAuthenticatedHome(user) {
    const displayName = user.nickname || user.given_name || user.email;
    
    return `
      <div class="main-content">
        <header class="header">
          <div class="container">
            <div class="header-content">
              <a href="#" class="logo">
                <i class="fas fa-brain" aria-hidden="true"></i>
                Random GK Quiz
              </a>
              
              <div class="nav-buttons">
                <a href="#/profile" id="profile-link" class="btn btn-outline btn-sm">
                  <i class="fas fa-user" aria-hidden="true"></i>
                  My Profile
                </a>
                <button id="sign-out-btn" class="btn btn-secondary btn-sm">
                  <i class="fas fa-sign-out-alt" aria-hidden="true"></i>
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </header>

        <div class="content">
          <div class="container">
            <div class="text-center" style="max-width: 800px; margin: 0 auto;">
              <h1>🎉 Welcome back, ${this.escapeHtml(displayName)}!</h1>
              <p class="mb-xl" style="font-size: 1.125rem; color: var(--text-secondary);">
                Ready to test your knowledge? Choose your favorite subject and let's get started!
              </p>
              
              <div class="card">
                <h2>🎯 Choose Your Subject</h2>
                <div class="subject-selector" id="subject-selector">
                  <div class="subject-card" data-subject="Science">
                    <span class="emoji">🔬</span>
                    <span class="name">Science</span>
                  </div>
                  <div class="subject-card" data-subject="History">
                    <span class="emoji">🏛️</span>
                    <span class="name">History</span>
                  </div>
                  <div class="subject-card" data-subject="Geography">
                    <span class="emoji">🌍</span>
                    <span class="name">Geography</span>
                  </div>
                  <div class="subject-card" data-subject="Culture">
                    <span class="emoji">🎨</span>
                    <span class="name">Culture</span>
                  </div>
                  <div class="subject-card" data-subject="Sports">
                    <span class="emoji">⚽</span>
                    <span class="name">Sports</span>
                  </div>
                  <div class="subject-card" data-subject="Technology">
                    <span class="emoji">💻</span>
                    <span class="name">Technology</span>
                  </div>
                  <div class="subject-card selected" data-subject="mixed">
                    <span class="emoji">🎲</span>
                    <span class="name">Mixed Topics</span>
                  </div>
                </div>
                
                <div class="form-group">
                  <label for="question-count" class="form-label">Number of Questions</label>
                  <select id="question-count" class="form-select">
                    <option value="5">5 Questions (Quick)</option>
                    <option value="10" selected>10 Questions (Standard)</option>
                    <option value="20">20 Questions (Extended)</option>
                  </select>
                </div>
                
                <div class="form-group">
                  <label for="difficulty" class="form-label">Difficulty Level</label>
                  <select id="difficulty" class="form-select">
                    <option value="mixed" selected>Mixed Difficulty</option>
                    <option value="easy">Easy</option>
                    <option value="med">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                
                <button id="start-quiz-btn" class="btn btn-primary btn-lg">
                  <i class="fas fa-play" aria-hidden="true"></i>
                  Start Quiz
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Render quiz setup page
   */
  renderQuizSetup() {
    return `
      <div class="main-content">
        <header class="header">
          <div class="container">
            <div class="header-content">
              <a href="#" class="logo">
                <i class="fas fa-brain" aria-hidden="true"></i>
                Random GK Quiz
              </a>
              
              <div class="nav-buttons">
                <a href="#" class="btn btn-outline btn-sm">
                  <i class="fas fa-home" aria-hidden="true"></i>
                  Home
                </a>
              </div>
            </div>
          </div>
        </header>

        <div class="content">
          <div class="container">
            <div class="quiz-container">
              <div class="card">
                <h1>Quiz Setup</h1>
                <p class="mb-lg">Configure your quiz settings below:</p>
                
                <div class="form-group">
                  <label for="question-count" class="form-label">Number of Questions</label>
                  <select id="question-count" class="form-select">
                    <option value="5">5 Questions (Quick)</option>
                    <option value="10" selected>10 Questions (Standard)</option>
                    <option value="20">20 Questions (Extended)</option>
                  </select>
                </div>
                
                <div class="form-group">
                  <label for="difficulty" class="form-label">Difficulty Level</label>
                  <select id="difficulty" class="form-select">
                    <option value="mixed" selected>Mixed Difficulty</option>
                    <option value="easy">Easy</option>
                    <option value="med">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
                
                <button id="start-quiz-btn" class="btn btn-primary btn-lg">
                  <i class="fas fa-play" aria-hidden="true"></i>
                  Start Quiz
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Render quiz question
   */
  renderQuizQuestion(quiz) {
    const currentQuestion = quiz.questions[quiz.currentQuestionIndex];
    const progress = quiz.currentQuestionIndex + 1;
    const total = quiz.questions.length;
    const isAnswered = quiz.answeredQuestions.includes(quiz.currentQuestionIndex);
    
    const categoryEmoji = this.getCategoryEmoji(currentQuestion.category);
    const categoryBadge = this.getCategoryBadge(currentQuestion.category);
    const difficultyBadge = this.getDifficultyBadge(currentQuestion.difficulty);
    
    const choicesHtml = currentQuestion.choices.map((choice, index) => {
      const isSelected = quiz.selectedChoice === index;
      const selectedClass = isSelected ? 'selected' : '';
      const disabled = isAnswered ? 'disabled' : '';
      
      return `
        <button class="choice-btn ${selectedClass}" data-choice="${index}" ${disabled}>
          <strong>${String.fromCharCode(65 + index)}.</strong> ${this.escapeHtml(choice)}
        </button>
      `;
    }).join('');
    
    const progressPercentage = Math.round((progress / total) * 100);

    return `
      <div class="main-content">
        <header class="header">
          <div class="container">
            <div class="header-content">
              <a href="#" class="logo">
                <i class="fas fa-brain" aria-hidden="true"></i>
                Random GK Quiz
              </a>
              
              <div class="nav-buttons">
                <div class="quiz-progress">
                  Question ${progress} of ${total}
                </div>
              </div>
            </div>
          </div>
        </header>

        <div class="content">
          <div class="container">
            <div class="quiz-container">
              <div class="card">
                <div class="quiz-header">
                  <div>
                    ${categoryEmoji} ${categoryBadge}
                    ${difficultyBadge}
                  </div>
                  <div class="quiz-progress">
                    <div style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 0.25rem;">
                      Question ${progress} of ${total}
                    </div>
                    <div style="width: 200px; height: 8px; background: #e5e7eb; border-radius: 4px; overflow: hidden;">
                      <div style="width: ${progressPercentage}%; height: 100%; background: linear-gradient(90deg, var(--primary-color), var(--accent-color)); border-radius: 4px; transition: width 0.3s ease;"></div>
                    </div>
                  </div>
                </div>
                
                <div class="question-text" role="heading" aria-level="1" style="font-size: 1.375rem; line-height: 1.6; margin-bottom: 1.5rem; color: var(--text-primary);">
                  ${this.escapeHtml(currentQuestion.question)}
                </div>
                
                <div class="choices-container" role="radiogroup" aria-label="Answer choices">
                  ${choicesHtml}
                </div>
                
                <div class="text-center">
                  <button id="submit-answer-btn" class="btn btn-primary" 
                          ${!quiz.selectedChoice && quiz.selectedChoice !== 0 ? 'disabled' : ''} 
                          ${isAnswered ? 'style="display: none;"' : ''}>
                    <i class="fas fa-check" aria-hidden="true"></i>
                    Submit Answer
                  </button>
                  
                  <button id="next-question-btn" class="btn btn-primary" 
                          style="display: none;">
                    <i class="fas fa-arrow-right" aria-hidden="true"></i>
                    Next Question
                  </button>
                  
                  <button id="finish-quiz-btn" class="btn btn-success" 
                          style="display: none;">
                    <i class="fas fa-flag-checkered" aria-hidden="true"></i>
                    Finish Quiz
                  </button>
                </div>
                
                <div id="feedback-container" style="display: none;"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Render question feedback
   */
  renderQuestionFeedback(result) {
    const isCorrect = result.isCorrect;
    const feedbackClass = isCorrect ? 'feedback-correct' : 'feedback-incorrect';
    const icon = isCorrect ? 'fa-check-circle' : 'fa-times-circle';
    const title = isCorrect ? 'Correct!' : 'Incorrect';
    
    return `
      <div class="feedback-container ${feedbackClass}">
        <div class="feedback-title">
          <i class="fas ${icon}" aria-hidden="true"></i>
          ${title}
        </div>
        
        ${!isCorrect ? `
          <p>The correct answer was: <strong>${String.fromCharCode(65 + result.correctIndex)}</strong></p>
        ` : ''}
        
        ${result.explanation ? `
          <div class="explanation">
            <strong>Explanation:</strong> ${this.escapeHtml(result.explanation)}
          </div>
        ` : ''}
      </div>
    `;
  }

  /**
   * Render quiz results
   */
  renderQuizResults(quiz) {
    const score = quiz.finalScore || quiz.score;
    const total = quiz.totalQuestions || quiz.questions.length;
    const percentage = Math.round((score / total) * 100);
    
    let performanceMessage = '';
    let performanceClass = '';
    
    if (percentage >= 90) {
      performanceMessage = 'Excellent! Outstanding performance!';
      performanceClass = 'text-success';
    } else if (percentage >= 70) {
      performanceMessage = 'Good job! Well done!';
      performanceClass = 'text-success';
    } else if (percentage >= 50) {
      performanceMessage = 'Not bad! Keep practicing!';
      performanceClass = 'text-warning';
    } else {
      performanceMessage = 'Keep studying and try again!';
      performanceClass = 'text-error';
    }

    return `
      <div class="main-content">
        <header class="header">
          <div class="container">
            <div class="header-content">
              <a href="#" class="logo">
                <i class="fas fa-brain" aria-hidden="true"></i>
                Random GK Quiz
              </a>
            </div>
          </div>
        </header>

        <div class="content">
          <div class="container">
            <div class="quiz-container">
              <div class="card text-center">
                <h1>Quiz Complete!</h1>
                
                <div class="mt-lg mb-lg">
                  <div style="font-size: 4rem; color: var(--primary-color); margin-bottom: 1rem;">
                    ${percentage}%
                  </div>
                  <div style="font-size: 1.5rem; margin-bottom: 0.5rem;">
                    ${score} out of ${total} correct
                  </div>
                  <div class="${performanceClass}" style="font-size: 1.125rem; font-weight: 500;">
                    ${performanceMessage}
                  </div>
                </div>

                ${quiz.duration ? `
                  <div class="mb-lg" style="color: var(--text-secondary);">
                    <i class="fas fa-clock" aria-hidden="true"></i>
                    Completed in ${this.formatDuration(quiz.duration)}
                  </div>
                ` : ''}
                
                <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
                  <button id="play-again-btn" class="btn btn-primary">
                    <i class="fas fa-redo" aria-hidden="true"></i>
                    Play Again
                  </button>
                  
                  <button id="home-btn" class="btn btn-outline">
                    <i class="fas fa-home" aria-hidden="true"></i>
                    Back to Home
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Render user profile page
   */
  renderProfile(profile) {
    const accuracyRate = profile.totalQuestions > 0 
      ? Math.round((profile.totalCorrect / profile.totalQuestions) * 100) 
      : 0;

    const recentGamesHtml = profile.recentGames && profile.recentGames.length > 0
      ? profile.recentGames.map(game => {
          const percentage = Math.round((game.score / game.total) * 100);
          const date = new Date(game.finishedAt).toLocaleDateString();
          
          return `
            <div class="game-item">
              <div>
                <div class="game-score">${game.score}/${game.total} (${percentage}%)</div>
                <div class="game-date">${date}</div>
              </div>
              <div style="color: var(--text-secondary);">
                <i class="fas fa-calendar" aria-hidden="true"></i>
              </div>
            </div>
          `;
        }).join('')
      : '<div class="text-center" style="padding: 2rem; color: var(--text-secondary);">No recent games found. Take a quiz to see your history here!</div>';

    return `
      <div class="main-content">
        <header class="header">
          <div class="container">
            <div class="header-content">
              <a href="#" class="logo">
                <i class="fas fa-brain" aria-hidden="true"></i>
                Random GK Quiz
              </a>
              
              <div class="nav-buttons">
                <button id="home-btn" class="btn btn-outline btn-sm">
                  <i class="fas fa-home" aria-hidden="true"></i>
                  Home
                </button>
              </div>
            </div>
          </div>
        </header>

        <div class="content">
          <div class="container">
            <h1>My Profile</h1>
            
            <div class="stats-grid">
              <div class="stat-card">
                <div class="stat-value">${profile.totalGames}</div>
                <div class="stat-label">Total Games</div>
              </div>
              
              <div class="stat-card">
                <div class="stat-value">${profile.totalQuestions}</div>
                <div class="stat-label">Questions Answered</div>
              </div>
              
              <div class="stat-card">
                <div class="stat-value">${profile.totalCorrect}</div>
                <div class="stat-label">Correct Answers</div>
              </div>
              
              <div class="stat-card">
                <div class="stat-value">${accuracyRate}%</div>
                <div class="stat-label">Accuracy Rate</div>
              </div>
            </div>
            
            <div class="recent-games">
              <h2>Recent Games</h2>
              <div class="card">
                ${recentGamesHtml}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Render error page
   */
  renderError(title, message) {
    return `
      <div class="main-content">
        <div class="content">
          <div class="container">
            <div class="error-container">
              <div class="error-icon">
                <i class="fas fa-exclamation-triangle" aria-hidden="true"></i>
              </div>
              <h1 class="error-title">${this.escapeHtml(title)}</h1>
              <p class="error-message">${this.escapeHtml(message)}</p>
              <button id="home-btn" class="btn btn-primary">
                <i class="fas fa-home" aria-hidden="true"></i>
                Go Home
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Render 404 page
   */
  render404() {
    return `
      <div class="main-content">
        <div class="content">
          <div class="container">
            <div class="error-container">
              <div class="error-icon">
                <i class="fas fa-question-circle" aria-hidden="true"></i>
              </div>
              <h1 class="error-title">Page Not Found</h1>
              <p class="error-message">The page you're looking for doesn't exist.</p>
              <button id="home-btn" class="btn btn-primary">
                <i class="fas fa-home" aria-hidden="true"></i>
                Go Home
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Show toast notification
   */
  showToast(message, type = 'info', duration = 5000) {
    if (!this.toastContainer) {
      return;
    }

    const toastId = 'toast-' + Date.now();
    const icons = {
      success: 'fa-check-circle',
      error: 'fa-exclamation-circle',
      warning: 'fa-exclamation-triangle',
      info: 'fa-info-circle'
    };

    const icon = icons[type] || icons.info;

    const toast = document.createElement('div');
    toast.id = toastId;
    toast.className = `toast ${type}`;
    toast.innerHTML = `
      <div style="color: var(--${type}-color);">
        <i class="fas ${icon}" aria-hidden="true"></i>
      </div>
      <div class="toast-content">
        <div class="toast-message">${this.escapeHtml(message)}</div>
      </div>
      <button class="toast-close" aria-label="Close notification">
        <i class="fas fa-times" aria-hidden="true"></i>
      </button>
    `;

    // Add close event listener
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => {
      this.removeToast(toastId);
    });

    // Add to container
    this.toastContainer.appendChild(toast);

    // Auto-remove after duration
    if (duration > 0) {
      setTimeout(() => {
        this.removeToast(toastId);
      }, duration);
    }
  }

  /**
   * Remove toast notification
   */
  removeToast(toastId) {
    const toast = document.getElementById(toastId);
    if (toast) {
      toast.style.animation = 'toast-slide-out 0.3s ease forwards';
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }
  }

  /**
   * Get category emoji
   */
  getCategoryEmoji(category) {
    const emojis = {
      'Science': '🔬',
      'History': '🏛️',
      'Geography': '🌍',
      'Culture': '🎨',
      'Sports': '⚽',
      'Technology': '💻'
    };
    return emojis[category] || '🧠';
  }

  /**
   * Get category badge HTML
   */
  getCategoryBadge(category) {
    const displayName = category || 'General';
    return `<span class="category-badge">${this.escapeHtml(displayName)}</span>`;
  }

  /**
   * Get difficulty badge HTML
   */
  getDifficultyBadge(difficulty) {
    const difficultyClass = `difficulty-${difficulty}`;
    const displayName = difficulty === 'med' ? 'Medium' : 
                       difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
    
    return `<span class="difficulty-badge ${difficultyClass}">${displayName}</span>`;
  }

  /**
   * Format duration in seconds to human readable format
   */
  formatDuration(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (minutes > 0) {
      return `${minutes}m ${remainingSeconds}s`;
    }
    return `${remainingSeconds}s`;
  }

  /**
   * Format duration helper (duplicate removed)
   */
  formatDuration(seconds) {
    if (seconds < 60) {
      return `${seconds} seconds`;
    } else if (seconds < 3600) {
      const minutes = Math.floor(seconds / 60);
      const remainingSeconds = seconds % 60;
      return remainingSeconds > 0 
        ? `${minutes}m ${remainingSeconds}s`
        : `${minutes} minutes`;
    } else {
      const hours = Math.floor(seconds / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      return minutes > 0 
        ? `${hours}h ${minutes}m`
        : `${hours} hours`;
    }
  }

  /**
   * Escape HTML to prevent XSS
   */
  escapeHtml(text) {
    if (typeof text !== 'string') {
      return '';
    }
    
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Create loading skeleton
   */
  renderLoadingSkeleton(type = 'default') {
    switch (type) {
      case 'quiz':
        return `
          <div class="card">
            <div class="skeleton skeleton-title"></div>
            <div class="skeleton skeleton-text"></div>
            <div class="skeleton skeleton-text"></div>
            <div class="skeleton skeleton-button"></div>
          </div>
        `;
      
      case 'profile':
        return `
          <div class="stats-grid">
            ${Array(4).fill().map(() => `
              <div class="stat-card">
                <div class="skeleton skeleton-title"></div>
                <div class="skeleton skeleton-text"></div>
              </div>
            `).join('')}
          </div>
        `;
      
      default:
        return `
          <div class="loading-container">
            <div class="loading-spinner"></div>
            <p>Loading...</p>
          </div>
        `;
    }
  }
}
