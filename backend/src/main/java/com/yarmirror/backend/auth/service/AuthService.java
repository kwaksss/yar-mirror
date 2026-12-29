package com.yarmirror.backend.auth.service;

import com.yarmirror.backend.auth.dto.OAuthLoginCommand;
import com.yarmirror.backend.auth.dto.TokenPair;
import com.yarmirror.backend.auth.entity.RefreshToken;
import com.yarmirror.backend.auth.enums.TokenType;
import com.yarmirror.backend.auth.exception.AuthErrorCode;
import com.yarmirror.backend.auth.exception.AuthException;
import com.yarmirror.backend.auth.oauth.OAuthProviderRegistry;
import com.yarmirror.backend.auth.oauth.OAuthUserInfo;
import com.yarmirror.backend.auth.repository.RefreshTokenRepository;
import com.yarmirror.backend.user.entity.User;
import com.yarmirror.backend.user.exception.UserErrorCode;
import com.yarmirror.backend.user.exception.UserException;
import com.yarmirror.backend.user.enums.AuthProvider;
import com.yarmirror.backend.user.repository.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final OAuthProviderRegistry providerRegistry;
    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final JwtService jwtService;
    private final Clock clock;

    public AuthService(
            OAuthProviderRegistry providerRegistry,
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            JwtService jwtService,
            Clock clock) {
        this.providerRegistry = providerRegistry;
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.jwtService = jwtService;
        this.clock = clock;
    }

    @Transactional
    public TokenPair login(AuthProvider provider, OAuthLoginCommand command) {
        OAuthUserInfo userInfo = providerRegistry.get(provider).fetchUserInfo(command);
        User user = userRepository
                .findByProviderAndProviderId(provider, userInfo.providerId())
                .orElseGet(() -> userRepository.save(User.of(userInfo.nickname(), provider, userInfo.providerId())));
        return issueTokens(user);
    }

    @Transactional
    public TokenPair refresh(String rawRefreshToken) {
        Long userId = jwtService.extractUserId(rawRefreshToken, TokenType.REFRESH);
        RefreshToken stored = refreshTokenRepository
                .findByTokenHash(TokenHasher.sha256Hex(rawRefreshToken))
                .orElseThrow(() -> new AuthException(AuthErrorCode.INVALID_TOKEN, Map.of("reason", "refresh token is not recognized")));

        Instant now = clock.instant();
        if (stored.isRevoked()) {
            throw new AuthException(AuthErrorCode.INVALID_TOKEN, Map.of("reason", "refresh token has been revoked"));
        }
        if (stored.isExpiredAt(now)) {
            throw new AuthException(AuthErrorCode.INVALID_TOKEN, Map.of("reason", "refresh token has expired"));
        }
        if (!stored.getUserId().equals(userId)) {
            throw new AuthException(AuthErrorCode.INVALID_TOKEN, Map.of("reason", "refresh token does not belong to its subject"));
        }

        stored.revoke(now);
        refreshTokenRepository.save(stored);

        User user = userRepository
                .findById(userId)
                .orElseThrow(() -> new UserException(UserErrorCode.USER_NOT_FOUND, Map.of("userId", userId)));
        return issueTokens(user);
    }

    @Transactional(readOnly = true)
    public User getUser(Long userId) {
        return userRepository
                .findById(userId)
                .orElseThrow(() -> new UserException(UserErrorCode.USER_NOT_FOUND, Map.of("userId", userId)));
    }

    private TokenPair issueTokens(User user) {
        String accessToken = jwtService.issueAccessToken(user.getId(), user.getNickname());
        String refreshToken = jwtService.issueRefreshToken(user.getId());
        refreshTokenRepository.save(RefreshToken.issue(
                user.getId(), TokenHasher.sha256Hex(refreshToken), jwtService.refreshTokenExpiresAt()));
        return TokenPair.bearer(accessToken, refreshToken, jwtService.accessTokenTtlSeconds());
    }
}
