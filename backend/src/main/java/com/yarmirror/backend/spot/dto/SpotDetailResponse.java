package com.yarmirror.backend.spot.dto;

import com.yarmirror.backend.spot.entity.Spot;
import com.yarmirror.backend.spot.enums.PhotoUploadStatus;
import java.time.Instant;

public record SpotDetailResponse(
        Long id,
        String name,
        String address,
        String description,
        String photoUrl,
        PhotoUploadStatus photoUploadStatus,
        double latitude,
        double longitude,
        Double distanceMeters,
        Long uploaderId,
        Instant createdAt,
        long likeCount,
        boolean likedByMe) {

    /**
     * @param likeCount 스팟의 좋아요 수
     * @param likedByMe 요청한 사용자가 좋아요를 눌렀는지
     */
    public static SpotDetailResponse of(Spot spot, Double distanceMeters, long likeCount, boolean likedByMe) {
        return new SpotDetailResponse(
                spot.getId(),
                spot.getName(),
                spot.getAddress(),
                spot.getDescription(),
                spot.getPhotoUrl(),
                spot.getPhotoUploadStatus(),
                spot.getLatitude(),
                spot.getLongitude(),
                distanceMeters,
                spot.getUploaderId(),
                spot.getCreatedAt(),
                likeCount,
                likedByMe);
    }
}
