package com.yarmirror.backend.route.client;

import com.fasterxml.jackson.databind.JsonNode;
import com.yarmirror.backend.route.config.TmapProperties;
import com.yarmirror.backend.route.dto.WalkingRouteResponse.Coordinate;
import com.yarmirror.backend.route.dto.WalkingRouteResponse;
import com.yarmirror.backend.route.exception.RouteErrorCode;
import com.yarmirror.backend.route.exception.RouteException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/**
 * TMAP 보행자 경로 API({@code POST /tmap/routes/pedestrian?version=1})를 호출한다.
 *
 * <p>TMAP 응답은 GeoJSON FeatureCollection 이다.
 * <ul>
 *   <li>첫 feature 의 properties 에 {@code totalDistance}(m), {@code totalTime}(초)가 있다.</li>
 *   <li>LineString feature 들을 이으면 경로가 된다. 좌표 순서는 (경도, 위도)다.</li>
 * </ul>
 * 실패는 모두 {@link RouteException} 으로 바꾼다.
 */
@Component
public class TmapWalkingRouteClient {

    private static final Logger log = LoggerFactory.getLogger(TmapWalkingRouteClient.class);

    private static final String PEDESTRIAN_PATH = "/tmap/routes/pedestrian?version=1";
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(3);
    private static final Duration READ_TIMEOUT = Duration.ofSeconds(5);

    private final RestClient restClient;
    private final String appKey;

    @Autowired
    public TmapWalkingRouteClient(TmapProperties properties) {
        this(RestClient.builder().requestFactory(timeoutRequestFactory()), properties);
    }

    /** 테스트가 MockRestServiceServer 를 붙인 builder 를 넘길 때 쓴다. */
    TmapWalkingRouteClient(RestClient.Builder builder, TmapProperties properties) {
        this.restClient = builder.baseUrl(properties.baseUrl()).build();
        this.appKey = properties.appKey();
        if (!StringUtils.hasText(appKey)) {
            log.warn("TMAP_APP_KEY 가 비어 있다. 도보 경로 API 는 502 를 돌려준다.");
        }
    }

    /** 출발 좌표에서 도착 좌표까지의 도보 경로를 조회한다. */
    public WalkingRouteResponse fetch(double fromLat, double fromLng, double toLat, double toLng) {
        if (!StringUtils.hasText(appKey)) {
            throw new RouteException(RouteErrorCode.ROUTE_PROVIDER_FAILED, Map.of("reason", "tmap app key is not configured"));
        }
        JsonNode body;
        try {
            body = restClient.post()
                    .uri(PEDESTRIAN_PATH)
                    .header("appKey", appKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(Map.of(
                            "startX", fromLng,
                            "startY", fromLat,
                            "endX", toLng,
                            "endY", toLat,
                            // startName·endName 은 필수다. 화면에 쓰지 않으므로 ASCII 로 둔다.
                            "startName", "start",
                            "endName", "end",
                            "reqCoordType", "WGS84GEO",
                            "resCoordType", "WGS84GEO"))
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientException e) {
            throw new RouteException(RouteErrorCode.ROUTE_PROVIDER_FAILED, Map.of("reason", "tmap request failed"), e);
        }
        return parse(body);
    }

    static WalkingRouteResponse parse(JsonNode body) {
        JsonNode features = body == null ? null : body.path("features");
        if (features == null || !features.isArray() || features.isEmpty()) {
            throw new RouteException(RouteErrorCode.ROUTE_PROVIDER_FAILED, Map.of("reason", "tmap response has no features"));
        }
        JsonNode summary = features.get(0).path("properties");
        if (!summary.path("totalDistance").isNumber() || !summary.path("totalTime").isNumber()) {
            throw new RouteException(RouteErrorCode.ROUTE_PROVIDER_FAILED, Map.of("reason", "tmap response has no totalDistance/totalTime"));
        }

        List<Coordinate> coordinates = new ArrayList<>();
        for (JsonNode feature : features) {
            JsonNode geometry = feature.path("geometry");
            if (!"LineString".equals(geometry.path("type").asText())) {
                continue;
            }
            for (JsonNode point : geometry.path("coordinates")) {
                // TMAP 은 [경도, 위도] 순서다.
                Coordinate coordinate = new Coordinate(point.path(1).asDouble(), point.path(0).asDouble());
                // 앞 LineString 의 끝점이 다음 LineString 의 시작점으로 다시 온다. 겹치는 점은 한 번만 넣는다.
                if (coordinates.isEmpty() || !coordinates.get(coordinates.size() - 1).equals(coordinate)) {
                    coordinates.add(coordinate);
                }
            }
        }
        if (coordinates.isEmpty()) {
            throw new RouteException(RouteErrorCode.ROUTE_PROVIDER_FAILED, Map.of("reason", "tmap response has no route line"));
        }
        return new WalkingRouteResponse(
                summary.path("totalDistance").asInt(), summary.path("totalTime").asInt(), coordinates);
    }

    private static SimpleClientHttpRequestFactory timeoutRequestFactory() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(CONNECT_TIMEOUT);
        factory.setReadTimeout(READ_TIMEOUT);
        return factory;
    }
}
