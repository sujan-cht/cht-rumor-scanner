import { applicationDefault, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

const globalForAdmin = globalThis as unknown as {
  __chtFirebaseAdminApp?: App;
  __chtFirebaseAdminDb?: FirebaseFirestore.Firestore;
};

export function getAdminApp(): App {
  if (!globalForAdmin.__chtFirebaseAdminApp) {
    if (getApps().length > 0) {
      globalForAdmin.__chtFirebaseAdminApp = getApps()[0];
    } else {
      globalForAdmin.__chtFirebaseAdminApp = initializeApp({
        credential: applicationDefault(),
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
