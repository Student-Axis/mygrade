"use client";

import { getFirebaseClient } from "./firebase";
import {
  readSurveyRecords,
  SURVEY_STORAGE_KEY,
  type SurveyRecord,
} from "./survey-results";
import type { GradeUser } from "./use-grade-model";

export type AdminSurveyRecord = SurveyRecord & {
  ownerUid: string;
  ownerName: string;
  ownerEmail: string | null;
};

type FirestoreSurveyData = {
  ownerUid?: unknown;
  ownerName?: unknown;
  ownerEmail?: unknown;
  subject?: unknown;
  predictedGrade?: unknown;
  actualGrade?: unknown;
  satisfaction?: unknown;
  confidencePercent?: unknown;
  createdAt?: unknown;
  updatedAt?: unknown;
};

function timestampToMillis(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (
    value &&
    typeof (value as { toMillis?: unknown }).toMillis === "function"
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }

  return Date.now();
}

function toSurveyRecord(
  id: string,
  data: FirestoreSurveyData,
): AdminSurveyRecord | null {
  if (
    typeof data.ownerUid !== "string" ||
    typeof data.ownerName !== "string" ||
    typeof data.subject !== "string" ||
    typeof data.predictedGrade !== "number" ||
    typeof data.satisfaction !== "number"
  ) {
    return null;
  }

  return {
    id,
    ownerUid: data.ownerUid,
    ownerName: data.ownerName,
    ownerEmail: typeof data.ownerEmail === "string" ? data.ownerEmail : null,
    subject: data.subject,
    predictedGrade: data.predictedGrade,
    actualGrade:
      typeof data.actualGrade === "number" ? data.actualGrade : null,
    satisfaction: data.satisfaction,
    confidencePercent:
      typeof data.confidencePercent === "number"
        ? data.confidencePercent
        : null,
    createdAt: timestampToMillis(data.createdAt),
    updatedAt: timestampToMillis(data.updatedAt),
  };
}

function getOwnerFields(user: GradeUser) {
  return {
    ownerUid: user.uid,
    ownerName: user.name,
    ownerEmail: user.email,
  };
}

export async function createSurveyResponse(
  record: Omit<SurveyRecord, "id">,
  user: GradeUser,
) {
  const { db, firestoreModule } = await getFirebaseClient();
  const responseRef = firestoreModule.doc(
    firestoreModule.collection(db, "surveyResponses"),
  );

  await firestoreModule.setDoc(responseRef, {
    ...getOwnerFields(user),
    subject: record.subject,
    predictedGrade: record.predictedGrade,
    actualGrade: record.actualGrade,
    satisfaction: record.satisfaction,
    confidencePercent: record.confidencePercent,
    createdAt: firestoreModule.serverTimestamp(),
    updatedAt: firestoreModule.serverTimestamp(),
  });

  return responseRef.id;
}

export async function updateSurveyActualGrade(
  record: SurveyRecord,
  actualGrade: number | null,
  user: GradeUser,
) {
  const { db, firestoreModule } = await getFirebaseClient();

  await firestoreModule.updateDoc(
    firestoreModule.doc(db, "surveyResponses", record.id),
    {
      ...getOwnerFields(user),
      actualGrade,
      updatedAt: firestoreModule.serverTimestamp(),
    },
  );
}

export async function deleteSurveyResponse(id: string) {
  const { db, firestoreModule } = await getFirebaseClient();
  await firestoreModule.deleteDoc(
    firestoreModule.doc(db, "surveyResponses", id),
  );
}

export async function migrateLocalSurveyResponses(user: GradeUser) {
  const localRecords = readSurveyRecords();
  if (localRecords.length === 0) return 0;

  const { db, firestoreModule } = await getFirebaseClient();
  const batch = firestoreModule.writeBatch(db);

  localRecords.forEach((record) => {
    const safeId = record.id.replace(/[^a-zA-Z0-9_-]/g, "_");
    const responseRef = firestoreModule.doc(
      db,
      "surveyResponses",
      `local_${user.uid}_${safeId}`,
    );

    batch.set(
      responseRef,
      {
        ...getOwnerFields(user),
        subject: record.subject,
        predictedGrade: record.predictedGrade,
        actualGrade: record.actualGrade,
        satisfaction: record.satisfaction,
        confidencePercent: record.confidencePercent,
        createdAt: firestoreModule.Timestamp.fromMillis(record.createdAt),
        updatedAt: firestoreModule.serverTimestamp(),
      },
      { merge: true },
    );
  });

  await batch.commit();
  window.localStorage.removeItem(SURVEY_STORAGE_KEY);

  return localRecords.length;
}

export async function subscribeToUserSurveyResponses(
  userId: string,
  onChange: (records: SurveyRecord[]) => void,
  onError: () => void,
) {
  const { db, firestoreModule } = await getFirebaseClient();
  const responsesQuery = firestoreModule.query(
    firestoreModule.collection(db, "surveyResponses"),
    firestoreModule.where("ownerUid", "==", userId),
  );

  return firestoreModule.onSnapshot(
    responsesQuery,
    (snapshot) => {
      const records = snapshot.docs
        .map((item) => toSurveyRecord(item.id, item.data()))
        .filter((item): item is AdminSurveyRecord => item !== null)
        .sort((a, b) => b.createdAt - a.createdAt);

      onChange(records);
    },
    onError,
  );
}

export async function isSurveyAdmin(userId: string) {
  const { db, firestoreModule } = await getFirebaseClient();
  const adminSnapshot = await firestoreModule.getDoc(
    firestoreModule.doc(db, "surveyAdmins", userId),
  );

  return adminSnapshot.exists();
}

export async function getAdminSurveyResponses() {
  const { auth, db, firestoreModule } = await getFirebaseClient();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("로그인이 필요합니다.");

  if (!(await isSurveyAdmin(currentUser.uid))) {
    throw new Error("관리자 권한이 없습니다.");
  }

  const responsesQuery = firestoreModule.query(
    firestoreModule.collection(db, "surveyResponses"),
    firestoreModule.orderBy("createdAt", "desc"),
  );
  const snapshot = await firestoreModule.getDocs(responsesQuery);

  return snapshot.docs
    .map((item) => toSurveyRecord(item.id, item.data()))
    .filter((item): item is AdminSurveyRecord => item !== null);
}
