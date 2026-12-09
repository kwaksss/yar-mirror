package com.yarmirror.backend.route.controller;

import com.yarmirror.backend.route.dto.WalkingRouteResponse;
import com.yarmirror.backend.route.service.WalkingRouteService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** 경로 조회 API. 로그인 사용자만 호출한다(SecurityConfig 기본 규칙). */
@RestController
@RequestMapping("/routes")
public class RouteController {

    private final WalkingRouteService walkingRouteService;

    public RouteController(WalkingRouteService walkingRouteService) {
        this.walkingRouteService = walkingRouteService;
    }

    /** {@code GET /routes/walking?fromLat=&fromLng=&spotId=} — 출발 좌표에서 스팟까지의 도보 경로. */
    @GetMapping("/walking")
    public WalkingRouteResponse walking(
            @RequestParam double fromLat, @RequestParam double fromLng, @RequestParam Long spotId) {
        return walkingRouteService.findWalkingRoute(fromLat, fromLng, spotId);
    }
}
