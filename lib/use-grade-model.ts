"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Timestamp,
} from "firebase/firestore";
import { getFirebaseClient } from "./firebase";
import {
  analyzeGradeInput,
  DEFAULT_GRADE_INPUT,
  normalizePredictionModel,
  type GradeInput,
} from "./grade-analysis";
import { decodeSharedGradeInput } from "./grade-share";

const LEGACY_STORAGE_KEY = "mygrade.input.v4";
const ACTIVE_DOCUMENT_KEY = "mygrade.activeDocument.v1";
const SHARED_SAMPLES_HIDDEN_KEY = "mygrade.sharedSamplesHidden.v1";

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
    predictionModel: normalizePredictionModel(input.predictionModel),
    courseStudentCount:
      input.courseStudentCount ??
      (input as StoredGradeInput).totalStudents ??
      DEFAULT_GRADE_INPUT.courseStudentCount,
    friendSamples: Array.isArray(input.friendSamples) ? input.friendSamples : [],
  };
}

/**
 * Firestore 스냅샷은 값이 같아도 새 객체로 전달된다. 입력값 자체만 직렬화한 지문을
 * 비교해 원격 동기화가 다시 자동저장을 부르는 순환을 막는다.
 */
function getInputFingerprint(input: GradeInput) {
  return JSON.stringify({
    subject: input.subject,
    gradeScale: "5",
    predictionModel: normalizePredictionModel(input.predictionModel),
    courseStudentCount: input.courseStudentCount,
    myMidtermScore: input.myMidtermScore,
    midtermAverage: input.midtermAverage,
    midtermSd: input.midtermSd,
    myFinalScore: input.myFinalScore,
    friendSamples: input.friendSamples.map((sample) => ({
      midtermScore: sample.midtermScore,
      finalScore: sample.finalScore,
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
  if (value && typeof (value as Timestamp).toMillis === "function") {
    return (value as Timestamp).toMillis();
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

export function useGradeModel() {
  const [input, setInput] = useState<GradeInput>(DEFAULT_GRADE_INPUT);
  const [user, setUser] = useState<GradeUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [initialDataReady, setInitialDataReady] = useState(false);
  const [documents, setDocuments] = useState<GradeDocumentMeta[]>([]);
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null);
  const [shareImported, setShareImported] = useState(false);
  const [sharedSamplesHidden, setSharedSamplesHidden] = useState(false);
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
        const hiddenSaved = window.localStorage.getItem(SHARED_SAMPLES_HIDDEN_KEY);
        const localSaved = window.localStorage.getItem(LEGACY_STORAGE_KEY);
        const searchParams = new URLSearchParams(window.location.search);
        const sharedData = searchParams.get("s") ?? searchParams.get("share");
        const sharedInput = sharedData ? decodeSharedGradeInput(sharedData) : null;

        setSharedSamplesHidden(hiddenSaved === "true");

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
          setSharedSamplesHidden(true);
          window.localStorage.setItem(SHARED_SAMPLES_HIDDEN_KEY, "true");
          window.history.replaceState(null, "", window.location.pathname);
          loadedDocumentRef.current = true;
        }
      } catch {
        setInput(DEFAULT_GRADE_INPUT);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      const { auth } = getFirebaseClient();

      return onAuthStateChanged(
        auth,
        (firebaseUser) => {
          setUser(firebaseUser ? toGradeUser(firebaseUser) : null);
          setAuthReady(true);
          setInitialDataReady(!firebaseUser);
        },
        (error) => {
          setSyncStatus("error");
          setSyncMessage(error.message);
          setAuthReady(true);
          setInitialDataReady(true);
        },
      );
    } catch (error) {
      queueMicrotask(() => {
        setSyncStatus("error");
        setSyncMessage(error instanceof Error ? error.message : "Firebase Auth 연결 실패");
        setAuthReady(true);
        setInitialDataReady(true);
      });
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setDocuments([]);
      setActiveDocumentId(null);
      persistedInputFingerprintRef.current = null;
      loadedDocumentRef.current = true;
      return;
    }

    queueMicrotask(() => {
      setSyncStatus("loading");
      setSyncMessage("문서함 불러오는 중");
    });

    try {
      const { db } = getFirebaseClient();
      const documentsRef = collection(db, "gradeUsers", user.uid, "documents");
      const documentsQuery = query(documentsRef, orderBy("updatedAt", "desc"));

      return onSnapshot(
        documentsQuery,
        async (snapshot) => {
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
          const savedDocumentId = window.localStorage.getItem(activeDocumentStorageKey);
          const nextActiveDocument =
            nextDocuments.find((item) => item.id === activeDocumentIdRef.current) ??
            nextDocuments.find((item) => item.id === savedDocumentId) ??
            nextDocuments[0];

          setDocuments(nextDocuments);

          if (nextActiveDocument) {
            setActiveDocumentId(nextActiveDocument.id);
            window.localStorage.setItem(activeDocumentStorageKey, nextActiveDocument.id);
          } else {
            const legacySaved = window.localStorage.getItem(LEGACY_STORAGE_KEY);
            const legacyInput = legacySaved
              ? toGradeInput(JSON.parse(legacySaved) as StoredGradeInput)
              : DEFAULT_GRADE_INPUT;
            const createdDocument = await addDoc(documentsRef, {
              title: getDocumentTitle(legacyInput),
              subject: getDocumentSubject(legacyInput),
              input: legacyInput,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });

            setActiveDocumentId(createdDocument.id);
            window.localStorage.setItem(activeDocumentStorageKey, createdDocument.id);
          }

          setSyncStatus("saved");
          setSyncMessage("문서함 동기화됨");
        },
        (error) => {
          setSyncStatus("error");
          setSyncMessage(error.message);
          setInitialDataReady(true);
        },
      );
    } catch (error) {
      queueMicrotask(() => {
        setSyncStatus("error");
        setSyncMessage(error instanceof Error ? error.message : "Firestore 연결 실패");
        setInitialDataReady(true);
      });
    }
  }, [user]);

  useEffect(() => {
    if (!user || !activeDocumentId) return;

    loadedDocumentRef.current = false;
    persistedInputFingerprintRef.current = null;
    queueMicrotask(() => {
      setSyncStatus("loading");
      setSyncMessage("문서 여는 중");
    });

    try {
      const { db } = getFirebaseClient();
      const documentRef = doc(db, "gradeUsers", user.uid, "documents", activeDocumentId);

      return onSnapshot(
        documentRef,
        (snapshot) => {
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
        (error) => {
          loadedDocumentRef.current = true;
          setSyncStatus("error");
          setSyncMessage(error.message);
          setInitialDataReady(true);
        },
      );
    } catch (error) {
      loadedDocumentRef.current = true;
      queueMicrotask(() => {
        setSyncStatus("error");
        setSyncMessage(error instanceof Error ? error.message : "Firestore 문서 열기 실패");
        setInitialDataReady(true);
      });
    }
  }, [user, activeDocumentId]);

  useEffect(() => {
    if (!user || !activeDocumentId || !loadedDocumentRef.current) return;

    const inputFingerprint = getInputFingerprint(input);
    if (inputFingerprint === persistedInputFingerprintRef.current) return;

    setSyncStatus("saving");
    setSyncMessage("저장 중");

    const timeout = window.setTimeout(async () => {
      try {
        const { db } = getFirebaseClient();
        const documentRef = doc(db, "gradeUsers", user.uid, "documents", activeDocumentId);

        await setDoc(
          documentRef,
          {
            title: getDocumentTitle(input),
            subject: getDocumentSubject(input),
            input: {
              ...input,
              gradeScale: "5",
            },
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );

        persistedInputFingerprintRef.current = inputFingerprint;
        if (getInputFingerprint(inputRef.current) === inputFingerprint) {
          localDraftFingerprintRef.current = null;
        }
        setSyncStatus("saved");
        setSyncMessage("저장됨");
      } catch (error) {
        setSyncStatus("error");
        setSyncMessage(error instanceof Error ? error.message : "Firestore 저장 실패");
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
    setSharedSamplesHidden(false);
    window.localStorage.removeItem(SHARED_SAMPLES_HIDDEN_KEY);
  }

  async function signInWithGoogle() {
    try {
      const { auth, googleProvider } = getFirebaseClient();

      setSyncStatus("loading");
      setSyncMessage("Google 로그인 중");
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setSyncStatus("error");
      setSyncMessage(error instanceof Error ? error.message : "Google 로그인 실패");
    }
  }

  async function signOutAccount() {
    try {
      const { auth } = getFirebaseClient();

      await signOut(auth);
    } catch (error) {
      setSyncStatus("error");
      setSyncMessage(error instanceof Error ? error.message : "로그아웃 실패");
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
      const { db } = getFirebaseClient();
      const documentsRef = collection(db, "gradeUsers", user.uid, "documents");
      const createdDocument = await addDoc(documentsRef, {
        title: "새 성적 문서",
        subject: "과목 미정",
        input: DEFAULT_GRADE_INPUT,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setActiveDocumentId(createdDocument.id);
      setInput(DEFAULT_GRADE_INPUT);
      window.localStorage.setItem(getActiveDocumentStorageKey(user.uid), createdDocument.id);
    } catch (error) {
      setSyncStatus("error");
      setSyncMessage(error instanceof Error ? error.message : "Firestore 문서 생성 실패");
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
      const { db } = getFirebaseClient();

      await deleteDoc(doc(db, "gradeUsers", user.uid, "documents", documentId));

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
    } catch (error) {
      setSyncStatus("error");
      setSyncMessage(error instanceof Error ? error.message : "Firestore 문서 삭제 실패");
    }
  }

  async function refreshDocuments() {
    if (!user) return;

    try {
      const { db } = getFirebaseClient();
      const documentsQuery = query(
        collection(db, "gradeUsers", user.uid, "documents"),
        orderBy("updatedAt", "desc"),
      );
      const snapshot = await getDocs(documentsQuery);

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
    } catch (error) {
      setSyncStatus("error");
      setSyncMessage(error instanceof Error ? error.message : "Firestore 새로고침 실패");
    }
  }

  return {
    input,
    setInput,
    updateInput,
    resetInput,
    analysis,
    shareImported,
    sharedSamplesHidden,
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
