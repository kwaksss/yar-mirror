package com.yarmirror.backend.route.dto;

import java.util.List;

/**
 * 도보 경로 응답.
 *
 * <p>좌표는 출발지에서 스팟까지 순서대로 담긴다. 모바일 지도의 {@code LatLng} 모양({@code latitude}, {@code longitude})과 같다.
 *
 * @param distanceMeters  총 거리(m)
 * @param durationSeconds 예상 시간(초)
 * @param coordinates     경로 좌표 목록
 */
public record WalkingRouteResponse(int distanceMeters, int durationSeconds, List<Coordinate> coordinates) {

    public record Coordinate(double latitude, double longitude) {
    }
}
