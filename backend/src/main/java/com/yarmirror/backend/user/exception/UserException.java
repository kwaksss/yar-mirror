package com.yarmirror.backend.user.exception;

import com.yarmirror.backend.common.error.YarMirrorException;
import java.util.Map;

public class UserException extends YarMirrorException {

    public UserException(UserErrorCode errorCode, Map<String, ?> details) {
        super(errorCode, details, null);
    }
}
