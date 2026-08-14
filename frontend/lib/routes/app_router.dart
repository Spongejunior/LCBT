/**
 * Application Router
 * Manages navigation and role-based routing
 */

import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import 'package:company_bus_tracker/providers/auth_provider.dart';
import 'package:company_bus_tracker/screens/splash_screen.dart';
import 'package:company_bus_tracker/screens/login_screen.dart';
import 'package:company_bus_tracker/screens/employee/employee_home_screen.dart';
import 'package:company_bus_tracker/screens/driver/driver_home_screen.dart';
import 'package:company_bus_tracker/screens/admin/admin_dashboard_screen.dart';
import 'package:company_bus_tracker/screens/unauthorized_screen.dart';

class AppRouter {
  static const String splash = '/';
  static const String login = '/login';
  static const String unauthorized = '/unauthorized';
  
  static const String employeeHome = '/employee/home';
  static const String driverHome = '/driver/home';
  static const String adminDashboard = '/admin/dashboard';

  static final GoRouter router = GoRouter(
    initialLocation: splash,
    redirect: (context, state) {
      final authProvider = Provider.of<AuthProvider>(context);
      
      // Wait for initialization
      if (!authProvider.isInitialized) {
        return null;
      }

      final isAuthenticated = authProvider.isAuthenticated;
      final currentLocation = state.location;

      // Redirect based on authentication and role
      if (!isAuthenticated) {
        if (currentLocation != login && currentLocation != splash) {
          return login;
        }
        return null;
      }

      final user = authProvider.user;
      if (user == null) return login;

      // Handle role-based navigation
      if (currentLocation == splash || currentLocation == login) {
        switch (user.role) {
          case UserRole.employee:
            return employeeHome;
          case UserRole.driver:
            return driverHome;
          case UserRole.administrator:
            return adminDashboard;
          default:
            return unauthorized;
        }
      }

      // Check if user has access to current route
      final role = user.role;
      final isEmployeeRoute = currentLocation.startsWith('/employee');
      final isDriverRoute = currentLocation.startsWith('/driver');
      final isAdminRoute = currentLocation.startsWith('/admin');

      if (isEmployeeRoute && role != UserRole.employee) {
        return unauthorized;
      }
      if (isDriverRoute && role != UserRole.driver) {
        return unauthorized;
      }
      if (isAdminRoute && role != UserRole.administrator) {
        return unauthorized;
      }

      return null;
    },
    routes: [
      GoRoute(
        path: splash,
        name: 'splash',
        builder: (context, state) => const SplashScreen(),
      ),
      GoRoute(
        path: login,
        name: 'login',
        builder: (context, state) => const LoginScreen(),
      ),
      GoRoute(
        path: unauthorized,
        name: 'unauthorized',
        builder: (context, state) => const UnauthorizedScreen(),
      ),
      
      // Employee routes
      GoRoute(
        path: employeeHome,
        name: 'employeeHome',
        builder: (context, state) => const EmployeeHomeScreen(),
      ),
      
      // Driver routes
      GoRoute(
        path: driverHome,
        name: 'driverHome',
        builder: (context, state) => const DriverHomeScreen(),
      ),
      
      // Admin routes
      GoRoute(
        path: adminDashboard,
        name: 'adminDashboard',
        builder: (context, state) => const AdminDashboardScreen(),
      ),
    ],
  );
}