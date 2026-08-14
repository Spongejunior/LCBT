/**
 * Authentication Provider
 * Manages authentication state and user data
 */

import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:company_bus_tracker/models/user_model.dart';
import 'package:company_bus_tracker/services/api_service.dart';
import 'package:company_bus_tracker/services/storage_service.dart';

class AuthProvider extends ChangeNotifier {
  final FirebaseAuth _auth = FirebaseAuth.instance;
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;
  final ApiService _apiService = ApiService();
  final StorageService _storageService = StorageService();

  User? _firebaseUser;
  UserModel? _user;
  bool _isLoading = false;
  bool _isInitialized = false;
  String? _error;

  // Getters
  UserModel? get user => _user;
  bool get isLoading => _isLoading;
  bool get isInitialized => _isInitialized;
  bool get isAuthenticated => _user != null;
  String? get error => _error;

  /// Initialize authentication state
  Future<void> init() async {
    if (_isInitialized) return;

    _isLoading = true;
    notifyListeners();

    try {
      _auth.authStateChanges().listen((User? user) async {
        _firebaseUser = user;
        if (user != null) {
          await _loadUserProfile(user.uid);
        } else {
          _user = null;
        }
        _isInitialized = true;
        notifyListeners();
      });
    } catch (e) {
      _error = 'Failed to initialize authentication';
      debugPrint('Auth init error: $e');
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Load user profile from Firestore
  Future<void> _loadUserProfile(String uid) async {
    try {
      // Try to get user from Firestore
      final doc = await _firestore.collection('users').doc(uid).get();
      
      if (doc.exists) {
        _user = UserModel.fromFirestore(doc.data()!, uid);
      } else {
        // If user doesn't exist in Firestore, create from Firebase Auth
        final firebaseUser = _auth.currentUser;
        if (firebaseUser != null) {
          _user = UserModel(
            uid: uid,
            name: firebaseUser.displayName ?? firebaseUser.email?.split('@').first ?? 'User',
            email: firebaseUser.email ?? '',
            role: UserRole.employee,
            createdAt: DateTime.now(),
          );
          await _saveUserToFirestore(_user!);
        }
      }
    } catch (e) {
      debugPrint('Load user profile error: $e');
      rethrow;
    }
  }

  /// Save user to Firestore
  Future<void> _saveUserToFirestore(UserModel user) async {
    try {
      await _firestore.collection('users').doc(user.uid).set(
        user.toFirestore(),
        SetOptions(merge: true),
      );
    } catch (e) {
      debugPrint('Save user error: $e');
      rethrow;
    }
  }

  /// Sign in with email and password
  Future<bool> signInWithEmail(String email, String password) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      // Sign in with Firebase Auth
      final credential = await _auth.signInWithEmailAndPassword(
        email: email,
        password: password,
      );
      
      final user = credential.user;
      if (user == null) {
        throw Exception('Authentication failed');
      }

      // Get user profile from Firestore
      await _loadUserProfile(user.uid);
      
      // Sync with backend
      await _syncWithBackend();

      _isLoading = false;
      notifyListeners();
      return true;
    } on FirebaseAuthException catch (e) {
      _error = _getAuthErrorMessage(e);
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (e) {
      _error = 'An unexpected error occurred';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  /// Sign in with Google
  Future<bool> signInWithGoogle() async {
    // Implement Google Sign In
    // This requires google_sign_in package
    _isLoading = true;
    _error = null;
    notifyListeners();

    try {
      // Implementation for Google Sign In
      // ...
      
      _isLoading = false;
      notifyListeners();
      return true;
    } catch (e) {
      _error = 'Google sign in failed';
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  /// Sign out
  Future<void> signOut() async {
    _isLoading = true;
    notifyListeners();

    try {
      await _auth.signOut();
      _user = null;
      _firebaseUser = null;
      await _storageService.clearTokens();
    } catch (e) {
      _error = 'Sign out failed';
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  /// Sync user with backend
  Future<void> _syncWithBackend() async {
    try {
      final token = await _auth.currentUser?.getIdToken();
      if (token != null && _user != null) {
        await _apiService.login(token);
      }
    } catch (e) {
      debugPrint('Backend sync error: $e');
    }
  }

  /// Get authentication error message
  String _getAuthErrorMessage(FirebaseAuthException e) {
    switch (e.code) {
      case 'user-not-found':
        return 'No user found with this email address.';
      case 'wrong-password':
        return 'Incorrect password. Please try again.';
      case 'invalid-email':
        return 'Invalid email address.';
      case 'user-disabled':
        return 'This account has been disabled.';
      case 'too-many-requests':
        return 'Too many failed attempts. Please try again later.';
      default:
        return 'Authentication failed: ${e.message}';
    }
  }

  @override
  void dispose() {
    super.dispose();
  }
}