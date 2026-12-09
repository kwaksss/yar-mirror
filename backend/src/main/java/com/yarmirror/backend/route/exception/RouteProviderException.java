package com.yarmirror.backend.route.exception;

/** 외부 경로 API(TMAP) 호출이 실패했다. 오류 응답, 타임아웃, 해석할 수 없는 응답, 앱 키 누락을 모두 포함한다. 502 로 바뀐다. */
public class RouteProviderException extends RuntimeException {

    public RouteProviderException(String message) {
        super(message);
    }

    public RouteProviderException(String message, Throwable cause) {
        super(message, cause);
    }
}
