# yar-mirror

거울샷 찍기 좋은 스팟을 사용자끼리 공유하는 지도 앱입니다.
현재 위치 주변 스팟 조회, 스팟 등록, 스팟 상세, 스팟까지 도보 안내 기능을 제공합니다.

Spring Boot REST API 서버(`backend/`)와 React Native(Expo) 클라이언트(`mobile/`)로 구성된 모노레포입니다.
모바일 앱과 웹앱은 같은 `mobile/` 코드로 빌드합니다.

클라이언트는 화면 이동을 앱 안에서 처리하는 **SPA(Single-Page Application)** 구조이며,
서버는 화면을 렌더링하지 않고 **JSON API**만 제공합니다.
클라이언트는 JWT를 `Authorization: Bearer` 헤더에 담아 API를 호출하고, 응답 JSON으로 화면을 갱신합니다.

- **웹앱:** [yarmirror.com.de](https://yarmirror.com.de)
- **API:** [api.yarmirror.com.de](https://api.yarmirror.com.de)


- [제품 요구사항 (PRD)](docs/PRD.md)
- [개발 계획 (PLAN)](docs/PLAN.md)
- [이슈, 세션, 보드 운영 방식](docs/WORKFLOW.md)
- [배포 절차](docs/DEPLOY.md)

## 기술 스택

| 구분 | 기술 | 비고 |
| --- | --- | --- |
| 언어 (서버) | Java 17 | Gradle toolchain |
| 프레임워크 | Spring Boot 3.5.3 | Web, Data JPA, Validation, Security, OAuth2 Client |
| 데이터 접근 | Spring Data JPA, Hibernate Spatial | 위치 컬럼은 JTS `Point` |
| 데이터베이스 | PostgreSQL 16 + PostGIS 3.4 | 로컬은 Docker 이미지 `postgis/postgis:16-3.4` |
| DB 마이그레이션 | Flyway (`flyway-core`, `flyway-database-postgresql`) | 기동 시 `db/migration` 실행, JPA는 `ddl-auto: validate` |
| 인증 | JWT (jjwt 0.12.6), 카카오/구글 OAuth2 | access + refresh 토큰, refresh는 해시로 저장 |
| 사진 저장소 | Cloudflare R2 (AWS SDK S3 2.57.8) | 로컬은 디스크 저장(`STORAGE_TYPE=local`) |
| 도보 경로 | TMAP 보행자 경로 API | 서버가 대신 호출 |
| 클라이언트 | React Native 0.86, Expo 57, React 19, TypeScript 6 | 모바일 앱과 웹(`react-native-web`) |
| 지도 | 카카오맵 JavaScript SDK | 모바일은 WebView, 웹은 iframe |
| 빌드 | Gradle 8.14.3 (wrapper), npm | 서버는 Docker 이미지, 웹은 `expo export` |
| 테스트 | JUnit 5, Spring Boot Test, Jest (jest-expo) | 서버 테스트는 DB 없이 실행 |
| CI/배포 | GitHub Actions, GHCR, Lightsail(Docker Compose, Caddy), Cloudflare Pages | PR 검증, 백엔드/웹 배포 |

버전은 `backend/build.gradle`, `mobile/package.json`, `docker-compose.yml` 선언 기준입니다.
실제 운영 서버 구성은 [배포 절차](docs/DEPLOY.md)를 확인해야 합니다.

## 주요 기능

| 영역 | 기능 |
| --- | --- |
| 인증 | 카카오/구글 소셜 로그인, JWT 발급, 토큰 자동 갱신, 로그인 유지 |
| 지도 | 현재 위치 지도, 실시간 내 위치, 장소 검색, 위치 권한 거부 시 기본 좌표 |
| 스팟 | 주변 스팟 조회와 마커 표시, 지도 이동 시 재조회, 스팟 상세(사진, 주소, 거리), 스팟 등록(위치 지정, 사진 1장) |
| 길안내 | 스팟까지 도보 경로 조회, 지도에 경로선 표시 |

위 목록은 소스에 구현된 기능 기준입니다. 예정 기능(P1)은 [PRD](docs/PRD.md)를 확인합니다.

## 프로젝트 구조

```text
.
├── docker-compose.yml                   # 로컬 개발 DB (PostgreSQL + PostGIS, 호스트 포트 5433)
├── .env.example                         # 로컬 DB 계정 예시
├── .github/
│   ├── workflows/                       # PR CI, 연결 이슈 닫기, 백엔드 배포 workflow
│   ├── ISSUE_TEMPLATE/                  # 기능, 버그 이슈 템플릿
│   └── pull_request_template.md
├── deploy/                              # 운영 서버용 Compose, Caddyfile, 배포/백업 스크립트
├── docs/                                # PRD, PLAN, WORKFLOW, DEPLOY, 이슈별 핸드오프(handoff/)
├── backend/
│   ├── build.gradle                     # 의존성 및 빌드 설정
│   ├── Dockerfile                       # 운영 이미지 빌드
│   ├── .env.example                     # 로컬 OAuth, JWT, 저장소 설정 예시
│   └── src/main
│       ├── java/com/yarmirror/backend
│       │   ├── auth/                    # OAuth 로그인, JWT 발급/검증, refresh 토큰 회전
│       │   ├── spot/                    # 스팟 등록/조회, 업로드 확인, 거리 계산
│       │   ├── route/                   # TMAP 도보 경로 프록시
│       │   ├── storage/                 # 사진 저장소 포트와 어댑터 (local, s3)
│       │   ├── user/                    # 사용자 엔티티와 리포지토리
│       │   └── common/                  # 공통 설정, 에러 응답, 예외 처리
│       └── resources
│           ├── application.yml          # local, prod 프로필 설정
│           └── db/migration/            # Flyway 마이그레이션 (V{n}__{설명}.sql)
└── mobile/
    ├── App.tsx, index.ts                # 앱 진입점
    ├── app.config.ts                    # Expo 설정, 환경 변수 주입
    ├── .env.example                     # API 주소, 카카오/구글 키 예시
    └── src
        ├── api/                         # API 클라이언트 (axios, 토큰 갱신)
        ├── auth/                        # 로그인 상태, OAuth, 토큰 저장
        ├── components/                  # 카카오맵 뷰, 장소 검색, 스팟 미리보기
        ├── hooks/                       # 현재 위치, 지도 영역 debounce, 주소 조회
        ├── navigation/                  # 화면 이동 설정
        ├── screens/                     # 로그인, 지도, 스팟 상세, 스팟 등록 화면
        └── config/                      # 상수, 환경 변수
```

백엔드는 도메인별 패키지 구조입니다.
각 도메인 패키지 안에 `controller`, `service`, `repository`, `entity`, `dto` 등을 둡니다.
기능을 찾을 때는 도메인 패키지와 함께 Controller의 요청 URL을 확인합니다.

## 요청 처리 흐름

클라이언트가 API를 호출하면 Spring Security 필터가 먼저 JWT를 확인하고,
DispatcherServlet이 해당 Controller로 전달합니다.
DB 접근이 필요한 일반적인 요청은 다음 흐름으로 처리합니다.

```text
클라이언트 요청 (Authorization: Bearer <access token>)
  → JwtAuthenticationFilter (토큰 검증, 사용자 정보 저장)
  → DispatcherServlet → Controller
  → Service → Repository (Spring Data JPA)
  → Hibernate (PostGIS 공간 쿼리 포함) → PostgreSQL

처리 결과 반환
  PostgreSQL → Repository → Service → Controller
    └─ 응답 DTO → JSON 변환 → JSON 응답
```

| 요청 | 처리 |
| --- | --- |
| `POST /auth/login/{provider}` | 카카오/구글 토큰으로 사용자 확인 후 JWT 발급 (인증 불필요) |
| `POST /auth/refresh` | refresh 토큰으로 새 토큰 쌍 발급 (인증 불필요) |
| `GET /spots`, `GET /spots/{id}` | 주변 스팟 조회, 스팟 상세 |
| `POST /spots`, `POST /spots/{id}/confirm-upload` | 스팟 등록 후 사진 업로드 URL 발급, 업로드 확인 |
| `GET /routes/walking` | TMAP 보행자 경로 API 호출 결과를 변환해 반환 |

- **사진 업로드:** 서버는 사진 파일을 직접 받지 않습니다.
  클라이언트가 발급받은 presigned URL로 저장소에 업로드하고, `confirm-upload`로 확인을 요청합니다.
  확인 전 스팟은 조회 결과에 나오지 않습니다.
- **인증 실패:** 토큰이 없거나 만료되면 에러 JSON과 401을 반환합니다.
  클라이언트는 401을 받으면 `/auth/refresh`로 토큰을 갱신한 뒤 다시 요청합니다.

## 환경 설정

서버 설정 파일은 `backend/src/main/resources/application.yml`입니다.
기본 프로필은 `local`이며, 운영은 `prod` 프로필을 씁니다.
비밀값은 환경 변수로 주입합니다. 로컬은 `backend/.env`를 읽습니다.

| 설정 (환경 변수) | 용도 |
| --- | --- |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | DB 접속 정보. `local` 프로필 기본값은 `localhost:5433/yarmirror` |
| `JWT_SECRET` | JWT 서명 키. `local` 프로필에는 개발용 기본값이 있음 |
| `JWT_ACCESS_TTL`, `JWT_REFRESH_TTL` | 토큰 유효 시간(초). 기본 1800, 1209600 |
| `KAKAO_CLIENT_ID`, `KAKAO_CLIENT_SECRET` | 카카오 OAuth |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | 구글 OAuth |
| `CORS_ALLOWED_ORIGINS` | 웹 클라이언트 허용 origin. 기본 `http://localhost:8081` |
| `STORAGE_TYPE` | 사진 저장소. `local`(서버 디스크) 또는 `s3`(Cloudflare R2) |
| `STORAGE_BUCKET`, `STORAGE_ENDPOINT`, `STORAGE_PUBLIC_BASE_URL` | R2 버킷, 엔드포인트, 공개 주소 |
| `STORAGE_ACCESS_KEY_ID`, `STORAGE_SECRET_ACCESS_KEY` | R2 접근 키 |
| `SPOT_DEFAULT_RADIUS`, `SPOT_MAX_RADIUS` | 주변 스팟 조회 반경(m). 기본 2000, 20000 |
| `TMAP_APP_KEY` | TMAP 앱 키. 비어 있으면 기동 시 경고를 남기고 도보 경로 API는 502를 반환 |

클라이언트 설정은 `mobile/.env`에 둡니다.

| 설정 | 용도 |
| --- | --- |
| `EXPO_PUBLIC_API_BASE_URL` | API 서버 주소 |
| `EXPO_PUBLIC_KAKAO_JS_KEY` | 카카오맵 JavaScript 키 |
| `EXPO_PUBLIC_KAKAO_REST_API_KEY` | 카카오 REST API 키 (OAuth client id) |
| `EXPO_PUBLIC_GOOGLE_CLIENT_ID` | 구글 OAuth client id |

`.env` 파일은 커밋하지 않습니다. 각 위치의 `.env.example`을 복사해 만듭니다.
실제 접속 정보와 키는 이 문서에 기재하지 않습니다.

## 빌드 및 실행 준비

1. JDK 17, Node.js 22, Docker를 준비합니다.
2. 저장소 루트에서 로컬 DB를 띄웁니다.

   ```bash
   cp .env.example .env
   docker compose up -d
   ```

3. 서버 설정 파일을 만들고 값을 채운 뒤 서버를 실행합니다.

   ```bash
   cd backend
   cp .env.example .env
   ./gradlew bootRun
   ```

4. 클라이언트 설정 파일을 만들고 값을 채운 뒤 앱을 실행합니다.

   ```bash
   cd mobile
   cp .env.example .env
   npm install
   npm run web        # 웹. 모바일은 npm run android 또는 npm run ios
   ```

테스트는 다음 명령으로 실행합니다. 서버 테스트는 실행 중인 DB가 없어도 됩니다.

```bash
cd backend && ./gradlew test
cd mobile && npm run typecheck && npm test
```

빌드와 테스트 성공은 기능 검증과 구분합니다. 변경한 기능은 실제 화면에서 직접 확인합니다.
이 README 작성 시 빌드, 테스트, 서버 실행은 수행하지 않았습니다.

## CI 및 배포

GitHub Actions workflow는 `.github/workflows/`에 있습니다.

| Workflow | 실행 시점 | 동작 |
| --- | --- | --- |
| `ci.yml` (PR CI) | `main`, `dev` 대상 PR 생성, 갱신 | 백엔드 `./gradlew test`(JDK 17), 모바일 `npm ci` → 타입체크 → 테스트(Node 22) |
| `close-linked-issues.yml` | `dev` 대상 PR 병합 | PR 본문의 `Closes #N` 이슈를 닫음. 프로젝트 보드에서 Done으로 이동 |
| `deploy.yml` | `backend/**`, `deploy/**` 변경이 `main`에 push, 수동 실행 | 테스트 → Docker 이미지 빌드 → GHCR push → Lightsail에 파일 복사 → `deploy.sh` 실행 |

- 웹앱은 Cloudflare Pages가 `main`의 `mobile/`을 `npx expo export -p web`으로 빌드해 배포합니다.
- 운영 서버는 Lightsail의 `/opt/yar-mirror`에서 Docker Compose(`db`, `app`, `caddy`)로 실행합니다.
- 운영 비밀값은 서버의 `/opt/yar-mirror/.env`와 GitHub Environment `production`의 secret에 둡니다.
- 백엔드 배포는 동시에 실행되지 않게 묶여 있습니다(`concurrency: deploy-production`).

## 수정 시 참고

- **브랜치와 PR:** 기본 브랜치는 `dev`입니다. 이슈마다 `issue/<번호>-<slug>` 브랜치를 만들고 `dev`로 PR을 올립니다.
  배포는 `dev → main` PR로 합니다. 상세는 [WORKFLOW](docs/WORKFLOW.md)를 따릅니다.
- **응답 JSON은 계약입니다:** 모바일 클라이언트가 응답 형태를 그대로 사용합니다.
  Controller 응답 DTO를 바꿀 때는 `*ContractTest`와 `mobile/src/api/`를 함께 확인합니다.
- **DB 스키마는 Flyway로만 바꿉니다:** JPA는 `ddl-auto: validate`입니다.
  엔티티를 바꾸면 `db/migration`에 새 버전 파일을 추가해야 기동에 성공합니다.
- **저장소 방식 확인:** `STORAGE_TYPE=local`일 때만 `/local-storage/**`가 열립니다.
  사진 업로드를 바꿀 때는 local과 s3 어댑터를 함께 확인합니다.
- **외부 키가 필요한 기능:** 로그인(카카오/구글), 지도(카카오), 도보 경로(TMAP)는 키가 없으면 동작하지 않습니다.
