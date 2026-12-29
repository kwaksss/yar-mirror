package com.yarmirror.backend.common.error;

import java.util.Map;

/**
 * 모든 도메인 예외의 부모. {@link GlobalExceptionHandler}가 이 타입 하나로 처리하므로
 * 도메인 예외를 추가해도 핸들러를 고치지 않는다.
 * {@code details}는 로그에만 남고 응답에는 나가지 않는다.
 */
public abstract class YarMirrorException extends RuntimeException {

    private final ErrorCode errorCode;
    private final Map<String, ?> details;

    protected YarMirrorException(ErrorCode errorCode, Map<String, ?> details, Throwable cause) {
        super(errorCode.getMessage(), cause);
        this.errorCode = errorCode;
        this.details = details;
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }

    public Map<String, ?> getDetails() {
        return details;
    }
}
