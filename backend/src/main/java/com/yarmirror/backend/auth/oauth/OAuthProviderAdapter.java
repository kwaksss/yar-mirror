package com.yarmirror.backend.auth.oauth;

import com.yarmirror.backend.auth.dto.OAuthLoginCommand;
import com.yarmirror.backend.user.enums.AuthProvider;

public interface OAuthProviderAdapter {

    AuthProvider provider();

    OAuthUserInfo fetchUserInfo(OAuthLoginCommand command);
}
