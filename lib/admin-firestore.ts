"use client";

import type { User } from "firebase/auth";
import { getFirebaseClient } from "./firebase";
import {
  getAdminSurveyResponses,
  isSurveyAdmin,
  type AdminSurveyRecord,
} from "./survey-firestore";

export type AdminUserSummary = {
  uid: string;
  name: string;
  email: string | null;
  lastSeenAt: number;
};

export type SurveyAdminSummary = AdminUserSummary & {
  enabled: boolean;
};

export type AdminDashboardData = {
  users: AdminUserSummary[];
  admins: SurveyAdminSummary[];
  surveys: AdminSurveyRecord[];
};

type FirestoreUserData = {
  uid?: unknown;
  name?: unknown;
  email?: unknown;
  lastSeenAt?: unknown;
};

type FirestoreAdminData = {
  enabled?: unknown;
  name?: unknown;
  email?: unknown;
  createdAt?: unknown;
};

const USER_REGISTRATION_SESSION_KEY = "mygrade.app-user-registered";

function timestampToMillis(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (
    value &&
    typeof (value as { toMillis?: unknown }).toMillis === "function"
  ) {
    return (value as { toMillis: () => number }).toMillis();
  }

  return 0;
}

function toUserSummary(
  id: string,
  data: FirestoreUserData,
): AdminUserSummary {
  return {
    uid: typeof data.uid === "string" ? data.uid : id,
    name:
      typeof data.name === "string" && data.name.trim()
        ? data.name
        : "이름 미등록",
    email: typeof data.email === "string" ? data.email : null,
    lastSeenAt: timestampToMillis(data.lastSeenAt),
  };
}

function mergeSurveyUsers(
  users: AdminUserSummary[],
  surveys: AdminSurveyRecord[],
) {
  const usersByUid = new Map(users.map((user) => [user.uid, user]));

  surveys.forEach((survey) => {
    const existing = usersByUid.get(survey.ownerUid);

    usersByUid.set(survey.ownerUid, {
      uid: survey.ownerUid,
      name:
        existing?.name && existing.name !== "이름 미등록"
          ? existing.name
          : survey.ownerName,
      email: existing?.email ?? survey.ownerEmail,
      lastSeenAt: Math.max(existing?.lastSeenAt ?? 0, survey.updatedAt),
    });
  });

  return [...usersByUid.values()].sort(
    (left, right) =>
      right.lastSeenAt - left.lastSeenAt ||
      (left.email ?? left.name).localeCompare(right.email ?? right.name, "ko"),
  );
}

export async function registerAppUser(user: User) {
  const sessionKey = `${USER_REGISTRATION_SESSION_KEY}.${user.uid}`;

  try {
    if (window.sessionStorage.getItem(sessionKey) === "true") return;
  } catch {
    // 저장소를 사용할 수 없어도 사용자 등록은 계속한다.
  }

  const { db, firestoreModule } = await getFirebaseClient();
  const userRef = firestoreModule.doc(db, "appUsers", user.uid);
  const snapshot = await firestoreModule.getDoc(userRef);

  await firestoreModule.setDoc(
    userRef,
    {
      uid: user.uid,
      name: user.displayName || user.email || "Google 계정",
      email: user.email,
      lastSeenAt: firestoreModule.serverTimestamp(),
      ...(snapshot.exists()
        ? {}
        : { createdAt: firestoreModule.serverTimestamp() }),
    },
    { merge: true },
  );

  try {
    window.sessionStorage.setItem(sessionKey, "true");
  } catch {
    // 세션 캐시 실패는 등록 결과에 영향을 주지 않는다.
  }
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const { auth, db, firestoreModule } = await getFirebaseClient();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("로그인이 필요합니다.");
  if (!(await isSurveyAdmin(currentUser.uid))) {
    throw new Error("관리자 권한이 없습니다.");
  }

  await registerAppUser(currentUser);

  const [userSnapshot, adminSnapshot, surveys] = await Promise.all([
    firestoreModule.getDocs(firestoreModule.collection(db, "appUsers")),
    firestoreModule.getDocs(firestoreModule.collection(db, "surveyAdmins")),
    getAdminSurveyResponses(),
  ]);
  const users = mergeSurveyUsers(
    userSnapshot.docs.map((item) =>
      toUserSummary(item.id, item.data() as FirestoreUserData),
    ),
    surveys,
  );
  const usersByUid = new Map(users.map((user) => [user.uid, user]));
  const admins = adminSnapshot.docs
    .map((item) => {
      const data = item.data() as FirestoreAdminData;
      const user = usersByUid.get(item.id);

      return {
        uid: item.id,
        name:
          user?.name ??
          (typeof data.name === "string" ? data.name : "이름 미등록"),
        email:
          user?.email ??
          (typeof data.email === "string" ? data.email : null),
        lastSeenAt:
          user?.lastSeenAt ?? timestampToMillis(data.createdAt),
        enabled: data.enabled === true,
      };
    })
    .filter((admin) => admin.enabled)
    .sort((left, right) =>
      (left.email ?? left.name).localeCompare(
        right.email ?? right.name,
        "ko",
      ),
    );

  return { users, admins, surveys };
}

export async function addSurveyAdmin(user: AdminUserSummary) {
  const { auth, db, firestoreModule } = await getFirebaseClient();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("로그인이 필요합니다.");
  if (!(await isSurveyAdmin(currentUser.uid))) {
    throw new Error("관리자 권한이 없습니다.");
  }

  await firestoreModule.setDoc(
    firestoreModule.doc(db, "surveyAdmins", user.uid),
    {
      enabled: true,
      name: user.name,
      email: user.email,
      createdAt: firestoreModule.serverTimestamp(),
      createdByUid: currentUser.uid,
    },
  );
}

export async function removeSurveyAdmin(userId: string) {
  const { auth, db, firestoreModule } = await getFirebaseClient();
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("로그인이 필요합니다.");
  if (currentUser.uid === userId) {
    throw new Error("현재 로그인한 관리자의 권한은 삭제할 수 없습니다.");
  }
  if (!(await isSurveyAdmin(currentUser.uid))) {
    throw new Error("관리자 권한이 없습니다.");
  }

  await firestoreModule.deleteDoc(
    firestoreModule.doc(db, "surveyAdmins", userId),
  );
}
