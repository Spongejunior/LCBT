/**
 * Firebase Admin SDK Configuration
 * Initializes Firebase Admin SDK for backend services
 */

const admin = require('firebase-admin');
const dotenv = require('dotenv');

dotenv.config();

// Initialize Firebase Admin SDK
const serviceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID,
  // Ensure private key is present before replacing newlines
  privateKey: process.env.FIREBASE_PRIVATE_KEY
    ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
    : undefined,
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
};

// Validate required env vars for Firebase Admin
// Development runs without Firebase so local GPS tracking can be tested even
// when a machine has incomplete or placeholder Firebase environment values.
if (process.env.NODE_ENV === 'development' || !serviceAccount.projectId || !serviceAccount.privateKey || !serviceAccount.clientEmail) {
  const devFallback = process.env.NODE_ENV === 'development';
  console.warn('Firebase Admin configuration not fully provided via env vars.');

  if (!devFallback) {
    console.error('Missing Firebase Admin configuration in environment variables.\nExpected: FIREBASE_PROJECT_ID, FIREBASE_PRIVATE_KEY, FIREBASE_CLIENT_EMAIL');
    throw new Error('Firebase Admin configuration missing. Please set environment variables.');
  }

  // Development fallback: provide lightweight stubs so the server can run locally without real Firebase.
  console.warn('Using Firebase development stub. Authentication and Firestore will be mocked.');

  const fakeDb = (() => {
    const store = new Map();
    return {
      collection: (name) => ({
        doc: (id) => ({
          async get() {
            const key = `${name}/${id}`;
            const data = store.get(key);
            return { exists: !!data, id, data };
          },
          async set(data, _opts) {
            const key = `${name}/${id}`;
            store.set(key, data);
            return;
          },
        }),
      }),
    };
  })();

  const fakeAdmin = {
    firestore: {
      FieldValue: {
        serverTimestamp: () => new Date().toISOString(),
      },
    },
  };

  const fakeAuth = {
    async verifyIdToken(_token) {
      // Return a default dev token to allow login flow in development
      return {
        uid: process.env.DEV_AUTH_UID || 'dev-uid',
        email: process.env.DEV_AUTH_EMAIL || 'dev@local',
        name: process.env.DEV_AUTH_NAME || 'Dev User',
      };
    }
  };

  module.exports = {
    admin: fakeAdmin,
    db: fakeDb,
    auth: fakeAuth,
  };

} else {
  // Initialize Firebase Admin
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });

  // Initialize Firestore
  const db = admin.firestore();

  // Initialize Authentication
  const auth = admin.auth();

  module.exports = {
    admin,
    db,
    auth,
  };
}
