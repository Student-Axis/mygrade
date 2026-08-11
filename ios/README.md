# 내신등급 전망대 iOS

Capacitor 8 기반 iOS 앱입니다. 웹 자산은 원격 사이트를 띄우지 않고 앱 번들에 포함됩니다.

## 웹 자산 및 네이티브 프로젝트 동기화

프로젝트 루트에서 실행합니다.

```bash
npm run ios:assets
npm run ios:sync
```

## Xcode에서 실행 및 배포

macOS에서 다음 명령으로 Xcode 프로젝트를 엽니다.

```bash
npm run ios:open
```

1. `App` 타깃의 Signing & Capabilities에서 Apple Developer Team을 선택합니다.
2. Bundle Identifier `app.mygrade.ios`가 개발자 계정에 등록된 값과 다르면 Xcode와 `capacitor.config.ts`를 함께 변경합니다.
3. 실제 기기와 시뮬레이터에서 로그인, 문서 저장, 공유, 오프라인 화면을 확인합니다.
4. Product > Archive를 실행합니다.
5. Organizer에서 Distribute App > App Store Connect > Upload를 선택합니다.

첫 업로드 버전은 `1.0.0`, 빌드 번호는 `1`, 최소 지원 버전은 iOS 15입니다.

## 제출 전 필요한 계정 설정

- Apple Developer Program 멤버십과 App Store Connect 앱 레코드
- App ID와 일치하는 Bundle Identifier
- Firebase Authentication을 사용할 경우 Firebase Console에 iOS 앱을 추가하고 네이티브 Google 로그인 구성을 완료
- App Store Connect의 개인정보 처리방침 URL, 앱 개인정보 응답, 연령 등급, 스크린샷
