const siteUrl = new URL(process.env.TWA_SITE_URL ?? "https://mygrade0.netlify.app");
const packageName = process.env.TWA_PACKAGE_NAME ?? "app.mygrade.twa";
const expectedFingerprint = process.env.TWA_SHA256?.toUpperCase().replaceAll("-", ":");

if (siteUrl.protocol !== "https:") {
  throw new Error("TWA_SITE_URL은 HTTPS 주소여야 합니다.");
}

async function fetchRequired(pathname) {
  const url = new URL(pathname, siteUrl);
  const response = await fetch(url, { redirect: "manual" });

  if (response.type === "opaqueredirect" || (response.status >= 300 && response.status < 400)) {
    throw new Error(`${url}은(는) 리디렉션 없이 직접 제공되어야 합니다.`);
  }

  if (!response.ok) {
    throw new Error(`${url} 응답이 ${response.status}입니다.`);
  }

  return { url, response };
}

const { url: assetLinksUrl, response: assetLinksResponse } = await fetchRequired(
  "/.well-known/assetlinks.json",
);
const assetLinksContentType = assetLinksResponse.headers.get("content-type") ?? "";

if (!assetLinksContentType.toLowerCase().startsWith("application/json")) {
  throw new Error(`${assetLinksUrl}의 Content-Type이 JSON이 아닙니다: ${assetLinksContentType}`);
}

const statements = await assetLinksResponse.json();
if (!Array.isArray(statements)) {
  throw new Error("assetlinks.json의 최상위 값은 배열이어야 합니다.");
}

const statement = statements.find(
  (item) =>
    item?.target?.namespace === "android_app" &&
    item?.target?.package_name === packageName &&
    item?.relation?.includes("delegate_permission/common.handle_all_urls"),
);

if (!statement) {
  throw new Error(`${packageName}의 handle_all_urls Digital Asset Links 항목을 찾지 못했습니다.`);
}

const fingerprints = statement.target.sha256_cert_fingerprints ?? [];
if (!Array.isArray(fingerprints) || fingerprints.length === 0) {
  throw new Error("SHA-256 인증서 지문이 없습니다.");
}

if (expectedFingerprint && !fingerprints.includes(expectedFingerprint)) {
  throw new Error("TWA_SHA256 인증서 지문이 assetlinks.json에 없습니다.");
}

const { url: manifestUrl, response: manifestResponse } = await fetchRequired(
  "/manifest.webmanifest",
);
const manifestContentType = manifestResponse.headers.get("content-type") ?? "";

if (!manifestContentType.toLowerCase().startsWith("application/manifest+json")) {
  throw new Error(`${manifestUrl}의 Content-Type이 Web App Manifest가 아닙니다: ${manifestContentType}`);
}

await manifestResponse.json();

console.log(`Digital Asset Links 확인 완료: ${assetLinksUrl}`);
console.log(`패키지: ${packageName}`);
console.log(`등록된 SHA-256: ${fingerprints.join(", ")}`);
console.log(`Web App Manifest 확인 완료: ${manifestUrl}`);
