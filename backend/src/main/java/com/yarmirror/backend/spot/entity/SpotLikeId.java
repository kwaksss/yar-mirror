package com.yarmirror.backend.spot.entity;

import java.io.Serializable;
import java.util.Objects;

/**
 * {@link SpotLike} 의 복합 기본키 {@code (user_id, spot_id)}.
 */
public class SpotLikeId implements Serializable {

    private Long userId;
    private Long spotId;

    protected SpotLikeId() {
    }

    public SpotLikeId(Long userId, Long spotId) {
        this.userId = userId;
        this.spotId = spotId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof SpotLikeId other)) {
            return false;
        }
        return Objects.equals(userId, other.userId) && Objects.equals(spotId, other.spotId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(userId, spotId);
    }
}
