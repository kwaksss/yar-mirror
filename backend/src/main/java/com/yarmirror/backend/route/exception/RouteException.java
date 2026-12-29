package com.yarmirror.backend.route.exception;

import com.yarmirror.backend.common.error.YarMirrorException;
import java.util.Map;

public class RouteException extends YarMirrorException {

    public RouteException(RouteErrorCode errorCode, Map<String, ?> details) {
        super(errorCode, details, null);
    }

    public RouteException(RouteErrorCode errorCode, Map<String, ?> details, Throwable cause) {
        super(errorCode, details, cause);
    }
}
