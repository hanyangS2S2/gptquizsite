/**
 * Configuration template for the Random General Knowledge Quiz app
 * Copy this file to config.js and fill in your actual values
 */

export const CONFIG = {
  // AWS Cognito Configuration
  COGNITO_DOMAIN: "https://your-domain.auth.region.amazoncognito.com",
  COGNITO_CLIENT_ID: "your-app-client-id",
  COGNITO_USER_POOL_ID: "region_userPoolId",
  
  // Application URLs
  REDIRECT_URI: window.location.origin, // Use current URL for development
  LOGOUT_URI: window.location.origin,   // Use current URL for development
  
  // API Configuration
  API_BASE_URL: "https://api-id.execute-api.region.amazonaws.com/prod",
  
  // Development Settings
  USE_MOCK_API: true, // Set to false when using real backend
  
  // Optional: Additional settings
  APP_VERSION: "1.0.0",
  DEBUG_MODE: false,
  
  // Quiz Settings (optional defaults)
  DEFAULT_QUESTION_COUNT: 10,
  DEFAULT_DIFFICULTY: "mixed",
  
  // UI Settings (optional)
  TOAST_DURATION: 5000, // milliseconds
  AUTO_ADVANCE_DELAY: 2000 // milliseconds
};

/*
Setup Instructions:

1. Create AWS Cognito User Pool:
   - Go to AWS Cognito console
   - Create a new User Pool
   - Note down the User Pool ID and Region

2. Create App Client:
   - In your User Pool, create an App Client
   - Enable "Generate client secret" = NO (for public clients)
   - Note down the Client ID

3. Configure Hosted UI:
   - Enable Hosted UI in your App Client
   - Set callback URL(s): https://your-app-url.com
   - Set sign-out URL(s): https://your-app-url.com
   - Select OAuth 2.0 flows: Authorization code grant
   - Select OAuth scopes: openid, profile, email

4. Configure Domain:
   - Set up a domain prefix in Cognito
   - Your domain will be: https://your-prefix.auth.region.amazoncognito.com

5. API Gateway (if using real backend):
   - Deploy your Lambda functions
   - Create API Gateway
   - Enable CORS with proper headers
   - Note down the API URL

6. Update this config:
   - Copy this file to config.js
   - Replace all placeholder values with your actual values
   - Set USE_MOCK_API to false when ready to use real backend

Environment Variables (optional):
You can also use environment variables for sensitive data:
- COGNITO_CLIENT_ID
- API_BASE_URL
- etc.

Example for Replit:
- Set secrets in the Secrets tab
- Access them in code: process.env.COGNITO_CLIENT_ID
*/
