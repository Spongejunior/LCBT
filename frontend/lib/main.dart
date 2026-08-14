/**
 * Main Application Entry Point
 * Initializes Firebase and sets up the application
 */

import 'package:flutter/material.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:provider/provider.dart';
import 'package:company_bus_tracker/config/app_config.dart';
import 'package:company_bus_tracker/core/themes/app_theme.dart';
import 'package:company_bus_tracker/providers/auth_provider.dart';
import 'package:company_bus_tracker/routes/app_router.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  // Initialize Firebase
  await Firebase.initializeApp(
    options: AppConfig.firebaseOptions,
  );
  
  runApp(const CompanyBusTrackerApp());
}

class CompanyBusTrackerApp extends StatelessWidget {
  const CompanyBusTrackerApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider(
          create: (_) => AuthProvider()..init(),
        ),
      ],
      child: MaterialApp.router(
        title: 'Company Bus Tracker',
        theme: AppTheme.lightTheme,
        darkTheme: AppTheme.darkTheme,
        themeMode: ThemeMode.system,
        routerConfig: AppRouter.router,
        debugShowCheckedModeBanner: false,
      ),
    );
  }
}