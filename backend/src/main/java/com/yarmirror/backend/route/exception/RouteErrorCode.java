package com.yarmirror.backend.route.exception;

import com.yarmirror.backend.common.error.ErrorCode;
import org.springframework.http.HttpStatus;

public enum RouteErrorCode implements ErrorCode {
    ROUTE_PROVIDER_FAILED(HttpStatus.BAD_GATEWAY, "route01", "도보 경로를 가져올 수 없습니다.");

    private final HttpStatus status;
    private final String code;
    private final String message;

    RouteErrorCode(HttpStatus status, String code, String message) {
        this.status = status;
        this.code = code;
        this.message = message;
    }

    @Override
    public HttpStatus getStatus() {
        return status;
    }

    @Override
    public String getCode() {
        return code;
    }

    @Override
    public String getMessage() {
        return message;
    }
}
