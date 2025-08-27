/**
 * Application state management
 * Handles quiz state, user state, and session persistence
 */

export class State {
  constructor() {
    this.currentQuiz = null;
    this.user = null;
    this.appSettings = {
      theme: 'light',
      soundEnabled: true,
      animationsEnabled: true
    };
    
    // Load persisted state
    this.loadFromStorage();
  }

  /**
   * Get current quiz state
   */
  getCurrentQuiz() {
    return this.currentQuiz;
  }

  /**
   * Set current quiz state
   */
  setCurrentQuiz(quiz) {
    this.currentQuiz = quiz;
    this.saveToStorage();
  }

  /**
   * Clear current quiz
   */
  clearCurrentQuiz() {
    this.currentQuiz = null;
    this.saveToStorage();
  }

  /**
   * Update quiz with new data
   */
  updateQuiz(updates) {
    if (this.currentQuiz) {
      this.currentQuiz = { ...this.currentQuiz, ...updates };
      this.saveToStorage();
    }
  }

  /**
   * Get user state
   */
  getUser() {
    return this.user;
  }

  /**
   * Set user state
   */
  setUser(user) {
    this.user = user;
    this.saveToStorage();
  }

  /**
   * Clear user state
   */
  clearUser() {
    this.user = null;
    this.saveToStorage();
  }

  /**
   * Get app settings
   */
  getSettings() {
    return { ...this.appSettings };
  }

  /**
   * Update app settings
   */
  updateSettings(settings) {
    this.appSettings = { ...this.appSettings, ...settings };
    this.saveToStorage();
  }

  /**
   * Initialize a new quiz
   */
  initializeQuiz(quizData) {
    this.currentQuiz = {
      gameId: quizData.gameId,
      questions: quizData.questions,
      currentQuestionIndex: 0,
      selectedChoice: null,
      score: 0,
      answers: [],
      answeredQuestions: [],
      startTime: Date.now(),
      finished: false,
      createdAt: quizData.createdAt
    };
    
    this.saveToStorage();
    return this.currentQuiz;
  }

  /**
   * Record an answer for the current question
   */
  recordAnswer(questionIndex, choice, isCorrect, explanation) {
    if (!this.currentQuiz) {
      throw new Error('No active quiz');
    }

    const answer = {
      questionIndex,
      choice,
      isCorrect,
      explanation,
      timestamp: Date.now()
    };

    // Add to answers array
    this.currentQuiz.answers.push(answer);
    
    // Mark question as answered
    if (!this.currentQuiz.answeredQuestions.includes(questionIndex)) {
      this.currentQuiz.answeredQuestions.push(questionIndex);
    }

    // Update score
    if (isCorrect) {
      this.currentQuiz.score++;
    }

    this.saveToStorage();
    return answer;
  }

  /**
   * Move to next question
   */
  nextQuestion() {
    if (!this.currentQuiz) {
      throw new Error('No active quiz');
    }

    if (this.currentQuiz.currentQuestionIndex < this.currentQuiz.questions.length - 1) {
      this.currentQuiz.currentQuestionIndex++;
      this.currentQuiz.selectedChoice = null;
      this.saveToStorage();
      return true;
    }

    return false; // No more questions
  }

  /**
   * Check if quiz is complete
   */
  isQuizComplete() {
    if (!this.currentQuiz) {
      return false;
    }

    return this.currentQuiz.answeredQuestions.length >= this.currentQuiz.questions.length;
  }

  /**
   * Finish the quiz
   */
  finishQuiz(finalResults = {}) {
    if (!this.currentQuiz) {
      throw new Error('No active quiz');
    }

    this.currentQuiz.finished = true;
    this.currentQuiz.endTime = Date.now();
    this.currentQuiz.duration = Math.floor((this.currentQuiz.endTime - this.currentQuiz.startTime) / 1000);
    
    // Merge in any final results from API
    Object.assign(this.currentQuiz, finalResults);

    this.saveToStorage();
    return this.currentQuiz;
  }

  /**
   * Get quiz statistics
   */
  getQuizStats() {
    if (!this.currentQuiz) {
      return null;
    }

    const totalQuestions = this.currentQuiz.questions.length;
    const answeredQuestions = this.currentQuiz.answeredQuestions.length;
    const correctAnswers = this.currentQuiz.score;
    const accuracy = totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;
    const progress = totalQuestions > 0 ? (answeredQuestions / totalQuestions) * 100 : 0;

    return {
      totalQuestions,
      answeredQuestions,
      correctAnswers,
      accuracy: Math.round(accuracy),
      progress: Math.round(progress),
      isComplete: this.isQuizComplete(),
      currentQuestion: this.currentQuiz.currentQuestionIndex + 1
    };
  }

