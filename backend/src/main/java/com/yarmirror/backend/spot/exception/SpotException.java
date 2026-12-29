package com.yarmirror.backend.spot.exception;

import com.yarmirror.backend.common.error.YarMirrorException;
import java.util.Map;

public class SpotException extends YarMirrorException {

    public SpotException(SpotErrorCode errorCode, Map<String, ?> details) {
        super(errorCode, details, null);
    }
}
