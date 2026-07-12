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

## Digital Asset Links

웹 검증 파일은 `public/.well-known/assetlinks.json`입니다. 현재 값은 이 로컬 개발 환경의 debug keystore SHA-256 fingerprint입니다.

Play Store 또는 별도 릴리스 keystore로 배포할 때는 아래 명령으로 SHA-256 값을 확인한 뒤 `assetlinks.json`에 추가하거나 교체해야 합니다.

```bash
keytool -list -v -keystore <release-key.jks> -alias <alias>
```

배포된 사이트에서 다음 URL이 200으로 열려야 TWA 주소창이 숨겨집니다.

```text
https://mygrade0.netlify.app/.well-known/assetlinks.json
```
