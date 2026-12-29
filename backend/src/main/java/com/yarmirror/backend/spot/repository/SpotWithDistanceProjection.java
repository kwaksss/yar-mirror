package com.yarmirror.backend.spot.repository;

public interface SpotWithDistanceProjection {

    Long getId();

    String getName();

    String getAddress();

    String getDescription();

    String getPhotoUrl();

    String getPhotoUploadStatus();

    Double getLatitude();

    Double getLongitude();

    Double getDistanceMeters();

    /** 스팟의 좋아요 수. 좋아요가 없으면 0. */
    Long getLikeCount();
}
