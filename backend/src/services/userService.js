/**
 * User Service
 * Handles user-related operations with Firestore
 */

const { db, admin } = require('../config/firebase');

class UserService {
  /**
   * Get user profile by UID
   * @param {string} uid - Firebase user UID
   * @returns {Promise<Object>} User profile data
   */
  async getUserProfile(uid) {
    try {
      const userDoc = await db.collection('users').doc(uid).get();
      
      if (!userDoc.exists) {
        throw new Error('User not found');
      }
      
      return {
        uid: userDoc.id,
        ...userDoc.data()
      };
    } catch (error) {
      throw new Error(`Failed to get user profile: ${error.message}`);
    }
  }

  /**
   * Create or update user profile
   * @param {string} uid - Firebase user UID
   * @param {Object} userData - User profile data
   * @returns {Promise<Object>} Created/updated user profile
   */
  async createOrUpdateUser(uid, userData) {
    try {
      const userRef = db.collection('users').doc(uid);
      
      await userRef.set({
        ...userData,
        uid,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      }, { merge: true });
      
      const updatedUser = await userRef.get();
      return {
        uid: updatedUser.id,
        ...updatedUser.data()
      };
    } catch (error) {
      throw new Error(`Failed to create/update user: ${error.message}`);
    }
  }

  /**
   * Verify user role
   * @param {string} uid - Firebase user UID
   * @param {string} requiredRole - Required role
   * @returns {Promise<boolean>} Whether user has required role
   */
  async verifyUserRole(uid, requiredRole) {
    try {
      const user = await this.getUserProfile(uid);
      return user.role === requiredRole;
    } catch (error) {
      throw new Error(`Failed to verify user role: ${error.message}`);
    }
  }
}

module.exports = new UserService();