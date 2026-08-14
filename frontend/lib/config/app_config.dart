/**
 * Application Configuration
 * Manages environment variables and Firebase configuration
 */

import 'package:flutter/foundation.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:firebase_core/firebase_core.dart';

class AppConfig {
  static Future<void> loadEnv() async {
    await dotenv.load();
  }

  static FirebaseOptions get firebaseOptions {
    // In production, these values should be in environment variables
    return const FirebaseOptions(
      apiKey: 'YOUR_API_KEY',
      appId: 'YOUR_APP_ID',
      messagingSenderId: 'YOUR_SENDER_ID',
      projectId: 'YOUR_PROJECT_ID',
      authDomain: 'YOUR_AUTH_DOMAIN',
      storageBucket: 'YOUR_STORAGE_BUCKET',
      measurementId: 'YOUR_MEASUREMENT_ID',
    );
  }

  static String get apiUrl => 
      const String.fromEnvironment('API_URL', defaultValue: 'http://localhost:3000');
}