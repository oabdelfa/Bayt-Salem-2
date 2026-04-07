import admin from "firebase-admin";

if (!admin.apps.length) {
  let serviceAccount: any = {};
  try {
    const jsonStr = process.env.FIREBASE_SERVICE_ACCOUNT_JSON || "{}";
    serviceAccount = JSON.parse(jsonStr);
  } catch (error) {
    console.error("CRITICAL: Failed to parse FIREBASE_SERVICE_ACCOUNT_JSON. Ensure it is a valid JSON string, not a Measurement ID or other string.");
    console.error("Error details:", error);
  }
  
  if (!serviceAccount.project_id) {
    console.warn("FIREBASE_SERVICE_ACCOUNT_JSON is missing or invalid. Firebase Admin features will fail.");
  } else {
    console.time("[FIREBASE] Admin Initialization");
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    console.timeEnd("[FIREBASE] Admin Initialization");
  }
}

export const getAdminAuth = () => {
  try {
    return admin.auth();
  } catch (error) {
    console.error("Firebase Admin Auth is not initialized. Check your FIREBASE_SERVICE_ACCOUNT_JSON.");
    throw error;
  }
};

export const getAdminFirestore = () => {
  try {
    return admin.firestore();
  } catch (error) {
    console.error("Firebase Admin Firestore is not initialized. Check your FIREBASE_SERVICE_ACCOUNT_JSON.");
    throw error;
  }
};
