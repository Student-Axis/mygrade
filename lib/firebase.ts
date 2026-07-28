"use client";

import type { FirebaseApp } from "firebase/app";
import type {
  Auth,
  GoogleAuthProvider as GoogleAuthProviderType,
} from "firebase/auth";
import type { Firestore } from "firebase/firestore";

type FirebaseClient = {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  googleProvider: GoogleAuthProviderType;
  authModule: typeof import("firebase/auth");
  firestoreModule: typeof import("firebase/firestore");
};

let cachedClientPromise: Promise<FirebaseClient> | null = null;

export function getFirebaseClient(): Promise<FirebaseClient> {
  if (cachedClientPromise) return cachedClientPromise;

  cachedClientPromise = Promise.all([
    import("firebase/app"),
    import("firebase/auth"),
    import("firebase/firestore"),
  ]).then(([appModule, authModule, firestoreModule]) => {
    const firebaseConfig = {
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
      measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
    };

    if (
      !firebaseConfig.apiKey ||
      !firebaseConfig.authDomain ||
      !firebaseConfig.projectId ||
      !firebaseConfig.appId
    ) {
      throw new Error(
        "NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_PROJECT_ID, NEXT_PUBLIC_FIREBASE_APP_ID env가 필요합니다.",
      );
    }

    const app =
      appModule.getApps().length > 0
        ? appModule.getApps()[0]
        : appModule.initializeApp(firebaseConfig);
    const googleProvider = new authModule.GoogleAuthProvider();

    googleProvider.setCustomParameters({
      prompt: "select_account",
    });

    return {
      app,
      auth: authModule.getAuth(app),
      db: firestoreModule.getFirestore(app),
      googleProvider,
      authModule,
      firestoreModule,
    };
  });

  return cachedClientPromise;
}
