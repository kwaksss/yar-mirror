package com.yarmirror.backend.spot.controller;

import com.yarmirror.backend.auth.filter.AuthenticatedUser;
import com.yarmirror.backend.spot.dto.CreateSpotRequest;
import com.yarmirror.backend.spot.dto.CreateSpotResponse;
import com.yarmirror.backend.spot.dto.SpotDetailResponse;
import com.yarmirror.backend.spot.dto.SpotLikeResponse;
import com.yarmirror.backend.spot.dto.SpotSummaryResponse;
import com.yarmirror.backend.spot.service.SpotLikeService;
import com.yarmirror.backend.spot.service.SpotService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/spots")
public class SpotController {

    private final SpotService spotService;
    private final SpotLikeService spotLikeService;

    public SpotController(SpotService spotService, SpotLikeService spotLikeService) {
        this.spotService = spotService;
        this.spotLikeService = spotLikeService;
    }

    @GetMapping
    public List<SpotSummaryResponse> nearby(
            @RequestParam double lat, @RequestParam double lng, @RequestParam(required = false) Double radius) {
        return spotService.findNearby(lat, lng, radius);
    }

    @GetMapping("/{id}")
    public SpotDetailResponse detail(
            @AuthenticationPrincipal AuthenticatedUser principal,
            @PathVariable Long id,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng) {
        return spotService.getDetail(principal.id(), id, lat, lng);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CreateSpotResponse create(
            @AuthenticationPrincipal AuthenticatedUser principal, @Valid @RequestBody CreateSpotRequest request) {
        return spotService.createSpot(principal.id(), request);
    }

    @PostMapping("/{id}/confirm-upload")
    public SpotDetailResponse confirmUpload(
            @AuthenticationPrincipal AuthenticatedUser principal, @PathVariable Long id) {
        return spotService.confirmUpload(principal.id(), id);
    }

    /** 좋아요를 누른다. 이미 눌렀어도 200 이다. */
    @PostMapping("/{id}/likes")
    public SpotLikeResponse like(@AuthenticationPrincipal AuthenticatedUser principal, @PathVariable Long id) {
        return spotLikeService.like(principal.id(), id);
    }

    /** 좋아요를 취소한다. 누르지 않았어도 200 이다. */
    @DeleteMapping("/{id}/likes")
    public SpotLikeResponse unlike(@AuthenticationPrincipal AuthenticatedUser principal, @PathVariable Long id) {
        return spotLikeService.unlike(principal.id(), id);
    }
}
