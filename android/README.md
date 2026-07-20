# 내신등급 전망대 TWA

이 폴더는 `https://mygrade0.netlify.app` PWA를 Android Trusted Web Activity로 감싸는 프로젝트입니다.

## 빌드

```bash
npm run twa:debug
```

릴리스 빌드는 서명 설정을 추가한 뒤 실행합니다.

```bash
npm run twa:release
```

## 출시 전 딥링크 · Digital Asset Links

앱은 `https://mygrade0.netlify.app/*`를 App Link로 열도록 AndroidManifest에 등록되어 있습니다.
웹 검증 파일은 `public/.well-known/assetlinks.json`이며, 배포 시
`/.well-known/assetlinks.json`에서 리디렉션 없이 JSON으로 제공됩니다.

현재 파일에는 로컬 debug 인증서와 이 프로젝트의 release/upload 인증서 SHA-256이
들어 있습니다. Google Play App Signing을 사용한다면 **Play Console → 출시 → 설정 →
앱 서명**에 표시되는 `앱 서명 인증서` SHA-256도 반드시 이 파일에 추가해야 합니다.
업로드 키의 지문만 등록하면 설치본의 TWA 검증은 통과하지 않습니다.

배포 후 아래 명령으로 웹 자산과 패키지명을 확인합니다.

```bash
npm run twa:verify-web
```

Play 앱 서명 인증서까지 검증하려면 다음처럼 실행합니다.

```bash
TWA_SHA256="AA:BB:..." npm run twa:verify-web
```

기기 연결 후 App Link 상태는 아래 명령으로 확인할 수 있습니다.

```bash
adb shell pm get-app-links app.mygrade.twa
adb shell am start -a android.intent.action.VIEW \
  -c android.intent.category.BROWSABLE \
  -d "https://mygrade0.netlify.app/analysis"
```
