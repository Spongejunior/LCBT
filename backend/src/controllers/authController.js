/**
 * Authentication Controller
 * Handles authentication-related endpoints
 */

const { auth } = require('../config/firebase');
const userService = require('../services/userService');

class AuthController {
  /**
   * User login endpoint
   * Verifies Firebase ID token and returns user profile
   */
  async login(req, res) {
    try {
      const { idToken } = req.body;
      
      if (!idToken) {
        return res.status(400).json({
          success: false,
          message: 'ID token is required'
        });
      }

      // Verify Firebase ID token
      const decodedToken = await auth.verifyIdToken(idToken);
      const { uid, email, name } = decodedToken;

      // Get or create user profile
      let userProfile;
      try {
        userProfile = await userService.getUserProfile(uid);
      } catch (error) {
        // If user doesn't exist, create a default profile
        // In production, you might want to validate the role
        userProfile = await userService.createOrUpdateUser(uid, {
          name: name || email.split('@')[0],
          email,
          role: 'employee', // Default role
          createdAt: new Date().toISOString()
        });
      }

      return res.status(200).json({
        success: true,
        data: userProfile
      });
    } catch (error) {
      console.error('Login error:', error);
      return res.status(401).json({
        success: false,
        message: 'Authentication failed',
        error: error.message
      });
    }
  }

  /**
   * Get user profile endpoint
   */
  async getProfile(req, res) {
    try {
      const { uid } = req.user;
      
      const userProfile = await userService.getUserProfile(uid);
      
      return res.status(200).json({
        success: true,
        data: userProfile
      });
    } catch (error) {
      console.error('Get profile error:', error);
      return res.status(404).json({
        success: false,
        message: 'User profile not found',
        error: error.message
      });
    }
  }
}

module.exports = new AuthController();