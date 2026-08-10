"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { User } from "firebase/auth";
import { getFirebaseClient } from "./firebase";
import {
  analyzeGradeInput,
  DEFAULT_GRADE_INPUT,
  normalizePredictionModel,
  normalizePredictionTarget,
  type GradeInput,
} from "./grade-analysis";
import { decodeSharedGradeInput } from "./grade-share";

const LEGACY_STORAGE_KEY = "mygrade.input.v4";
const ACTIVE_DOCUMENT_KEY = "mygrade.activeDocument.v1";
const DOCUMENTS_INITIALIZED_KEY = "mygrade.documentsInitialized.v1";

export type GradeUser = {
  uid: string;
  name: string;
  email: string | null;
  photoUrl: string | null;
};

export type GradeDocumentMeta = {
  id: string;
  title: string;
  subject: string;
  updatedAt: number;
  createdAt: number;
};

type StoredGradeInput = Partial<GradeInput> & {
  totalStudents?: number;
  sampleInput?: string;
  friendFinalScores?: number[];
};

type SyncStatus = "idle" | "loading" | "saving" | "saved" | "error";

function toGradeInput(value: Partial<GradeInput> | null | undefined): GradeInput {
  const input = value ?? {};

  return {
    ...DEFAULT_GRADE_INPUT,
    ...input,
    gradeScale: "5",
    predictionTarget: normalizePredictionTarget(input.predictionTarget),
    predictionModel:
      normalizePredictionTarget(input.predictionTarget) === "semester"
        ? normalizePredictionModel(input.predictionModel)
        : "inverseNormal",
    courseStudentCount:
      input.courseStudentCount ??
      (input as StoredGradeInput).totalStudents ??
      DEFAULT_GRADE_INPUT.courseStudentCount,
    friendSamples: Array.isArray(input.friendSamples) ? input.friendSamples : [],
  };
}

/**
 * 원격 DB 스냅샷은 값이 같아도 새 객체로 전달된다. 입력값 자체만 직렬화한 지문을
 * 비교해 원격 동기화가 다시 자동저장을 부르는 순환을 막는다.
 */
function getInputFingerprint(input: GradeInput) {
  return JSON.stringify({
    subject: input.subject,
    gradeScale: "5",
    predictionTarget: normalizePredictionTarget(input.predictionTarget),
    predictionModel: normalizePredictionModel(input.predictionModel),
    courseStudentCount: input.courseStudentCount,
    myMidtermScore: input.myMidtermScore,
    midtermAverage: input.midtermAverage,
    midtermSd: input.midtermSd,
    myFinalScore: input.myFinalScore,
    friendSamples: input.friendSamples.map((sample) => ({
      midtermScore: sample.midtermScore,
      finalScore: sample.finalScore,
      predictionTarget: sample.predictionTarget,
    })),
  });
}

function persistInputLocally(input: GradeInput) {
  window.localStorage.setItem(
    LEGACY_STORAGE_KEY,
    JSON.stringify({ ...input, gradeScale: "5" }),
  );
}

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

function getDocumentTitle(input: GradeInput) {
  return input.subject.trim() || "새 성적 문서";
}

function getDocumentSubject(input: GradeInput) {
  return input.subject.trim() || "과목 미정";
}

function toGradeUser(user: User): GradeUser {
  return {
    uid: user.uid,
    name: user.displayName || user.email || "Google 계정",
    email: user.email,
    photoUrl: user.photoURL,
  };
}

function getActiveDocumentStorageKey(userId: string) {
  return `${ACTIVE_DOCUMENT_KEY}.${userId}`;
}

function getDocumentsInitializedStorageKey(userId: string) {
  return `${DOCUMENTS_INITIALIZED_KEY}.${userId}`;
}

