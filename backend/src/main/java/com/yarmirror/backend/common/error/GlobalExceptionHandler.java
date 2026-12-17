package com.yarmirror.backend.common.error;

import com.yarmirror.backend.auth.exception.InvalidTokenException;
import com.yarmirror.backend.auth.exception.OAuthAuthenticationException;
import com.yarmirror.backend.route.exception.RouteProviderException;
import com.yarmirror.backend.spot.exception.UploadNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.client.HttpStatusCodeException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(NotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(NotFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErrorResponse("NOT_FOUND", e.getMessage()));
    }

    @ExceptionHandler(InvalidTokenException.class)
    public ResponseEntity<ErrorResponse> handleInvalidToken(InvalidTokenException e) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new ErrorResponse("INVALID_TOKEN", e.getMessage()));
    }

    @ExceptionHandler(OAuthAuthenticationException.class)
    public ResponseEntity<ErrorResponse> handleOAuth(OAuthAuthenticationException e) {
        log.warn("oauth failure", e);
        if (e.getCause() instanceof HttpStatusCodeException hsce) {
            log.warn("oauth failure detail: status={} body={}", hsce.getStatusCode(), hsce.getResponseBodyAsString());
        }
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(new ErrorResponse("OAUTH_FAILED", e.getMessage()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleDataIntegrityViolation(DataIntegrityViolationException e) {
        log.warn("data constraint violation", e);
        return ResponseEntity.status(HttpStatus.CONFLICT).body(new ErrorResponse("DATA_CONSTRAINT", "data constraint violated"));
    }

    @ExceptionHandler(ForbiddenException.class)
    public ResponseEntity<ErrorResponse> handleForbidden(ForbiddenException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(new ErrorResponse("FORBIDDEN", e.getMessage()));
    }

    @ExceptionHandler(UploadNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleUploadNotFound(UploadNotFoundException e) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(new ErrorResponse("UPLOAD_NOT_FOUND", e.getMessage()));
    }

    @ExceptionHandler(RouteProviderException.class)
    public ResponseEntity<ErrorResponse> handleRouteProvider(RouteProviderException e) {
        log.warn("route provider failure", e);
        if (e.getCause() instanceof HttpStatusCodeException hsce) {
            log.warn("route provider failure detail: status={} body={}", hsce.getStatusCode(), hsce.getResponseBodyAsString());
        }
        return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                .body(new ErrorResponse("ROUTE_PROVIDER_FAILED", "walking route is unavailable"));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleIllegalArgument(IllegalArgumentException e) {
        return ResponseEntity.badRequest().body(new ErrorResponse("BAD_REQUEST", e.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException e) {
        String message = e.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(error -> error.getField() + " " + error.getDefaultMessage())
                .orElse("request validation failed");
        return ResponseEntity.badRequest().body(new ErrorResponse("VALIDATION_FAILED", message));
    }
}
