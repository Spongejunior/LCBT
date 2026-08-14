/**
 * Authentication Middleware
 * Validates Firebase ID token for protected routes
 */

const { auth } = require('../config/firebase');

/**
 * Middleware to verify Firebase ID token
 * Extracts token from Authorization header
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authorization token required'
      });
    }

    const token = authHeader.split('Bearer ')[1];
    
    // Verify Firebase ID token
    const decodedToken = await auth.verifyIdToken(token);
    
    // Attach user info to request
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      ...decodedToken
    };
    
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired token',
      error: error.message
    });
  }
}

/**
 * Role-based access control middleware
 * @param {string|string[]} roles - Allowed role(s)
 */
function authorize(roles) {
  return async (req, res, next) => {
    try {
      const { uid } = req.user;
      
      // Get user profile
      const userService = require('../services/userService');
      const userProfile = await userService.getUserProfile(uid);
      
      // Check if user has required role
      const allowedRoles = Array.isArray(roles) ? roles : [roles];
      if (!allowedRoles.includes(userProfile.role)) {
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions'
        });
      }
      
      next();
    } catch (error) {
      console.error('Authorization error:', error);
      return res.status(403).json({
        success: false,
        message: 'Authorization failed',
        error: error.message
      });
    }
  };
}

module.exports = {
  authenticate,
  authorize
};