export function useGradeModel() {
  const [input, setInput] = useState<GradeInput>(DEFAULT_GRADE_INPUT);
  const [user, setUser] = useState<GradeUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [initialDataReady, setInitialDataReady] = useState(false);
  const [documents, setDocuments] = useState<GradeDocumentMeta[]>([]);
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);
  const [shareImported, setShareImported] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [syncMessage, setSyncMessage] = useState("");
  const [documentLoadVersion, setDocumentLoadVersion] = useState(0);
  const loadedDocumentRef = useRef(false);
  const activeDocumentIdRef = useRef<string | null>(null);
  const persistedInputFingerprintRef = useRef<string | null>(null);
  const inputRef = useRef<GradeInput>(DEFAULT_GRADE_INPUT);
  const localDraftFingerprintRef = useRef<string | null>(null);

  useEffect(() => {
    inputRef.current = input;
  }, [input]);

  useEffect(() => {
    activeDocumentIdRef.current = activeDocumentId;
  }, [activeDocumentId]);

  useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;

      try {
        const localSaved = window.localStorage.getItem(LEGACY_STORAGE_KEY);
        const searchParams = new URLSearchParams(window.location.search);
        const sharedData = searchParams.get("s") ?? searchParams.get("share");
        const sharedInput = sharedData ? decodeSharedGradeInput(sharedData) : null;

        if (localSaved) {
          const localInput = toGradeInput(
            JSON.parse(localSaved) as StoredGradeInput,
          );

          inputRef.current = localInput;
          localDraftFingerprintRef.current = getInputFingerprint(localInput);
          setInput(localInput);
        }

        if (sharedInput) {
          const nextInput = toGradeInput({
            ...inputRef.current,
            subject: sharedInput.subject,
            gradeScale: sharedInput.gradeScale,
            predictionTarget: sharedInput.predictionTarget,
            predictionModel: sharedInput.predictionModel,
            courseStudentCount: sharedInput.courseStudentCount,
            midtermAverage: sharedInput.midtermAverage,
            midtermSd: sharedInput.midtermSd,
            friendSamples: sharedInput.friendSamples,
          });

          inputRef.current = nextInput;
          localDraftFingerprintRef.current = getInputFingerprint(nextInput);
          persistInputLocally(nextInput);
          setInput(nextInput);
          setShareImported(true);
          window.history.replaceState(null, "", window.location.pathname);
          loadedDocumentRef.current = true;
        }
      } catch {
        setInput(DEFAULT_GRADE_INPUT);
      } finally {
        setInitialDataReady(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    let idleCallbackId: number | undefined;
    let timeoutId: number | undefined;
    const idleApi = window as unknown as {
      requestIdleCallback?: (
        callback: () => void,
        options?: { timeout: number },
      ) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    const connectAuth = () => {
      void getFirebaseClient()
        .then(({ auth, authModule }) => {
          if (cancelled) return;

          unsubscribe = authModule.onAuthStateChanged(
            auth,
            (firebaseUser) => {
              setUser(firebaseUser ? toGradeUser(firebaseUser) : null);
              setAuthReady(true);
              if (!firebaseUser) setInitialDataReady(true);
            },
            () => {
              setSyncStatus("error");
              setSyncMessage("Google 로그인 상태를 확인하지 못했습니다.");
              setAuthReady(true);
              setInitialDataReady(true);
            },
          );
        })
        .catch(() => {
          if (cancelled) return;
          setSyncStatus("error");
          setSyncMessage("Google 로그인에 연결하지 못했습니다.");
          setAuthReady(true);
          setInitialDataReady(true);
        });
    };

    if (idleApi.requestIdleCallback) {
      idleCallbackId = idleApi.requestIdleCallback(connectAuth, { timeout: 1200 });
    } else {
      timeoutId = window.setTimeout(connectAuth, 0);
    }

    return () => {
      cancelled = true;
      if (idleCallbackId !== undefined) {
        idleApi.cancelIdleCallback?.(idleCallbackId);
      }
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (!user) {
      queueMicrotask(() => {
        setDocuments([]);
        setActiveDocumentId(null);
      });
      persistedInputFingerprintRef.current = null;
      loadedDocumentRef.current = true;
      return;
    }

    queueMicrotask(() => {
      setSyncStatus("loading");
      setSyncMessage("문서함 불러오는 중");
    });

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    void getFirebaseClient()
      .then(({ db, firestoreModule }) => {
        if (cancelled) return;

        const documentsRef = firestoreModule.collection(
          db,
          "gradeUsers",
          user.uid,
          "documents",
        );
        const documentsQuery = firestoreModule.query(
          documentsRef,
          firestoreModule.orderBy("updatedAt", "desc"),
        );

        unsubscribe = firestoreModule.onSnapshot(
          documentsQuery,
          async (snapshot) => {
            if (cancelled) return;

            const nextDocuments = snapshot.docs.map((documentSnapshot) => {
              const data = documentSnapshot.data();

              return {
                id: documentSnapshot.id,
                title:
                  typeof data.title === "string" && data.title.trim()
                    ? data.title
                    : "새 성적 문서",
                subject:
                  typeof data.subject === "string" && data.subject.trim()
                    ? data.subject
                    : "과목 미정",
                updatedAt: timestampToMillis(data.updatedAt),
                createdAt: timestampToMillis(data.createdAt),
              };
            });
            const activeDocumentStorageKey = getActiveDocumentStorageKey(user.uid);
            const documentsInitializedStorageKey =
              getDocumentsInitializedStorageKey(user.uid);
            const savedDocumentId = window.localStorage.getItem(activeDocumentStorageKey);
            const nextActiveDocument =
              nextDocuments.find((item) => item.id === activeDocumentIdRef.current) ??
              nextDocuments.find((item) => item.id === savedDocumentId) ??
              nextDocuments[0];

            setDocuments(nextDocuments);

            if (nextActiveDocument) {
              window.localStorage.setItem(documentsInitializedStorageKey, "true");
              setActiveDocumentId(nextActiveDocument.id);
              window.localStorage.setItem(activeDocumentStorageKey, nextActiveDocument.id);
            } else if (!window.localStorage.getItem(documentsInitializedStorageKey)) {
              const legacySaved = window.localStorage.getItem(LEGACY_STORAGE_KEY);
              const legacyInput = legacySaved
                ? toGradeInput(JSON.parse(legacySaved) as StoredGradeInput)
                : DEFAULT_GRADE_INPUT;
              const createdDocument = await firestoreModule.addDoc(documentsRef, {
                title: getDocumentTitle(legacyInput),
                subject: getDocumentSubject(legacyInput),
                input: legacyInput,
                createdAt: firestoreModule.serverTimestamp(),
                updatedAt: firestoreModule.serverTimestamp(),
              });

              if (cancelled) return;
              window.localStorage.setItem(documentsInitializedStorageKey, "true");
              setActiveDocumentId(createdDocument.id);
              window.localStorage.setItem(activeDocumentStorageKey, createdDocument.id);
            } else {
              setActiveDocumentId(null);
              setInput(DEFAULT_GRADE_INPUT);
              window.localStorage.removeItem(activeDocumentStorageKey);
            }

            setSyncStatus("saved");
            setSyncMessage("문서함 동기화됨");
          },
          () => {
            setSyncStatus("error");
            setSyncMessage("내신 문서함을 불러오지 못했습니다.");
            setInitialDataReady(true);
          },
        );
      })
      .catch(() => {
        if (cancelled) return;
        setSyncStatus("error");
        setSyncMessage("내신 문서함에 연결하지 못했습니다.");
        setInitialDataReady(true);
      });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [user]);

  useEffect(() => {
    if (!user || !activeDocumentId) return;

    loadedDocumentRef.current = false;
    persistedInputFingerprintRef.current = null;
    queueMicrotask(() => {
      setSyncStatus("loading");
      setSyncMessage("문서 여는 중");
    });

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    void getFirebaseClient()
      .then(({ db, firestoreModule }) => {
        if (cancelled) return;

        const documentRef = firestoreModule.doc(
          db,
          "gradeUsers",
          user.uid,
          "documents",
          activeDocumentId,
        );

        unsubscribe = firestoreModule.onSnapshot(
          documentRef,
          (snapshot) => {
            if (cancelled) return;

            const data = snapshot.data();

            if (data?.input) {
              const nextInput = toGradeInput(data.input as Partial<GradeInput>);
              const nextFingerprint = getInputFingerprint(nextInput);
              const currentFingerprint = getInputFingerprint(inputRef.current);
              const hasUnsavedLocalDraft =
                localDraftFingerprintRef.current === currentFingerprint &&
                currentFingerprint !== nextFingerprint;

              persistedInputFingerprintRef.current = nextFingerprint;

              if (!hasUnsavedLocalDraft) {
                localDraftFingerprintRef.current = null;
                inputRef.current = nextInput;
                persistInputLocally(nextInput);
                setInput((current) =>
                  getInputFingerprint(current) === nextFingerprint ? current : nextInput,
                );
              }
            }

            loadedDocumentRef.current = true;
            setDocumentLoadVersion((version) => version + 1);
            setSyncStatus("saved");
            setSyncMessage("저장됨");
            setInitialDataReady(true);
          },
          () => {
            loadedDocumentRef.current = true;
            setSyncStatus("error");
            setSyncMessage("선택한 내신 문서를 열지 못했습니다.");
            setInitialDataReady(true);
          },
        );
      })
      .catch(() => {
        if (cancelled) return;
        loadedDocumentRef.current = true;
        setSyncStatus("error");
        setSyncMessage("선택한 내신 문서를 열지 못했습니다.");
        setInitialDataReady(true);
      });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [user, activeDocumentId]);

  useEffect(() => {
    if (!user || !activeDocumentId || !loadedDocumentRef.current) return;

    const inputFingerprint = getInputFingerprint(input);
    if (inputFingerprint === persistedInputFingerprintRef.current) return;

    setSyncStatus("saving");
    setSyncMessage("저장 중");

    const timeout = window.setTimeout(async () => {
      try {
        const { db, firestoreModule } = await getFirebaseClient();
        const documentRef = firestoreModule.doc(
          db,
          "gradeUsers",
          user.uid,
          "documents",
          activeDocumentId,
        );

        await firestoreModule.setDoc(
          documentRef,
          {
            title: getDocumentTitle(input),
            subject: getDocumentSubject(input),
            input: {
              ...input,
              gradeScale: "5",
            },
            updatedAt: firestoreModule.serverTimestamp(),
          },
          { merge: true },
        );

        persistedInputFingerprintRef.current = inputFingerprint;
        if (getInputFingerprint(inputRef.current) === inputFingerprint) {
          localDraftFingerprintRef.current = null;
        }
        setSyncStatus("saved");
        setSyncMessage("저장됨");
      } catch {
        setSyncStatus("error");
        setSyncMessage("내신 문서를 저장하지 못했습니다.");
      }
    }, 650);

    return () => window.clearTimeout(timeout);
  }, [user, activeDocumentId, input, documentLoadVersion]);

  const analysis = useMemo(() => analyzeGradeInput(input), [input]);

  function updateInput<Key extends keyof GradeInput>(key: Key, value: GradeInput[Key]) {
    setInput((current) => {
      const nextInput: GradeInput = {
        ...current,
        [key]: value,
        gradeScale: "5",
      };
      const normalizedTarget = normalizePredictionTarget(nextInput.predictionTarget);

      nextInput.predictionTarget = normalizedTarget;
      if (normalizedTarget !== "semester") {
        nextInput.predictionModel = "inverseNormal";
      }

      inputRef.current = nextInput;
      localDraftFingerprintRef.current = getInputFingerprint(nextInput);
      persistInputLocally(nextInput);

      return nextInput;
    });
  }

  function resetInput() {
    inputRef.current = DEFAULT_GRADE_INPUT;
    localDraftFingerprintRef.current = getInputFingerprint(DEFAULT_GRADE_INPUT);
    persistInputLocally(DEFAULT_GRADE_INPUT);
    setInput(DEFAULT_GRADE_INPUT);
  }

  async function resetDocument(documentId: string) {
    if (!user) return;

    try {
      const { db, firestoreModule } = await getFirebaseClient();
      const defaultInputFingerprint = getInputFingerprint(DEFAULT_GRADE_INPUT);

      setSyncStatus("saving");
      setSyncMessage("내신 문서 초기화 중");
      await firestoreModule.setDoc(
        firestoreModule.doc(db, "gradeUsers", user.uid, "documents", documentId),
        {
          title: "새 성적 문서",
          subject: "과목 미정",
          input: DEFAULT_GRADE_INPUT,
          updatedAt: firestoreModule.serverTimestamp(),
        },
        { merge: true },
      );

      if (documentId === activeDocumentId) {
        inputRef.current = DEFAULT_GRADE_INPUT;
        persistedInputFingerprintRef.current = defaultInputFingerprint;
        localDraftFingerprintRef.current = null;
        persistInputLocally(DEFAULT_GRADE_INPUT);
        setInput(DEFAULT_GRADE_INPUT);
      }

      setSyncStatus("saved");
      setSyncMessage("내신 문서를 초기화했습니다.");
      return true;
    } catch {
      setSyncStatus("error");
      setSyncMessage("내신 문서를 초기화하지 못했습니다.");
      return false;
    }
  }

  async function signInWithGoogle() {
    try {
      const { auth, googleProvider, authModule } = await getFirebaseClient();

      setSyncStatus("loading");
      setSyncMessage("Google 로그인 중");
      const credential = await authModule.signInWithPopup(auth, googleProvider);

      return toGradeUser(credential.user);
    } catch {
      setSyncStatus("error");
      setSyncMessage("Google 로그인에 실패했습니다.");
      return null;
    }
  }

  async function signOutAccount() {
    try {
      const { auth, authModule } = await getFirebaseClient();

      await authModule.signOut(auth);
    } catch {
      setSyncStatus("error");
      setSyncMessage("로그아웃에 실패했습니다.");
    }

    setUser(null);
    setDocuments([]);
    setActiveDocumentId(null);
    setInput(DEFAULT_GRADE_INPUT);
    setSyncStatus("idle");
    setSyncMessage("");
    setInitialDataReady(true);
  }

  async function createDocument() {
    if (!user) return;

    try {
      const { db, firestoreModule } = await getFirebaseClient();
      const documentsRef = firestoreModule.collection(
        db,
        "gradeUsers",
        user.uid,
        "documents",
      );
      const createdDocument = await firestoreModule.addDoc(documentsRef, {
        title: "새 성적 문서",
        subject: "과목 미정",
        input: DEFAULT_GRADE_INPUT,
        createdAt: firestoreModule.serverTimestamp(),
        updatedAt: firestoreModule.serverTimestamp(),
      });

      window.localStorage.setItem(getDocumentsInitializedStorageKey(user.uid), "true");
      setActiveDocumentId(createdDocument.id);
      setInput(DEFAULT_GRADE_INPUT);
      window.localStorage.setItem(getActiveDocumentStorageKey(user.uid), createdDocument.id);
    } catch {
      setSyncStatus("error");
      setSyncMessage("새 내신 문서를 만들지 못했습니다.");
    }
  }

  function openDocument(documentId: string) {
    if (!user) return;

    setActiveDocumentId(documentId);
    window.localStorage.setItem(getActiveDocumentStorageKey(user.uid), documentId);
  }

  async function deleteDocument(documentId: string) {
    if (!user) return;

    try {
      const { db, firestoreModule } = await getFirebaseClient();

      await firestoreModule.deleteDoc(
        firestoreModule.doc(db, "gradeUsers", user.uid, "documents", documentId),
      );

      if (documentId === activeDocumentId) {
        const nextDocument = documents.find((item) => item.id !== documentId);

        if (nextDocument) {
          openDocument(nextDocument.id);
        } else {
          setActiveDocumentId(null);
          setInput(DEFAULT_GRADE_INPUT);
          window.localStorage.removeItem(getActiveDocumentStorageKey(user.uid));
        }
      }
    } catch {
      setSyncStatus("error");
      setSyncMessage("내신 문서를 삭제하지 못했습니다.");
    }
  }

  async function refreshDocuments() {
    if (!user) return;

    try {
      const { db, firestoreModule } = await getFirebaseClient();
      const documentsQuery = firestoreModule.query(
        firestoreModule.collection(db, "gradeUsers", user.uid, "documents"),
        firestoreModule.orderBy("updatedAt", "desc"),
      );
      const snapshot = await firestoreModule.getDocs(documentsQuery);

      setDocuments(
        snapshot.docs.map((documentSnapshot) => {
          const data = documentSnapshot.data();

          return {
            id: documentSnapshot.id,
            title:
              typeof data.title === "string" && data.title.trim()
                ? data.title
                : "새 성적 문서",
            subject:
              typeof data.subject === "string" && data.subject.trim()
                ? data.subject
                : "과목 미정",
            updatedAt: timestampToMillis(data.updatedAt),
            createdAt: timestampToMillis(data.createdAt),
          };
        }),
      );
    } catch {
      setSyncStatus("error");
      setSyncMessage("내신 문서함을 새로고침하지 못했습니다.");
    }
  }

  return {
    input,
    setInput,
    updateInput,
    resetInput,
    resetDocument,
    analysis,
    shareImported,
    user,
    authReady,
    isInitialLoading: !initialDataReady,
    signInWithGoogle,
    signOutAccount,
    documents,
    activeDocumentId,
    createDocument,
    openDocument,
    deleteDocument,
    refreshDocuments,
    syncStatus,
    syncMessage,
  };
}
