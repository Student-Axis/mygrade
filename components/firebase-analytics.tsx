"use client";

import { useEffect } from "react";
import { getFirebaseClient } from "@/lib/firebase";

export function FirebaseAnalytics() {
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID) return;

    void Promise.all([
      getFirebaseClient(),
      import("firebase/analytics"),
    ])
      .then(async ([{ app }, analyticsModule]) => {
        if (await analyticsModule.isSupported()) {
          analyticsModule.getAnalytics(app);
        }
      })
      .catch((error: unknown) => {
        console.warn("Firebase Analytics initialization failed.", error);
      });
  }, []);

  return null;
}
