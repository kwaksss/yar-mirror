package com.yarmirror.backend.route.controller;

import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.yarmirror.backend.auth.filter.AuthenticatedUser;
import com.yarmirror.backend.auth.filter.JwtAuthenticationFilter;
import com.yarmirror.backend.auth.service.JwtService;
import com.yarmirror.backend.common.config.SecurityConfig;
import com.yarmirror.backend.route.dto.WalkingRouteResponse;
import com.yarmirror.backend.route.dto.WalkingRouteResponse.Coordinate;
import com.yarmirror.backend.route.exception.RouteErrorCode;
import com.yarmirror.backend.route.exception.RouteException;
import com.yarmirror.backend.route.service.WalkingRouteService;
import com.yarmirror.backend.spot.exception.SpotErrorCode;
import com.yarmirror.backend.spot.exception.SpotException;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/** 모바일이 받는 GET /routes/walking 응답 JSON 과 오류 상태(401·404·502)를 고정한다. */
@WebMvcTest(RouteController.class)
@Import({SecurityConfig.class, JwtAuthenticationFilter.class})
class RouteControllerContractTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private WalkingRouteService walkingRouteService;

    @MockitoBean
    private JwtService jwtService;

    private static RequestPostProcessor user() {
        return authentication(new UsernamePasswordAuthenticationToken(
                new AuthenticatedUser(7L, "미러러"), null, List.of()));
    }

    @Test
    void walkingRouteReturnsDistanceDurationAndLatLngCoordinates() throws Exception {
        // given
        when(walkingRouteService.findWalkingRoute(37.5661, 126.9779, 55L))
                .thenReturn(new WalkingRouteResponse(553, 516, List.of(
                        new Coordinate(37.5661, 126.9779), new Coordinate(37.5705, 126.9773))));

        // when, then
        mockMvc.perform(get("/routes/walking")
                        .with(user())
                        .param("fromLat", "37.5661")
                        .param("fromLng", "126.9779")
                        .param("spotId", "55"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.distanceMeters").value(553))
                .andExpect(jsonPath("$.durationSeconds").value(516))
                .andExpect(jsonPath("$.coordinates.length()").value(2))
                .andExpect(jsonPath("$.coordinates[0].latitude").value(37.5661))
                .andExpect(jsonPath("$.coordinates[0].longitude").value(126.9779))
                .andExpect(jsonPath("$.coordinates[1].latitude").value(37.5705))
                .andExpect(jsonPath("$.coordinates[1].longitude").value(126.9773));
    }

    @Test
    void unknownSpotIs404() throws Exception {
        // given
        when(walkingRouteService.findWalkingRoute(37.5661, 126.9779, 99L))
                .thenThrow(new SpotException(SpotErrorCode.SPOT_NOT_FOUND, Map.of()));

        // when, then
        mockMvc.perform(get("/routes/walking")
                        .with(user())
                        .param("fromLat", "37.5661")
                        .param("fromLng", "126.9779")
                        .param("spotId", "99"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("spot01"));
    }

    @Test
    void tmapFailureIs502() throws Exception {
        // given
        when(walkingRouteService.findWalkingRoute(37.5661, 126.9779, 55L))
                .thenThrow(new RouteException(RouteErrorCode.ROUTE_PROVIDER_FAILED, Map.of()));

        // when, then
        mockMvc.perform(get("/routes/walking")
                        .with(user())
                        .param("fromLat", "37.5661")
                        .param("fromLng", "126.9779")
                        .param("spotId", "55"))
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.code").value("route01"));
    }

    @Test
    void anonymousCallerIs401() throws Exception {
        // when, then
        mockMvc.perform(get("/routes/walking")
                        .param("fromLat", "37.5661")
                        .param("fromLng", "126.9779")
                        .param("spotId", "55"))
                .andExpect(status().isUnauthorized());
    }
}
