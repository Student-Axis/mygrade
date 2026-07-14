# 내신등급 전망대

## Firestore 환경변수

Firebase 콘솔의 Web App 설정값을 `.env.local` 또는 배포 환경에 추가합니다.

```env
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=
```

Google 로그인은 Firebase Authentication에서 Google provider를 활성화해야 합니다.

Firestore 데이터는 로그인 사용자별로 아래 경로에 저장됩니다.

```text
gradeUsers/{uid}/documents/{documentId}
```

보안 규칙은 `firestore.rules`에 있으며, Firebase CLI 로그인 후 아래 명령으로 배포합니다.

```bash
firebase deploy --only firestore:rules
```

Service account JSON은 브라우저 앱에 넣지 않습니다. Admin SDK가 필요한 서버 코드에서만
비공개 환경변수로 사용합니다.
