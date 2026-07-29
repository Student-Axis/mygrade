# 설문 DB·관리자 설정

## 1. DB 보안 규칙 배포

프로젝트 루트에서 아래 명령을 실행합니다.

```bash
firebase deploy --only firestore:rules
```

배포 후 설문은 `surveyResponses/{responseId}`에 저장됩니다. 로그인 사용자는
자신의 응답만 읽고 수정하거나 삭제할 수 있습니다.

## 2. 설문 관리자 지정

1. Firebase Console의 **Authentication > Users**에서 관리자 Google 계정의
   `User UID`를 확인합니다.
2. Firebase Console의 **데이터베이스 > 데이터**에서 `surveyAdmins`
   컬렉션을 만듭니다.
3. 문서 ID를 위에서 확인한 `User UID`와 정확히 같게 지정합니다.
4. 문서에는 `enabled: true` 같은 임의의 필드 하나를 추가합니다.

관리자 등록 문서는 Firebase Console이나 Admin SDK에서만 만들 수 있습니다.
앱 사용자는 보안 규칙상 관리자 문서를 생성하거나 변경할 수 없습니다.

## 3. 관리자 화면

관리자 계정으로 로그인한 뒤 아래 경로를 엽니다.

```text
/admin/surveys
```

전체 응답 통계, 과목·이름·이메일 검색, 비교 상태 필터와 CSV 내려받기를
사용할 수 있습니다.
