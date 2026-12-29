package com.yarmirror.backend.spot.exception;

import com.yarmirror.backend.common.error.ErrorCode;
import org.springframework.http.HttpStatus;

public enum SpotErrorCode implements ErrorCode {
    SPOT_NOT_FOUND(HttpStatus.NOT_FOUND, "spot01", "스팟을 찾을 수 없습니다."),
    SPOT_UPLOAD_FORBIDDEN(HttpStatus.FORBIDDEN, "spot02", "사진을 올린 사용자만 확인할 수 있습니다."),
    SPOT_UPLOAD_NOT_FOUND(HttpStatus.CONFLICT, "spot03", "사진이 업로드되지 않았습니다.");

    private final HttpStatus status;
    private final String code;
    private final String message;

    SpotErrorCode(HttpStatus status, String code, String message) {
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
