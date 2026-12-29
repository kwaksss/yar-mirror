package com.yarmirror.backend.common.error;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * 모든 오류를 {@link ErrorResponse}(code, message)로 응답한다.
 * <ul>
 *     <li>도메인 예외: {@link YarMirrorException} 핸들러 하나가 {@link ErrorCode}의 상태·코드·문구로 응답한다.</li>
 *     <li>스프링 MVC 예외(파라미터 누락, 타입 오류, 잘못된 JSON, 404, 405, 415 등): 원래 상태를 유지하고
 *     상태 이름을 {@code code}로 쓴다. 예: {@code METHOD_NOT_ALLOWED}.</li>
 *     <li>처리되지 않은 예외: 500과 {@code INTERNAL_ERROR}. 내부 메시지는 응답에 넣지 않는다.</li>
 * </ul>
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(YarMirrorException.class)
    public ResponseEntity<ErrorResponse> handleYarMirror(YarMirrorException e) {
        ErrorCode errorCode = e.getErrorCode();
        String type = e.getClass().getSimpleName();
        if (errorCode.getStatus().is5xxServerError()) {
            log.error("[{}] {} - details: {}", type, e.getMessage(), e.getDetails(), e);
        } else {
            // 원인 예외(OAuth 타임아웃 등)가 있으면 그 스택만 남긴다. 없으면 null이라 무시된다.
            log.warn("[{}] {} - details: {}", type, e.getMessage(), e.getDetails(), e.getCause());
        }
        // OAuth·TMAP 실패 원인을 찾을 수 있게 외부 응답의 상태와 본문을 남긴다.
        if (e.getCause() instanceof HttpStatusCodeException hsce) {
            log.warn("external api failure detail: status={} body={}",
                    hsce.getStatusCode(), hsce.getResponseBodyAsString());
        }
        return ResponseEntity.status(errorCode.getStatus())
                .body(new ErrorResponse(errorCode.getCode(), errorCode.getMessage()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDataIntegrityViolation(DataIntegrityViolationException e) {
        log.warn("data constraint violation", e);
        return ResponseEntity.status(HttpStatus.CONFLICT).body(new ErrorResponse("DATA_CONSTRAINT", "data constraint violated"));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleIllegalArgument(IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(new ErrorResponse("BAD_REQUEST", e.getMessage()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleUnexpected(Exception e) {
        log.error("unhandled exception", e);
        return ResponseEntity.internalServerError()
                .body(new ErrorResponse("INTERNAL_ERROR", "서버 오류가 발생했습니다."));
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        String message = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(error -> error.getField() + " " + error.getDefaultMessage())
                .orElse("request validation failed");
        return ResponseEntity.badRequest().body(new ErrorResponse("VALIDATION_FAILED", message));
    }

    /** 5xx만 로그로 남긴다. 본문은 상위 처리기가 채운 뒤 {@link #createResponseEntity}에서 바꾼다. */
    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception ex, Object body, HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
        if (statusCode.is5xxServerError()) {
            log.error("request failed", ex);
        }
        return super.handleExceptionInternal(ex, body, headers, statusCode, request);
    }

    /** 스프링 MVC 예외의 기본 ProblemDetail 본문을 {@link ErrorResponse}로 바꾼다. 상태와 헤더(405의 Allow 등)는 그대로 둔다. */
    @Override
    protected ResponseEntity<Object> createResponseEntity(
            Object body, HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
        HttpStatus status = HttpStatus.resolve(statusCode.value());
        String code = status != null ? status.name() : "ERROR";
        String message = body instanceof ProblemDetail problem && problem.getDetail() != null
                ? problem.getDetail()
                : String.valueOf(statusCode.value());
        return ResponseEntity.status(statusCode).headers(headers).body(new ErrorResponse(code, message));
    }
}
