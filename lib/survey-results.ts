export const SURVEY_STORAGE_KEY = "mygrade.surveyResults.v1";

export type SurveyRecord = {
  id: string;
  subject: string;
  predictedGrade: number;
  actualGrade: number | null;
  satisfaction: number;
  confidencePercent: number | null;
  createdAt: number;
  updatedAt: number;
};

export type SurveySummary = {
  totalCount: number;
  comparedCount: number;
  pendingCount: number;
  averageSatisfaction: number | null;
  exactMatchRate: number | null;
  averageGradeError: number | null;
};

function isGrade(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 5
  );
}

function normalizeRecord(value: unknown): SurveyRecord | null {
  if (!value || typeof value !== "object") return null;

  const record = value as Partial<SurveyRecord>;
  if (
    typeof record.id !== "string" ||
    typeof record.subject !== "string" ||
    !isGrade(record.predictedGrade) ||
    !isGrade(record.satisfaction) ||
    (record.actualGrade !== null &&
      record.actualGrade !== undefined &&
      !isGrade(record.actualGrade)) ||
    typeof record.createdAt !== "number" ||
    typeof record.updatedAt !== "number"
  ) {
    return null;
  }

  return {
    id: record.id,
    subject: record.subject.trim() || "과목 미정",
    predictedGrade: record.predictedGrade,
    actualGrade: record.actualGrade ?? null,
    satisfaction: record.satisfaction,
    confidencePercent:
      typeof record.confidencePercent === "number" &&
      Number.isFinite(record.confidencePercent)
        ? Math.min(100, Math.max(0, record.confidencePercent))
        : null,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export function readSurveyRecords(): SurveyRecord[] {
  try {
    const saved = window.localStorage.getItem(SURVEY_STORAGE_KEY);
    if (!saved) return [];

    const parsed = JSON.parse(saved) as unknown;
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map(normalizeRecord)
      .filter((record): record is SurveyRecord => record !== null)
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

export function writeSurveyRecords(records: SurveyRecord[]) {
  window.localStorage.setItem(SURVEY_STORAGE_KEY, JSON.stringify(records));
}

export function summarizeSurveyRecords(
  records: SurveyRecord[],
): SurveySummary {
  const compared = records.filter(
    (record): record is SurveyRecord & { actualGrade: number } =>
      record.actualGrade !== null,
  );
  const averageSatisfaction =
    records.length > 0
      ? records.reduce((sum, record) => sum + record.satisfaction, 0) /
        records.length
      : null;
  const exactMatches = compared.filter(
    (record) => record.predictedGrade === record.actualGrade,
  ).length;
  const averageGradeError =
    compared.length > 0
      ? compared.reduce(
          (sum, record) =>
            sum + Math.abs(record.predictedGrade - record.actualGrade),
          0,
        ) / compared.length
      : null;

  return {
    totalCount: records.length,
    comparedCount: compared.length,
    pendingCount: records.length - compared.length,
    averageSatisfaction,
    exactMatchRate:
      compared.length > 0 ? (exactMatches / compared.length) * 100 : null,
    averageGradeError,
  };
}