  /**
   * Get current question
   */
  getCurrentQuestion() {
    if (!this.currentQuiz || !this.currentQuiz.questions) {
      return null;
    }

    const index = this.currentQuiz.currentQuestionIndex;
    if (index >= 0 && index < this.currentQuiz.questions.length) {
      return {
        ...this.currentQuiz.questions[index],
        index,
        isAnswered: this.currentQuiz.answeredQuestions.includes(index)
      };
    }

    return null;
  }

  /**
   * Get answer for a specific question
   */
  getAnswerForQuestion(questionIndex) {
    if (!this.currentQuiz || !this.currentQuiz.answers) {
      return null;
    }

    return this.currentQuiz.answers.find(answer => answer.questionIndex === questionIndex);
  }

  /**
   * Check if question is answered
   */
  isQuestionAnswered(questionIndex) {
    if (!this.currentQuiz) {
      return false;
    }

    return this.currentQuiz.answeredQuestions.includes(questionIndex);
  }

  /**
   * Get time elapsed in current quiz
   */
  getElapsedTime() {
    if (!this.currentQuiz || !this.currentQuiz.startTime) {
      return 0;
    }

    const endTime = this.currentQuiz.endTime || Date.now();
    return Math.floor((endTime - this.currentQuiz.startTime) / 1000);
  }

  /**
   * Save state to session storage
   */
  saveToStorage() {
    try {
      const stateData = {
        currentQuiz: this.currentQuiz,
        user: this.user,
        appSettings: this.appSettings,
        timestamp: Date.now()
      };

      sessionStorage.setItem('quiz_app_state', JSON.stringify(stateData));
    } catch (error) {
      console.warn('Failed to save state to storage:', error);
    }
  }

  /**
   * Load state from session storage
   */
  loadFromStorage() {
    try {
      const stateData = sessionStorage.getItem('quiz_app_state');
      if (stateData) {
        const parsed = JSON.parse(stateData);
        
        // Check if data is not too old (24 hours)
        const maxAge = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
        if (parsed.timestamp && (Date.now() - parsed.timestamp) < maxAge) {
          this.currentQuiz = parsed.currentQuiz;
          this.user = parsed.user;
          
          if (parsed.appSettings) {
            this.appSettings = { ...this.appSettings, ...parsed.appSettings };
          }
          
          console.log('State loaded from storage');
        } else {
          console.log('Stored state is too old, ignoring');
          this.clearStorage();
        }
      }
    } catch (error) {
      console.warn('Failed to load state from storage:', error);
      this.clearStorage();
    }
  }

  /**
   * Clear stored state
   */
  clearStorage() {
    try {
      sessionStorage.removeItem('quiz_app_state');
    } catch (error) {
      console.warn('Failed to clear storage:', error);
    }
  }

  /**
   * Reset all state
   */
  reset() {
    this.currentQuiz = null;
    this.user = null;
    this.appSettings = {
      theme: 'light',
      soundEnabled: true,
      animationsEnabled: true
    };
    this.clearStorage();
  }

  /**
   * Export state for debugging
   */
  export() {
    return {
      currentQuiz: this.currentQuiz,
      user: this.user,
      appSettings: this.appSettings,
      timestamp: Date.now()
    };
  }

  /**
   * Import state for debugging
   */
  import(stateData) {
    try {
      if (stateData.currentQuiz) {
        this.currentQuiz = stateData.currentQuiz;
      }
      if (stateData.user) {
        this.user = stateData.user;
      }
      if (stateData.appSettings) {
        this.appSettings = { ...this.appSettings, ...stateData.appSettings };
      }
      
      this.saveToStorage();
      console.log('State imported successfully');
    } catch (error) {
      console.error('Failed to import state:', error);
    }
  }

  /**
   * Validate quiz state
   */
  validateQuizState() {
    if (!this.currentQuiz) {
      return { valid: true, message: 'No active quiz' };
    }

    const quiz = this.currentQuiz;

    // Check required properties
    if (!quiz.gameId) {
      return { valid: false, message: 'Missing game ID' };
    }

    if (!quiz.questions || !Array.isArray(quiz.questions)) {
      return { valid: false, message: 'Invalid questions data' };
    }

    if (quiz.currentQuestionIndex < 0 || quiz.currentQuestionIndex >= quiz.questions.length) {
      return { valid: false, message: 'Invalid question index' };
    }

    // Check data consistency
    if (quiz.answeredQuestions.length !== quiz.answers.length) {
      return { valid: false, message: 'Mismatch between answered questions and answers' };
    }

    return { valid: true, message: 'Quiz state is valid' };
  }
}
