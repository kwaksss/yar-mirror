package com.yarmirror.backend.route.client;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.ExpectedCount.never;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.anything;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withServerError;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.yarmirror.backend.route.config.TmapProperties;
import com.yarmirror.backend.route.dto.WalkingRouteResponse;
import com.yarmirror.backend.route.dto.WalkingRouteResponse.Coordinate;
import com.yarmirror.backend.route.exception.RouteErrorCode;
import com.yarmirror.backend.route.exception.RouteException;
import java.net.SocketTimeoutException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

/** TMAP 호출을 MockRestServiceServer 로 대신해, 요청 모양과 응답 해석, 실패 변환을 확인한다. 외부 호출은 없다. */
class TmapWalkingRouteClientTest {

    private static final String URL = "https://tmap.test/tmap/routes/pedestrian?version=1";

    private RestClient.Builder builder;
    private MockRestServiceServer server;

    @BeforeEach
    void setUp() {
        builder = RestClient.builder();
        server = MockRestServiceServer.bindTo(builder).build();
    }

    private TmapWalkingRouteClient client(String appKey) {
        return new TmapWalkingRouteClient(builder, new TmapProperties(appKey, "https://tmap.test"));
    }

    @Test
    void fetchSendsLngLatAndAppKeyAndReturnsLatLngRoute() {
        // given: 실제 TMAP 응답(553m·516초)에서 앞부분만 옮긴 픽스처
        server.expect(requestTo(URL))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("appKey", "test-key"))
                .andExpect(jsonPath("$.startX").value(126.9779))
                .andExpect(jsonPath("$.startY").value(37.5661))
                .andExpect(jsonPath("$.endX").value(126.9773))
                .andExpect(jsonPath("$.endY").value(37.5705))
                .andExpect(jsonPath("$.startName").value("start"))
                .andExpect(jsonPath("$.endName").value("end"))
                .andExpect(jsonPath("$.reqCoordType").value("WGS84GEO"))
                .andExpect(jsonPath("$.resCoordType").value("WGS84GEO"))
                .andRespond(withSuccess(new ClassPathResource("tmap/pedestrian-route.json"), MediaType.APPLICATION_JSON));

        // when
        WalkingRouteResponse route = client("test-key").fetch(37.5661, 126.9779, 37.5705, 126.9773);

        // then: 두 LineString 이 겹치는 점 하나를 빼고 이어진다(3 + 4 - 1). 좌표는 (위도, 경도)로 뒤집힌다.
        assertThat(route.distanceMeters()).isEqualTo(553);
        assertThat(route.durationSeconds()).isEqualTo(516);
        assertThat(route.coordinates()).hasSize(6);
        assertThat(route.coordinates().get(0)).isEqualTo(new Coordinate(37.566157493237746, 126.97790164204018));
        assertThat(route.coordinates().get(2)).isEqualTo(new Coordinate(37.56615470626619, 126.97737113491135));
        assertThat(route.coordinates().get(5)).isEqualTo(new Coordinate(37.566868511952975, 126.97736000460418));
        server.verify();
    }

    @Test
    void errorStatusFromTmapBecomesRouteException() {
        // given
        server.expect(requestTo(URL)).andRespond(withServerError());

        // when, then
        assertThatThrownBy(() -> client("test-key").fetch(37.5661, 126.9779, 37.5705, 126.9773))
                .isInstanceOf(RouteException.class).hasFieldOrPropertyWithValue("errorCode", RouteErrorCode.ROUTE_PROVIDER_FAILED);
    }

    @Test
    void clientErrorFromTmapBecomesRouteException() {
        // given: 키가 틀리거나 좌표가 범위 밖이면 TMAP 은 4xx 를 준다
        server.expect(requestTo(URL))
                .andRespond(withStatus(HttpStatus.BAD_REQUEST)
                        .contentType(MediaType.APPLICATION_JSON)
                        .body("{\"error\":{\"id\":\"400\",\"code\":\"3102\"}}"));

        // when, then
        assertThatThrownBy(() -> client("test-key").fetch(37.5661, 126.9779, 37.5705, 126.9773))
                .isInstanceOf(RouteException.class).hasFieldOrPropertyWithValue("errorCode", RouteErrorCode.ROUTE_PROVIDER_FAILED);
    }

    @Test
    void timeoutBecomesRouteException() {
        // given
        server.expect(requestTo(URL)).andRespond(withException(new SocketTimeoutException("Read timed out")));

        // when, then
        assertThatThrownBy(() -> client("test-key").fetch(37.5661, 126.9779, 37.5705, 126.9773))
                .isInstanceOf(RouteException.class).hasFieldOrPropertyWithValue("errorCode", RouteErrorCode.ROUTE_PROVIDER_FAILED);
    }

    @Test
    void responseWithoutRouteBecomesRouteException() {
        // given
        server.expect(requestTo(URL))
                .andRespond(withSuccess("{\"type\":\"FeatureCollection\",\"features\":[]}", MediaType.APPLICATION_JSON));

        // when, then
        assertThatThrownBy(() -> client("test-key").fetch(37.5661, 126.9779, 37.5705, 126.9773))
                .isInstanceOf(RouteException.class).hasFieldOrPropertyWithValue("errorCode", RouteErrorCode.ROUTE_PROVIDER_FAILED);
    }

    @Test
    void missingAppKeyFailsWithoutCallingTmap() {
        // given
        server.expect(never(), anything());

        // when, then
        assertThatThrownBy(() -> client("").fetch(37.5661, 126.9779, 37.5705, 126.9773))
                .isInstanceOf(RouteException.class).hasFieldOrPropertyWithValue("errorCode", RouteErrorCode.ROUTE_PROVIDER_FAILED)
                .extracting("details.reason").asString().contains("app key");
        server.verify();
    }
}
