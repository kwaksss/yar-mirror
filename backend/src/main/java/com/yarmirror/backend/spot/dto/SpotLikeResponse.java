package com.yarmirror.backend.spot.dto;

/**
 * {@code POST/DELETE /spots/{id}/likes} 응답. 모바일과의 계약이다.
 *
 * @param spotId 스팟 id
 * @param likeCount 처리 뒤 좋아요 수
 * @param likedByMe 처리 뒤 내가 눌렀는지
 */
public record SpotLikeResponse(Long spotId, long likeCount, boolean likedByMe) {
}
