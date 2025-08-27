/**
 * AWS Cognito authentication with OAuth2 PKCE flow
 * Implements login, logout, and token management without external libraries
 */

import { CONFIG } from './config.js';

export class Auth {
  constructor() {
    this.tokens = null;
    this.codeVerifier = null;
    this.userInfo = null;
  }

  /**
   * Initialize authentication
   */
  async init() {
    console.log('Initializing authentication...');
    
    // Check for stored tokens
    this.loadTokensFromStorage();
    
    // Validate tokens if they exist
    if (this.tokens) {
      try {
        await this.validateTokens();
        console.log('Valid tokens found');
      } catch (error) {
        console.log('Invalid tokens found, clearing storage');
        this.clearTokens();
      }
    }
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated() {
    return this.tokens && this.tokens.id_token && !this.isTokenExpired(this.tokens.id_token);
  }

  /**
   * Get current user information
   */
  async getCurrentUser() {
    if (!this.isAuthenticated()) {
      throw new Error('User not authenticated');
    }

    if (!this.userInfo) {
      this.userInfo = this.parseIdToken(this.tokens.id_token);
    }

    return this.userInfo;
  }

  /**
   * Get valid ID token
   */
  async getIdToken() {
    if (!this.tokens) {
      return null;
    }

    // Check if token is expired
    if (this.isTokenExpired(this.tokens.id_token)) {
      try {
        await this.refreshTokens();
      } catch (error) {
        console.error('Failed to refresh tokens:', error);
        this.clearTokens();
        return null;
      }
    }

    return this.tokens.id_token;
  }

  /**
   * Begin login process with PKCE
   */
  async login() {
    try {
      console.log('Starting login process...');
      
      // Generate PKCE parameters
      const { codeVerifier, codeChallenge } = await this.generatePKCEParameters();
      
      // Store code verifier for later use
      this.codeVerifier = codeVerifier;
      sessionStorage.setItem('pkce_code_verifier', codeVerifier);
      
      // Generate state parameter for CSRF protection
      const state = this.generateRandomString(32);
      sessionStorage.setItem('oauth_state', state);
      
      // Build authorization URL
      const authUrl = this.buildAuthorizationUrl(codeChallenge, state);
      
      console.log('Redirecting to Cognito authorization...');
      window.location.href = authUrl;
      
    } catch (error) {
      console.error('Failed to initiate login:', error);
      throw new Error('Failed to start login process');
    }
  }

  /**
   * Handle OAuth callback
   */
  async handleCallback(code) {
    try {
      console.log('Handling OAuth callback...');
      
      // Verify state parameter
      const urlParams = new URLSearchParams(window.location.search);
      const state = urlParams.get('state');
      const storedState = sessionStorage.getItem('oauth_state');
      
      if (!state || state !== storedState) {
        throw new Error('Invalid state parameter - possible CSRF attack');
      }
      
      // Get stored code verifier
      const codeVerifier = sessionStorage.getItem('pkce_code_verifier');
      if (!codeVerifier) {
        throw new Error('Code verifier not found');
      }
      
      // Exchange code for tokens
      const tokens = await this.exchangeCodeForTokens(code, codeVerifier);
      
      // Store tokens
      this.tokens = tokens;
      this.saveTokensToStorage();
      
      // Clear temporary storage
      sessionStorage.removeItem('pkce_code_verifier');
      sessionStorage.removeItem('oauth_state');
      
      // Parse user info from ID token
      this.userInfo = this.parseIdToken(tokens.id_token);
      
      console.log('Login completed successfully');
      
    } catch (error) {
      console.error('Failed to handle OAuth callback:', error);
      // Clean up on error
      sessionStorage.removeItem('pkce_code_verifier');
      sessionStorage.removeItem('oauth_state');
      throw error;
    }
  }

  /**
   * Logout user
   */
  async logout() {
    try {
      console.log('Logging out...');
      
      // Clear local tokens
      this.clearTokens();
      
      // Build logout URL
      const logoutUrl = this.buildLogoutUrl();
      
      // Redirect to Cognito logout
      window.location.href = logoutUrl;
      
    } catch (error) {
      console.error('Failed to logout:', error);
      // Clear tokens anyway
      this.clearTokens();
      throw error;
    }
  }

  /**
   * Generate PKCE parameters
   */
  async generatePKCEParameters() {
    // Generate code verifier (128 characters, URL-safe)
    const codeVerifier = this.generateRandomString(128);
    
    // Generate code challenge
    const encoder = new TextEncoder();
    const data = encoder.encode(codeVerifier);
    const digest = await crypto.subtle.digest('SHA-256', data);
    const codeChallenge = this.base64URLEncode(digest);
    
    return { codeVerifier, codeChallenge };
  }

  /**
   * Generate cryptographically secure random string
   */
  generateRandomString(length) {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);
    
    return Array.from(array, byte => charset[byte % charset.length]).join('');
  }

