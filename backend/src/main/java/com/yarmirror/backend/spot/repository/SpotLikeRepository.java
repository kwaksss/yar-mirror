package com.yarmirror.backend.spot.repository;

import com.yarmirror.backend.spot.entity.SpotLike;
import com.yarmirror.backend.spot.entity.SpotLikeId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/**
 * {@code spot_likes} 테이블 접근.
 */
public interface SpotLikeRepository extends JpaRepository<SpotLike, SpotLikeId> {

    /**
     * 좋아요 행을 넣는다. 이미 있으면 아무것도 하지 않는다.
     *
     * <p>동시에 두 번 눌러도 기본키 충돌 오류 없이 행이 하나만 남는다.
     *
     * @return 새로 넣은 행 수 (0 또는 1)
     */
    @Modifying
    @Query(
            value = "INSERT INTO spot_likes (user_id, spot_id) VALUES (:userId, :spotId) ON CONFLICT DO NOTHING",
            nativeQuery = true)
    int insertIfAbsent(@Param("userId") Long userId, @Param("spotId") Long spotId);

    /**
     * 좋아요 행을 지운다. 없으면 아무것도 하지 않는다.
     *
     * @return 지운 행 수 (0 또는 1)
     */
    @Modifying
    @Query("DELETE FROM SpotLike l WHERE l.userId = :userId AND l.spotId = :spotId")
    int deleteByUserIdAndSpotId(@Param("userId") Long userId, @Param("spotId") Long spotId);

    /** 스팟의 좋아요 수. */
    long countBySpotId(Long spotId);

    /** 사용자가 이 스팟에 좋아요를 눌렀는지. */
    boolean existsByUserIdAndSpotId(Long userId, Long spotId);
}
