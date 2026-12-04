/**
 * FIREBASE-READY SCHEMA & SECURITY RULES BLUEPRINT (PHASE 2 PREPARATION)
 * Firebase is NOT connected in Phase 1. This module defines the exact Firestore
 * collections, Storage paths, and server-side Security Rules for Phase 2 so
 * the frontend services can swap from Local Demo Mode to Firebase cleanly.
 */
(function (global) {
  'use strict';

  const FIREBASE_READY_SPEC = {
    connected: false,
    phase: 'Phase 1 — Local Demo Mode (IndexedDB + localStorage)',
    collections: {
      users: 'users/{uid} — { uid, displayName, email, grade, role: "student"|"admin", createdAt, lastLoginAt }',
      devices: 'devices/{deviceId} — { deviceId, uid, label, os, browser, authorized: boolean, lastSeenAt }',
      sharedPhotos: 'sharedPhotos/{photoId} — { photoId, uid, userName, storagePath, filterName, width, height, sizeBytes, consentConfirmed: true, uploadedAt }',
      uploadHistory: 'uploadHistory/{uploadId} — { uploadId, photoId, uid, status: "completed"|"failed", sizeBytes, timestamp }',
      activityLogs: 'activityLogs/{logId} — { logId, uid, userName, eventType, details, origin, deviceId, timestamp }'
    },
    storagePaths: {
      sharedPhotos: 'schools/ibn-e-sina-yazman/shared-photos/{uid}/{photoId}.jpg'
    },
    firestoreRulesBlueprint: [
      'rules_version = "2";',
      'service cloud.firestore {',
      '  match /databases/{database}/documents {',
      '    function isSignedIn() { return request.auth != null; }',
      '    function isAdmin() { return isSignedIn() && request.auth.token.role == "admin"; }',
      '    function isOwner(uid) { return isSignedIn() && request.auth.uid == uid; }',
      '',
      '    // Never trust frontend-selected role: only server custom claims grant admin access',
      '    match /users/{uid} {',
      '      allow read: if isOwner(uid) || isAdmin();',
      '      allow create: if isOwner(uid) && request.resource.data.role == "student";',
      '      allow update: if isOwner(uid) && request.resource.data.role == resource.data.role;',
      '      allow delete: if isAdmin();',
      '    }',
      '    match /sharedPhotos/{photoId} {',
      '      allow read, delete: if isAdmin() || isOwner(resource.data.uid);',
      '      allow create: if isSignedIn() && request.resource.data.uid == request.auth.uid',
      '                    && request.resource.data.consentConfirmed == true;',
      '    }',
      '    match /activityLogs/{logId} {',
      '      allow read: if isAdmin();',
      '      allow create: if isSignedIn() && request.resource.data.uid == request.auth.uid;',
      '    }',
      '    match /devices/{deviceId} {',
      '      allow read, write: if isAdmin() || isOwner(resource.data.uid);',
      '    }',
      '  }',
      '}'
    ].join('\n'),
    storageRulesBlueprint: [
      'rules_version = "2";',
      'service firebase.storage {',
      '  match /b/{bucket}/o {',
      '    match /schools/ibn-e-sina-yazman/shared-photos/{uid}/{fileName} {',
      '      allow read: if request.auth != null && (request.auth.uid == uid || request.auth.token.role == "admin");',
      '      allow write: if request.auth != null && request.auth.uid == uid',
      '                   && request.resource.size < 5 * 1024 * 1024',
      '                   && request.resource.contentType.matches("image/.*");',
      '      allow delete: if request.auth != null && (request.auth.uid == uid || request.auth.token.role == "admin");',
      '    }',
      '  }',
      '}'
    ].join('\n')
  };

  global.CSLFirebaseSchema = FIREBASE_READY_SPEC;
})(window);
