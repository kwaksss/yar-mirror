package com.yarmirror.backend.route.service;

import com.yarmirror.backend.route.client.TmapWalkingRouteClient;
import com.yarmirror.backend.route.dto.WalkingRouteResponse;
import com.yarmirror.backend.spot.entity.Spot;
import com.yarmirror.backend.spot.exception.SpotErrorCode;
import com.yarmirror.backend.spot.exception.SpotException;
import com.yarmirror.backend.spot.repository.SpotRepository;
import java.util.Map;
import org.springframework.stereotype.Service;

/**
 * 사용자 위치에서 스팟까지의 도보 경로를 찾는다.
 *
 * <p>외부 API 를 기다리는 동안 DB 연결을 잡지 않도록 트랜잭션을 걸지 않는다.
 */
@Service
public class WalkingRouteService {

    private final SpotRepository spotRepository;
    private final TmapWalkingRouteClient tmapClient;

    public WalkingRouteService(SpotRepository spotRepository, TmapWalkingRouteClient tmapClient) {
        this.spotRepository = spotRepository;
        this.tmapClient = tmapClient;
    }

    public WalkingRouteResponse findWalkingRoute(double fromLat, double fromLng, Long spotId) {
        if (fromLat < -90 || fromLat > 90 || fromLng < -180 || fromLng > 180) {
            throw new IllegalArgumentException("fromLat/fromLng out of range");
        }
        Spot spot = spotRepository.findById(spotId)
                .orElseThrow(() -> new SpotException(SpotErrorCode.SPOT_NOT_FOUND, Map.of("spotId", spotId)));
        return tmapClient.fetch(fromLat, fromLng, spot.getLatitude(), spot.getLongitude());
    }
}
