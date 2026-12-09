package com.yarmirror.backend.user.repository;

import com.yarmirror.backend.user.entity.User;
import com.yarmirror.backend.user.enums.AuthProvider;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByProviderAndProviderId(AuthProvider provider, String providerId);
}
