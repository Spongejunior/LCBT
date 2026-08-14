/**
 * API Service
 * Handles communication with the backend API
 */

import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:company_bus_tracker/config/app_config.dart';
import 'package:company_bus_tracker/services/storage_service.dart';

class ApiService {
  final StorageService _storageService = StorageService();
  final String _baseUrl = AppConfig.apiUrl;

  /// GET request with authentication
  Future<Map<String, dynamic>> get(String endpoint) async {
    final token = await _storageService.getAuthToken();
    final response = await http.get(
      Uri.parse('$_baseUrl/api/$endpoint'),
      headers: await _getHeaders(token),
    );
    return _handleResponse(response);
  }

  /// POST request with authentication
  Future<Map<String, dynamic>> post(String endpoint, {Map<String, dynamic>? data}) async {
    final token = await _storageService.getAuthToken();
    final response = await http.post(
      Uri.parse('$_baseUrl/api/$endpoint'),
      headers: await _getHeaders(token),
      body: data != null ? jsonEncode(data) : null,
    );
    return _handleResponse(response);
  }

  /// Login with Firebase ID token
  Future<Map<String, dynamic>> login(String idToken) async {
    final response = await http.post(
      Uri.parse('$_baseUrl/api/auth/login'),
      headers: {
        'Content-Type': 'application/json',
      },
      body: jsonEncode({
        'idToken': idToken,
      }),
    );
    return _handleResponse(response);
  }

  /// Get user profile
  Future<Map<String, dynamic>> getProfile() async {
    return get('auth/profile');
  }

  /// Prepare headers with authentication token
  Future<Map<String, String>> _getHeaders(String? token) async {
    return {
      'Content-Type': 'application/json',
      'Authorization': token != null ? 'Bearer $token' : '',
    };
  }

  /// Handle API response
  Map<String, dynamic> _handleResponse(http.Response response) {
    if (response.statusCode >= 200 && response.statusCode < 300) {
      final data = jsonDecode(response.body);
      if (data['success'] == true) {
        return data['data'] ?? {};
      } else {
        throw Exception(data['message'] ?? 'Request failed');
      }
    } else {
      final data = jsonDecode(response.body);
      throw Exception(data['message'] ?? 'Server error: ${response.statusCode}');
    }
  }
}