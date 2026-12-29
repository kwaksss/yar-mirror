package com.yarmirror.backend.spot.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import java.time.Instant;

/**
 * 사용자가 스팟에 누른 좋아요 한 건.
 *
 * <p>기본키가 {@code (user_id, spot_id)} 라서 같은 사용자는 같은 스팟에 좋아요를 한 번만 남긴다.
 * 행 추가는 {@code SpotLikeRepository#insertIfAbsent} 로 하므로 이 엔티티는 스키마 검증과 조회에 쓴다.
 */
@Entity
@IdClass(SpotLikeId.class)
@Table(name = "spot_likes", indexes = @Index(name = "idx_spot_likes_spot_id", columnList = "spot_id"))
public class SpotLike {

    @Id
    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Id
    @Column(name = "spot_id", nullable = false)
    private Long spotId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected SpotLike() {
    }

    public Long getUserId() {
        return userId;
    }

    public Long getSpotId() {
        return spotId;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
