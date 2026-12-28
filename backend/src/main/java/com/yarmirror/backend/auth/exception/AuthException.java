package com.yarmirror.backend.auth.exception;

import com.yarmirror.backend.common.error.YarMirrorException;
import java.util.Map;

public class AuthException extends YarMirrorException {

    public AuthException(AuthErrorCode errorCode, Map<String, ?> details) {
        super(errorCode, details, null);
    }

    public AuthException(AuthErrorCode errorCode, Map<String, ?> details, Throwable cause) {
        super(errorCode, details, cause);
    }
}
