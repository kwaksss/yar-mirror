package com.yarmirror.backend.common.error;

import org.springframework.http.HttpStatus;

/**
 * 도메인 오류 하나가 갖는 HTTP 상태, 응답 {@code code}, 응답 {@code message}.
 * 도메인마다 이 인터페이스를 구현한 enum을 둔다. 예: {@code SpotErrorCode}.
 */
public interface ErrorCode {

    HttpStatus getStatus();

    /** 응답 JSON의 {@code code}. 모바일 계약이므로 바꾸지 않는다. */
    String getCode();

    /** 응답 JSON의 {@code message}. 내부 정보를 담지 않는 고정 문구다. */
    String getMessage();
}
