/**
 * Simple hash-based router for the SPA
 * Handles navigation and route changes
 */

export class Router {
  constructor() {
    this.routes = new Map();
    this.currentRoute = '';
    this.listeners = new Map();
    
    // Default route handlers
    this.addRoute('/', () => {});
    this.addRoute('/quiz', () => {});
    this.addRoute('/profile', () => {});
  }

  /**
   * Initialize the router
   */
  init() {
    // Listen for hash changes
    window.addEventListener('hashchange', () => {
      this.handleRouteChange();
    });

    // Listen for initial load
    window.addEventListener('load', () => {
      this.handleRouteChange();
    });

    // Handle initial route
    this.handleRouteChange();
  }

  /**
   * Add a route handler
   */
  addRoute(path, handler) {
    this.routes.set(path, handler);
  }

  /**
   * Navigate to a specific route
   */
  navigate(path) {
    if (path === this.currentRoute) {
      return; // Already on this route
    }

    // Update the hash
    window.location.hash = path === '/' ? '' : path;
  }

  /**
   * Get the current route from the hash
   */
  getCurrentRoute() {
    const hash = window.location.hash;
    return hash ? hash.substring(1) : '/';
  }

  /**
   * Handle route changes
   */
  handleRouteChange() {
    const newRoute = this.getCurrentRoute();
    
    // Emit beforeRouteChange event
    const canNavigate = this.emit('beforeRouteChange', newRoute);
    if (canNavigate === false) {
      // Navigation was prevented, revert hash
      const currentHash = this.currentRoute === '/' ? '' : this.currentRoute;
      window.history.replaceState(null, '', window.location.pathname + window.location.search + (currentHash ? '#' + currentHash : ''));
      return;
    }

    this.currentRoute = newRoute;

    // Execute route handler
    const handler = this.routes.get(newRoute);
    if (handler) {
      try {
        handler();
      } catch (error) {
        console.error('Route handler error:', error);
      }
    }

    // Emit routeChange event
    this.emit('routeChange', newRoute);

    // Update page title and meta
    this.updatePageMeta(newRoute);
  }

  /**
   * Update page title and meta information based on route
   */
  updatePageMeta(route) {
    const titles = {
      '/': 'Random General Knowledge Quiz',
      '/quiz': 'Quiz - Random General Knowledge Quiz',
      '/profile': 'My Profile - Random General Knowledge Quiz'
    };

    const title = titles[route] || 'Random General Knowledge Quiz';
    document.title = title;

    // Update meta description
    const descriptions = {
      '/': 'Test your knowledge with random general knowledge quizzes',
      '/quiz': 'Take a quiz to test your general knowledge',
      '/profile': 'View your quiz statistics and game history'
    };

    let metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', descriptions[route] || descriptions['/']);
    }

    // Set focus to main content for accessibility
    const mainContent = document.querySelector('#main-content, main, [role="main"]');
    if (mainContent) {
      mainContent.focus();
    }
  }

  /**
   * Add event listener
   */
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  /**
   * Remove event listener
   */
  off(event, callback) {
    if (!this.listeners.has(event)) {
      return;
    }
    
    const callbacks = this.listeners.get(event);
    const index = callbacks.indexOf(callback);
    if (index > -1) {
      callbacks.splice(index, 1);
    }
  }

  /**
   * Emit event to listeners
   */
  emit(event, ...args) {
    if (!this.listeners.has(event)) {
      return true;
    }

    const callbacks = this.listeners.get(event);
    for (const callback of callbacks) {
      try {
        const result = callback(...args);
        if (result === false) {
          return false; // Allow listeners to prevent default behavior
        }
      } catch (error) {
        console.error('Router event listener error:', error);
      }
    }
    
    return true;
  }

  /**
   * Get route parameters (for future enhancement)
   */
  getRouteParams(route) {
    // Simple implementation - can be enhanced for dynamic routes
    return {};
  }

  /**
   * Check if current route matches pattern
   */
  isCurrentRoute(pattern) {
    return this.currentRoute === pattern;
  }

  /**
   * Get navigation history (simplified)
   */
  getHistory() {
    // This could be enhanced to track navigation history
    return {
      current: this.currentRoute,
      canGoBack: window.history.length > 1
    };
  }

  /**
   * Go back in history
   */
  goBack() {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      this.navigate('/');
    }
  }

  /**
   * Replace current route without adding to history
   */
  replace(path) {
    const hash = path === '/' ? '' : path;
    window.history.replaceState(null, '', window.location.pathname + window.location.search + (hash ? '#' + hash : ''));
    this.handleRouteChange();
  }
}
