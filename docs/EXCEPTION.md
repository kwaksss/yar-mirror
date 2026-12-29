# 예외 처리 구조

백엔드의 예외 처리 구조를 설명합니다.

- `GlobalExceptionHandler`가 만든 오류 응답과 인증 실패(401) 응답은 `{code, message}` 형식입니다.
- local 저장소의 일부 오류는 본문 없이 나갑니다. [본문 없는 오류 응답](#본문-없는-오류-응답-local-저장소)을 참고합니다.
- 도메인 예외는 핸들러 하나가 처리합니다.
- 오류를 추가해도 핸들러는 고치지 않습니다.

## 오류 응답 형식

```json
{
  "code": "spot01",
  "message": "스팟을 찾을 수 없습니다."
}
```

| 필드 | 설명 |
| --- | --- |
| `code` | 오류 종류. 도메인 오류는 `spot01` 같은 번호입니다. 한번 정한 값은 바꾸지 않습니다. |
| `message` | 사람이 읽는 고정 문구. 내부 정보를 넣지 않습니다. |

HTTP 상태 코드는 응답 상태로 따로 나갑니다.

## 패키지 구조

```text
backend/src/main/java/com/yarmirror/backend
├── common/error/
│   ├── ErrorCode.java                 # 인터페이스: 상태, code, message
│   ├── YarMirrorException.java        # 모든 도메인 예외의 부모 (ErrorCode, details, cause)
│   ├── ErrorResponse.java             # 응답 본문 (code, message)
│   └── GlobalExceptionHandler.java    # 모든 예외를 ErrorResponse로 바꿈
├── auth/exception/
│   ├── AuthErrorCode.java             # INVALID_TOKEN, OAUTH_FAILED
│   └── AuthException.java
├── user/exception/
│   ├── UserErrorCode.java             # USER_NOT_FOUND
│   └── UserException.java
├── spot/exception/
│   ├── SpotErrorCode.java             # SPOT_NOT_FOUND, SPOT_UPLOAD_FORBIDDEN, SPOT_UPLOAD_NOT_FOUND
│   └── SpotException.java
└── route/exception/
    ├── RouteErrorCode.java            # ROUTE_PROVIDER_FAILED
    └── RouteException.java
```

공통 뼈대는 `common/error/`에 둡니다.
도메인별 오류는 `{도메인}/exception/`에 둡니다.

## 구성 요소

| 구성 요소 | 역할 |
| --- | --- |
| `ErrorCode` | 오류 하나의 상태, `code`, `message`를 정의하는 인터페이스입니다. |
| `XxxErrorCode` | `ErrorCode`를 구현한 도메인별 enum입니다. 그 도메인의 오류 목록입니다. |
| `YarMirrorException` | 모든 도메인 예외의 부모입니다. `ErrorCode`, `details`, `cause`를 담습니다. |
| `XxxException` | 도메인별 예외입니다. 자기 도메인의 `XxxErrorCode`만 받습니다. |
| `GlobalExceptionHandler` | 모든 예외를 `ErrorResponse`로 바꿉니다. 로그도 남깁니다. |

`details`와 `message`는 쓰임이 다릅니다.

| 값 | 어디에 남나 | 예 |
| --- | --- | --- |
| `ErrorCode`의 `message` | 응답 | `스팟을 찾을 수 없습니다.` |
| `details` | 로그 | `{spotId=999}` |

## 도메인 오류 목록

| 도메인 | 상수 | 상태 | `code` | `message` |
| --- | --- | --- | --- | --- |
| auth | `INVALID_TOKEN` | 401 | `auth01` | 유효하지 않은 토큰입니다. |
| auth | `OAUTH_FAILED` | 401 | `auth02` | 소셜 로그인에 실패했습니다. |
| user | `USER_NOT_FOUND` | 404 | `user01` | 회원을 찾을 수 없습니다. |
| spot | `SPOT_NOT_FOUND` | 404 | `spot01` | 스팟을 찾을 수 없습니다. |
| spot | `SPOT_UPLOAD_FORBIDDEN` | 403 | `spot02` | 사진을 올린 사용자만 확인할 수 있습니다. |
| spot | `SPOT_UPLOAD_NOT_FOUND` | 409 | `spot03` | 사진이 업로드되지 않았습니다. |
| route | `ROUTE_PROVIDER_FAILED` | 502 | `route01` | 도보 경로를 가져올 수 없습니다. |

`code`는 `{도메인}{두 자리 순번}` 형식입니다.
- 도메인 이름은 소문자로 씁니다. 예: `spot`, `auth`
- 순번은 `01`부터 차례로 붙입니다.
- 오류를 지워도 그 번호는 다시 쓰지 않습니다.
- 응답의 `code`만으로는 뜻을 알 수 없습니다. 이 표에서 찾습니다.

도메인 예외가 아닌 오류는 번호를 쓰지 않습니다.
`BAD_REQUEST` 같은 이름을 씁니다. [도메인 예외가 아닌 오류](#도메인-예외가-아닌-오류)를 참고합니다.

## 예외 처리 흐름: Spot 예시

없는 스팟을 조회하는 요청을 따라갑니다.

```text
클라이언트 요청 GET /spots/999
  → JwtAuthenticationFilter (토큰 검증)
  → SpotController.detail(999)
  → SpotService.getDetail(999) → requireSpot(999)
  → SpotRepository.findById(999) → 결과 없음
  → throw new SpotException(SpotErrorCode.SPOT_NOT_FOUND, Map.of("spotId", 999))

예외 전파
  SpotService → SpotController → DispatcherServlet
  → GlobalExceptionHandler.handleYarMirror
      ├─ 로그: WARN [SpotException] 스팟을 찾을 수 없습니다. - details: {spotId=999}
      └─ 응답: 404 {"code":"spot01","message":"스팟을 찾을 수 없습니다."}
```

### 1. 오류를 정의합니다

`spot/exception/SpotErrorCode.java`에 스팟 오류를 모두 둡니다.

```java
public enum SpotErrorCode implements ErrorCode {
    SPOT_NOT_FOUND(HttpStatus.NOT_FOUND, "spot01", "스팟을 찾을 수 없습니다."),
    SPOT_UPLOAD_FORBIDDEN(HttpStatus.FORBIDDEN, "spot02", "사진을 올린 사용자만 확인할 수 있습니다."),
    SPOT_UPLOAD_NOT_FOUND(HttpStatus.CONFLICT, "spot03", "사진이 업로드되지 않았습니다.");
    // 필드, 생성자, getter 생략
}
```

이 파일만 보면 스팟 API의 오류 응답을 모두 알 수 있습니다.

### 2. 서비스에서 예외를 던집니다

`SpotService`는 오류 종류와 디버깅 값만 넘깁니다.
상태와 응답 문구는 신경 쓰지 않습니다.

```java
private Spot requireSpot(Long spotId) {
    return spotRepository.findById(spotId)
            .orElseThrow(() -> new SpotException(SpotErrorCode.SPOT_NOT_FOUND, Map.of("spotId", spotId)));
}
```

### 3. 예외가 정보를 담습니다

`SpotException`은 `YarMirrorException`을 상속합니다.
부모 생성자가 값을 저장합니다.

| 값 | 내용 |
| --- | --- |
| `getErrorCode()` | `SpotErrorCode.SPOT_NOT_FOUND` |
| `getDetails()` | `{spotId=999}` |
| `getMessage()` | `스팟을 찾을 수 없습니다.` (`ErrorCode`의 `message`와 같음) |

### 4. 핸들러가 응답으로 바꿉니다

`GlobalExceptionHandler.handleYarMirror`가 모든 도메인 예외를 받습니다.
`ErrorCode`에서 상태, `code`, `message`를 꺼냅니다.

```java
@ExceptionHandler(YarMirrorException.class)
public ResponseEntity<ErrorResponse> handleYarMirror(YarMirrorException e) {
    ErrorCode errorCode = e.getErrorCode();
    // 5xx는 error, 나머지는 warn으로 기록 (생략)
    return ResponseEntity.status(errorCode.getStatus())
            .body(new ErrorResponse(errorCode.getCode(), errorCode.getMessage()));
}
```

### 5. 클라이언트가 응답을 받습니다

```text
HTTP/1.1 404 Not Found
{"code":"spot01","message":"스팟을 찾을 수 없습니다."}
```

`spotId=999`는 응답에 나가지 않습니다.
서버 로그에서만 확인할 수 있습니다.

### 다른 스팟 오류

`POST /spots/{id}/confirm-upload`의 오류도 같은 흐름을 탑니다.

| 상황 | 던지는 코드 | 응답 |
| --- | --- | --- |
| 스팟이 없음 | `new SpotException(SPOT_NOT_FOUND, Map.of("spotId", ..))` | 404 `spot01` |
| 업로더가 아닌 사용자가 요청 | `new SpotException(SPOT_UPLOAD_FORBIDDEN, Map.of("spotId", .., "userId", ..))` | 403 `spot02` |
| 저장소에 사진이 없음 | `new SpotException(SPOT_UPLOAD_NOT_FOUND, Map.of("spotId", ..))` | 409 `spot03` |

세 경우 모두 `handleYarMirror` 하나를 거칩니다.

## 도메인 예외가 아닌 오류

`GlobalExceptionHandler`는 다른 예외도 `ErrorResponse`로 바꿉니다.

| 예외 | 상태 | `code` | `message` |
| --- | --- | --- | --- |
| `MethodArgumentNotValidException` (`@Valid` 실패) | 400 | `VALIDATION_FAILED` | 첫 번째 필드 오류 |
| `IllegalArgumentException` | 400 | `BAD_REQUEST` | 예외 메시지 그대로 |
| `DataIntegrityViolationException` | 409 | `DATA_CONSTRAINT` | `data constraint violated` |
| 스프링 MVC 예외 (아래 참고) | 원래 상태 | 상태 이름 | 스프링이 만든 설명 |
| 그 밖의 모든 예외 | 500 | `INTERNAL_ERROR` | `서버 오류가 발생했습니다.` |

스프링 MVC 예외는 상태를 그대로 둡니다.
`code`는 상태 이름입니다.

| 요청 | 상태 | `code` |
| --- | --- | --- |
| `GET /spots?lng=127.0` (`lat` 누락) | 400 | `BAD_REQUEST` |
| 잘못된 JSON 본문, 파라미터 타입 오류 | 400 | `BAD_REQUEST` |
| `GET /no-such-path` (없는 URL) | 404 | `NOT_FOUND` |
| `DELETE /spots` (지원하지 않는 메서드) | 405 | `METHOD_NOT_ALLOWED` |
| 지원하지 않는 `Content-Type` | 415 | `UNSUPPORTED_MEDIA_TYPE` |

### 인증 실패 (401)

인증 실패는 `GlobalExceptionHandler`를 거치지 않습니다.
Spring Security 필터 단계에서 처리합니다.

```text
요청 (만료된 access token)
  → JwtAuthenticationFilter: jwtService.parse() 가 AuthException(INVALID_TOKEN)을 던짐
  → 필터가 예외를 잡고 인증 정보를 비움
  → SecurityConfig의 authenticationEntryPoint
  → 401 {"code":"UNAUTHORIZED","message":"authentication is required"}
```

`/auth/refresh`에서 refresh 토큰이 틀린 경우는 다릅니다.
서비스가 던진 `AuthException`이 핸들러로 갑니다.
응답은 401 `auth01`입니다.

### 본문 없는 오류 응답 (local 저장소)

`LocalStorageUploadController`는 아래 경우에 예외를 던지지 않습니다.
상태 코드만 직접 반환하므로 `GlobalExceptionHandler`를 거치지 않습니다.

| 요청 | 상황 | 상태 | 본문 |
| --- | --- | --- | --- |
| `PUT /local-storage/**` | 빈 파일 업로드 | 400 | 없음 |
| `PUT /local-storage/**` | 10MB 초과 업로드 | 413 | 없음 |
| `GET /local-storage/**` | 없는 사진 조회 | 404 | 없음 |

이 컨트롤러는 `app.storage.type=local`일 때만 등록됩니다.

## 로그

| 경우 | 레벨 | 내용 |
| --- | --- | --- |
| 도메인 예외, 4xx | WARN | 예외 클래스, `message`, `details`. 원인 예외가 있으면 그 스택 |
| 도메인 예외, 5xx | ERROR | 예외 클래스, `message`, `details`, 스택 트레이스 |
| 외부 API 실패 (OAuth, TMAP) | WARN | 외부 응답의 상태와 본문 |
| 처리되지 않은 예외 | ERROR | 스택 트레이스 |

외부 API 응답 로그는 원인 예외가 `HttpStatusCodeException`일 때 남습니다.

도메인 예외 로그는 `[예외 클래스] message - details: {...}` 형식입니다.
참고 구조(Moduply)와 같은 형식입니다.

```text
WARN  [SpotException] 사진을 올린 사용자만 확인할 수 있습니다. - details: {spotId=55, userId=999}
ERROR [RouteException] 도보 경로를 가져올 수 없습니다. - details: {reason=tmap request failed}
```

로그에는 `code`(`spot02` 등)가 찍히지 않습니다.
사용자가 알려 준 `code`로 로그를 찾을 때는 [도메인 오류 목록](#도메인-오류-목록)에서 `message`를 찾아 검색합니다.

## 예외 추가 방법

### 기존 도메인에 오류 추가

`XxxErrorCode`에 상수를 한 줄 추가합니다.
`code`는 그 도메인의 다음 번호를 씁니다.

```java
SPOT_ALREADY_LIKED(HttpStatus.CONFLICT, "spot04", "이미 좋아요한 스팟입니다."),
```

서비스에서 던집니다.

```java
throw new SpotException(SpotErrorCode.SPOT_ALREADY_LIKED, Map.of("spotId", spotId, "userId", userId));
```

`GlobalExceptionHandler`는 고치지 않습니다.

### 새 도메인 추가

`{도메인}/exception/`에 파일 두 개를 만듭니다.
`spot/exception/`의 두 파일을 복사해 이름을 바꾸면 됩니다.

```java
public enum ReviewErrorCode implements ErrorCode {
    REVIEW_NOT_FOUND(HttpStatus.NOT_FOUND, "review01", "리뷰를 찾을 수 없습니다.");
    // 필드, 생성자, getter는 SpotErrorCode와 같음
}

public class ReviewException extends YarMirrorException {

    public ReviewException(ReviewErrorCode errorCode, Map<String, ?> details) {
        super(errorCode, details, null);
    }
}
```

원인 예외를 함께 넘겨야 하면 생성자를 하나 더 둡니다.
`AuthException`, `RouteException`을 참고합니다.

```java
public ReviewException(ReviewErrorCode errorCode, Map<String, ?> details, Throwable cause) {
    super(errorCode, details, cause);
}
```

## 테스트

서비스 테스트는 예외 타입과 `errorCode`를 함께 확인합니다.
같은 `SpotException`이라도 오류 종류가 여러 개이기 때문입니다.

```java
assertThatThrownBy(() -> spotService.confirmUpload(999L, 55L))
        .isInstanceOf(SpotException.class)
        .hasFieldOrPropertyWithValue("errorCode", SpotErrorCode.SPOT_UPLOAD_FORBIDDEN);
```

컨트롤러 테스트(`*ContractTest`)는 상태와 `code`를 확인합니다.

```java
when(spotService.confirmUpload(7L, 56L))
        .thenThrow(new SpotException(SpotErrorCode.SPOT_UPLOAD_NOT_FOUND, Map.of()));

mockMvc.perform(post("/spots/56/confirm-upload").with(uploader()))
        .andExpect(status().isConflict())
        .andExpect(jsonPath("$.code").value("spot03"));
```

## 주의 사항

- **한번 정한 `code`는 바꾸지 않습니다.**
  `*ContractTest`가 이 값을 확인합니다.
  클라이언트가 `code`를 읽기 시작하면 계약이 됩니다.
- **`details`에 비밀값을 넣지 않습니다.**
  토큰, 비밀번호, 외부 API 키는 로그에도 남기지 않습니다.
- **`message`는 고정 문구로 씁니다.**
  요청마다 달라지는 값은 `details`에 넣습니다.
- **`IllegalArgumentException` 메시지는 응답에 나갑니다.**
  이 예외를 던질 때는 내부 정보를 메시지에 넣지 않습니다.
- **`ErrorCode` 하나를 여러 곳에서 써도 됩니다.**
  구분이 필요하면 `details`에 `reason`을 넣습니다.
  예: `AuthService`는 `INVALID_TOKEN`(`auth01`) 하나에 `reason`만 바꿔 넘깁니다.