  /**
   * Base64 URL encode
   */
  base64URLEncode(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary)
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  }

  /**
   * Build authorization URL
   */
  buildAuthorizationUrl(codeChallenge, state) {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: CONFIG.COGNITO_CLIENT_ID,
      redirect_uri: CONFIG.REDIRECT_URI,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      state: state,
      scope: 'openid profile email'
    });

    return `${CONFIG.COGNITO_DOMAIN}/oauth2/authorize?${params.toString()}`;
  }

  /**
   * Build logout URL
   */
  buildLogoutUrl() {
    const params = new URLSearchParams({
      client_id: CONFIG.COGNITO_CLIENT_ID,
      logout_uri: CONFIG.LOGOUT_URI
    });

    return `${CONFIG.COGNITO_DOMAIN}/logout?${params.toString()}`;
  }

  /**
   * Exchange authorization code for tokens
   */
  async exchangeCodeForTokens(code, codeVerifier) {
    const tokenUrl = `${CONFIG.COGNITO_DOMAIN}/oauth2/token`;
    
    const params = new URLSearchParams({
      grant_type: 'authorization_code',
      client_id: CONFIG.COGNITO_CLIENT_ID,
      code: code,
      redirect_uri: CONFIG.REDIRECT_URI,
      code_verifier: codeVerifier
    });

    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params.toString()
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Token exchange failed:', response.status, errorData);
      throw new Error(`Token exchange failed: ${response.status}`);
    }

    const tokens = await response.json();
    
    // Add expiration timestamps
    const now = Date.now();
    tokens.expires_at = now + (tokens.expires_in * 1000);
    
    return tokens;
  }

  /**
   * Refresh tokens using refresh token
   */
  async refreshTokens() {
    if (!this.tokens?.refresh_token) {
      throw new Error('No refresh token available');
    }

    const tokenUrl = `${CONFIG.COGNITO_DOMAIN}/oauth2/token`;
    
    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: CONFIG.COGNITO_CLIENT_ID,
      refresh_token: this.tokens.refresh_token
    });

    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: params.toString()
    });

    if (!response.ok) {
      throw new Error(`Token refresh failed: ${response.status}`);
    }

    const newTokens = await response.json();
    
    // Update tokens (keep refresh token if not provided)
    this.tokens = {
      ...this.tokens,
      ...newTokens,
      expires_at: Date.now() + (newTokens.expires_in * 1000)
    };
    
    this.saveTokensToStorage();
    
    // Clear cached user info to force re-parsing
    this.userInfo = null;
  }

  /**
   * Parse ID token to extract user information
   */
  parseIdToken(idToken) {
    try {
      const parts = idToken.split('.');
      if (parts.length !== 3) {
        throw new Error('Invalid ID token format');
      }

      const payload = parts[1];
      const paddedPayload = payload + '='.repeat((4 - payload.length % 4) % 4);
      const decodedPayload = atob(paddedPayload);
      const claims = JSON.parse(decodedPayload);

      return {
        sub: claims.sub,
        email: claims.email,
        email_verified: claims.email_verified,
        nickname: claims.nickname || claims.preferred_username || claims.given_name,
        name: claims.name,
        given_name: claims.given_name,
        family_name: claims.family_name,
        exp: claims.exp,
        iat: claims.iat,
        aud: claims.aud,
        iss: claims.iss
      };
    } catch (error) {
      console.error('Failed to parse ID token:', error);
      throw new Error('Invalid ID token');
    }
  }

  /**
   * Check if token is expired
   */
  isTokenExpired(token) {
    try {
      const payload = this.parseIdToken(token);
      const now = Math.floor(Date.now() / 1000);
      return payload.exp <= now;
    } catch (error) {
      return true; // Assume expired if we can't parse
    }
  }

  /**
   * Validate current tokens
   */
  async validateTokens() {
    if (!this.tokens?.id_token) {
      throw new Error('No ID token found');
    }

    // Check if token is expired
    if (this.isTokenExpired(this.tokens.id_token)) {
      // Try to refresh
      if (this.tokens.refresh_token) {
        await this.refreshTokens();
      } else {
        throw new Error('Token expired and no refresh token available');
      }
    }

    // Parse user info to validate token structure
    this.userInfo = this.parseIdToken(this.tokens.id_token);
  }

  /**
   * Save tokens to session storage
   */
  saveTokensToStorage() {
    if (this.tokens) {
      sessionStorage.setItem('auth_tokens', JSON.stringify(this.tokens));
    }
  }

  /**
   * Load tokens from session storage
   */
  loadTokensFromStorage() {
    try {
      const storedTokens = sessionStorage.getItem('auth_tokens');
      if (storedTokens) {
        this.tokens = JSON.parse(storedTokens);
      }
    } catch (error) {
      console.error('Failed to load tokens from storage:', error);
      this.clearTokens();
    }
  }

  /**
   * Clear tokens from memory and storage
   */
  clearTokens() {
    this.tokens = null;
    this.userInfo = null;
    sessionStorage.removeItem('auth_tokens');
    sessionStorage.removeItem('pkce_code_verifier');
    sessionStorage.removeItem('oauth_state');
  }
}
