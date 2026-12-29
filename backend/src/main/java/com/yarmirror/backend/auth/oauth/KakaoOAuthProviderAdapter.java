package com.yarmirror.backend.auth.oauth;

import com.fasterxml.jackson.databind.JsonNode;
import com.yarmirror.backend.auth.config.OAuthProperties;
import com.yarmirror.backend.auth.exception.AuthErrorCode;
import com.yarmirror.backend.auth.exception.AuthException;
import com.yarmirror.backend.user.enums.AuthProvider;
import java.util.Map;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class KakaoOAuthProviderAdapter extends AbstractOAuthProviderAdapter {

    public KakaoOAuthProviderAdapter(RestClient restClient, OAuthProperties properties) {
        super(restClient, properties.kakao());
    }

    @Override
    public AuthProvider provider() {
        return AuthProvider.KAKAO;
    }

    @Override
    protected OAuthUserInfo parseUserInfo(JsonNode body) {
        if (!body.hasNonNull("id")) {
            throw new AuthException(AuthErrorCode.OAUTH_FAILED, Map.of("reason", "kakao user info has no id"));
        }
        String providerId = body.get("id").asText();
        return new OAuthUserInfo(AuthProvider.KAKAO, providerId, extractNickname(body));
    }

    private String extractNickname(JsonNode body) {
        JsonNode profileNickname = body.path("kakao_account").path("profile").path("nickname");
        if (profileNickname.isTextual() && !profileNickname.asText().isBlank()) {
            return truncateNickname(profileNickname.asText());
        }
        JsonNode legacyNickname = body.path("properties").path("nickname");
        return legacyNickname.isTextual() ? truncateNickname(legacyNickname.asText()) : null;
    }
}
