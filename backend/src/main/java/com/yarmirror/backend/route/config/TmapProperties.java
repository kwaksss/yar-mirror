package com.yarmirror.backend.route.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * TMAP 보행자 경로 API 접속 설정.
 *
 * <ul>
 *   <li>{@code appKey} — TMAP 앱 키. env {@code TMAP_APP_KEY}. 비어 있으면 기동은 하고 경로 API 만 502 를 돌려준다.</li>
 *   <li>{@code baseUrl} — 기본값 {@code https://apis.openapi.sk.com}</li>
 * </ul>
 */
@ConfigurationProperties(prefix = "app.tmap")
public record TmapProperties(String appKey, String baseUrl) {

    @Override
    public String toString() {
        // 앱 키가 로그·예외 메시지에 찍히지 않도록 가린다.
        return "TmapProperties[appKey=***, baseUrl=%s]".formatted(baseUrl);
    }
}
