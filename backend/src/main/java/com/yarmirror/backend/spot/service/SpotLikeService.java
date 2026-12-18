package com.yarmirror.backend.spot.service;

import com.yarmirror.backend.common.error.NotFoundException;
import com.yarmirror.backend.spot.dto.SpotLikeResponse;
import com.yarmirror.backend.spot.repository.SpotLikeRepository;
import com.yarmirror.backend.spot.repository.SpotRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 스팟 좋아요 누르기와 취소.
 *
 * <p>두 동작 모두 멱등이다. 이미 누른 상태에서 다시 눌러도, 누르지 않은 상태에서 취소해도 오류 없이 현재 상태를 돌려준다.
 */
@Service
public class SpotLikeService {

    private final SpotRepository spotRepository;
    private final SpotLikeRepository spotLikeRepository;

    public SpotLikeService(SpotRepository spotRepository, SpotLikeRepository spotLikeRepository) {
        this.spotRepository = spotRepository;
        this.spotLikeRepository = spotLikeRepository;
    }

    /**
     * 좋아요를 누른다.
     *
     * @throws NotFoundException 스팟이 없을 때
     */
    @Transactional
    public SpotLikeResponse like(Long userId, Long spotId) {
        requireSpot(spotId);
        spotLikeRepository.insertIfAbsent(userId, spotId);
        return new SpotLikeResponse(spotId, spotLikeRepository.countBySpotId(spotId), true);
    }

    /**
     * 좋아요를 취소한다.
     *
     * @throws NotFoundException 스팟이 없을 때
     */
    @Transactional
    public SpotLikeResponse unlike(Long userId, Long spotId) {
        requireSpot(spotId);
        spotLikeRepository.deleteByUserIdAndSpotId(userId, spotId);
        return new SpotLikeResponse(spotId, spotLikeRepository.countBySpotId(spotId), false);
    }

    private void requireSpot(Long spotId) {
        if (!spotRepository.existsById(spotId)) {
            throw new NotFoundException("spot not found: " + spotId);
        }
    }
}
