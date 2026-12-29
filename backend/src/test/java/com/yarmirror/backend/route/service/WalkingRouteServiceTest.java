package com.yarmirror.backend.route.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.yarmirror.backend.route.client.TmapWalkingRouteClient;
import com.yarmirror.backend.route.dto.WalkingRouteResponse;
import com.yarmirror.backend.route.dto.WalkingRouteResponse.Coordinate;
import com.yarmirror.backend.spot.entity.Spot;
import com.yarmirror.backend.spot.exception.SpotErrorCode;
import com.yarmirror.backend.spot.exception.SpotException;
import com.yarmirror.backend.spot.repository.SpotRepository;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class WalkingRouteServiceTest {

    @Mock
    private SpotRepository spotRepository;

    @Mock
    private TmapWalkingRouteClient tmapClient;

    private WalkingRouteService service;

    @BeforeEach
    void setUp() {
        service = new WalkingRouteService(spotRepository, tmapClient);
    }

    @Test
    void routesFromGivenPointToTheSpotLocation() {
        // given
        Spot spot = Spot.pending(7L, 37.5705, 126.9773, "서울시 중구", "시청 거울", "전신 거울", "http://storage/a.jpg");
        WalkingRouteResponse route = new WalkingRouteResponse(553, 516, List.of(new Coordinate(37.5661, 126.9779)));
        when(spotRepository.findById(55L)).thenReturn(Optional.of(spot));
        when(tmapClient.fetch(37.5661, 126.9779, 37.5705, 126.9773)).thenReturn(route);

        // when
        WalkingRouteResponse result = service.findWalkingRoute(37.5661, 126.9779, 55L);

        // then
        assertThat(result).isSameAs(route);
    }

    @Test
    void missingSpotIsNotFoundAndTmapIsNotCalled() {
        // given
        when(spotRepository.findById(99L)).thenReturn(Optional.empty());

        // when, then
        assertThatThrownBy(() -> service.findWalkingRoute(37.5661, 126.9779, 99L))
                .isInstanceOf(SpotException.class).hasFieldOrPropertyWithValue("errorCode", SpotErrorCode.SPOT_NOT_FOUND);
        verify(tmapClient, never()).fetch(anyDouble(), anyDouble(), anyDouble(), anyDouble());
    }

    @Test
    void outOfRangeStartIsRejectedBeforeLookup() {
        // when, then
        assertThatThrownBy(() -> service.findWalkingRoute(126.9779, 37.5661, 55L))
                .isInstanceOf(IllegalArgumentException.class);
        verify(tmapClient, never()).fetch(anyDouble(), anyDouble(), anyDouble(), anyDouble());
    }
}
