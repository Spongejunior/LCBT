/**
 * User Model
 * Represents user profile data
 */

import 'package:equatable/equatable.dart';

enum UserRole {
  employee,
  driver,
  administrator,
}

extension UserRoleExtension on UserRole {
  String get displayName {
    switch (this) {
      case UserRole.employee:
        return 'Employee';
      case UserRole.driver:
        return 'Driver';
      case UserRole.administrator:
        return 'Administrator';
    }
  }

  String get routePrefix {
    switch (this) {
      case UserRole.employee:
        return '/employee';
      case UserRole.driver:
        return '/driver';
      case UserRole.administrator:
        return '/admin';
    }
  }
}

class UserModel extends Equatable {
  final String uid;
  final String name;
  final String email;
  final UserRole role;
  final DateTime createdAt;
  final String? profileImageUrl;
  final bool isActive;

  const UserModel({
    required this.uid,
    required this.name,
    required this.email,
    required this.role,
    required this.createdAt,
    this.profileImageUrl,
    this.isActive = true,
  });

  /// Create UserModel from Firestore document
  factory UserModel.fromFirestore(Map<String, dynamic> data, String uid) {
    return UserModel(
      uid: uid,
      name: data['name'] ?? 'Unknown User',
      email: data['email'] ?? '',
      role: UserRole.values.firstWhere(
        (e) => e.toString() == 'UserRole.${data['role']}',
        orElse: () => UserRole.employee,
      ),
      createdAt: (data['createdAt'] as dynamic).toDate(),
      profileImageUrl: data['profileImageUrl'],
      isActive: data['isActive'] ?? true,
    );
  }

  /// Convert UserModel to Firestore document
  Map<String, dynamic> toFirestore() {
    return {
      'name': name,
      'email': email,
      'role': role.toString().split('.').last,
      'createdAt': createdAt,
      'profileImageUrl': profileImageUrl,
      'isActive': isActive,
      'updatedAt': FieldValue.serverTimestamp(),
    };
  }

  /// Create copy with updated fields
  UserModel copyWith({
    String? name,
    String? email,
    UserRole? role,
    String? profileImageUrl,
    bool? isActive,
  }) {
    return UserModel(
      uid: uid,
      name: name ?? this.name,
      email: email ?? this.email,
      role: role ?? this.role,
      createdAt: createdAt,
      profileImageUrl: profileImageUrl ?? this.profileImageUrl,
      isActive: isActive ?? this.isActive,
    );
  }

  @override
  List<Object?> get props => [uid, name, email, role, createdAt, profileImageUrl, isActive];
}