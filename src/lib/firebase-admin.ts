import { applicationDefault, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

const globalForAdmin = globalThis as unknown as {
  __chtFirebaseAdminApp?: App;
  __chtFirebaseAdminDb?: FirebaseFirestore.Firestore;
};

/**
 * Returns true when Google Cloud Application Default Credentials are likely present
 * (Cloud Run metadata server, explicit service account path, or Firebase runtime).
 * Prevents slow metadata-server timeouts on non-GCP hosts such as cPanel.
 */
export function hasAdminCredentials(): boolean {
  return Boolean(
    process.env.K_SERVICE ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      process.env.GOOGLE_CLOUD_PROJECT ||
      process.env.FIREBASE_CONFIG ||
      process.env.GCLOUD_PROJECT
  );
}

export function getAdminApp(): App {
  if (!globalForAdmin.__chtFirebaseAdminApp) {
    if (getApps().length > 0) {
      globalForAdmin.__chtFirebaseAdminApp = getApps()[0];
    } else if (hasAdminCredentials()) {
      globalForAdmin.__chtFirebaseAdminApp = initializeApp({
        credential: applicationDefault(),
        projectId: firebaseConfig.projectId,
      });
    } else {
      globalForAdmin.__chtFirebaseAdminApp = initializeApp({
        projectId: firebaseConfig.projectId,
      });
    }
  }
  return globalForAdmin.__chtFirebaseAdminApp;
}

export function getAdminDb(): FirebaseFirestore.Firestore {
  if (!globalForAdmin.__chtFirebaseAdminDb) {
    const db = getFirestore(getAdminApp(), firebaseConfig.firestoreDatabaseId);
    try {
      db.settings({ ignoreUndefinedProperties: true });
    } catch {
      // ignore if already initialized
    }
    globalForAdmin.__chtFirebaseAdminDb = db;
  }
  return globalForAdmin.__chtFirebaseAdminDb;
}

export function getAdminAuth() {
  return getAuth(getAdminApp());
}
