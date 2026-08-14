/**
 * Storage Service
 * Secure storage for auth tokens and sensitive data
 */

import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class StorageService {
  static const String _authTokenKey = 'auth_token';
  static const String _userUidKey = 'user_uid';
  static const String _userRoleKey = 'user_role';

  final FlutterSecureStorage _storage = const FlutterSecureStorage(
    aOptions: AndroidOptions(
      encryptedSharedPreferences: true,
    ),
  );

  /// Store authentication token
  Future<void> saveAuthToken(String token) async {
    await _storage.write(key: _authTokenKey, value: token);
  }

  /// Get authentication token
  Future<String?> getAuthToken() async {
    return await _storage.read(key: _authTokenKey);
  }

  /// Store user UID
  Future<void> saveUserUid(String uid) async {
    await _storage.write(key: _userUidKey, value: uid);
  }

  /// Get user UID
  Future<String?> getUserUid() async {
    return await _storage.read(key: _userUidKey);
  }

  /// Store user role
  Future<void> saveUserRole(String role) async {
    await _storage.write(key: _userRoleKey, value: role);
  }

  /// Get user role
  Future<String?> getUserRole() async {
    return await _storage.read(key: _userRoleKey);
  }

  /// Clear all stored data
  Future<void> clearTokens() async {
    await _storage.delete(key: _authTokenKey);
    await _storage.delete(key: _userUidKey);
    await _storage.delete(key: _userRoleKey);
  }
}