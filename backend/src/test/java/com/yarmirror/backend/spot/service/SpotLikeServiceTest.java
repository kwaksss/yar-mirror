package com.yarmirror.backend.spot.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.yarmirror.backend.common.error.NotFoundException;
import com.yarmirror.backend.spot.dto.SpotLikeResponse;
import com.yarmirror.backend.spot.repository.SpotLikeRepository;
import com.yarmirror.backend.spot.repository.SpotRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class SpotLikeServiceTest {

    private static final long USER_ID = 7L;
    private static final long SPOT_ID = 55L;

    @Mock
    private SpotRepository spotRepository;

    @Mock
    private SpotLikeRepository spotLikeRepository;

    private SpotLikeService spotLikeService;

    @BeforeEach
    void setUp() {
        spotLikeService = new SpotLikeService(spotRepository, spotLikeRepository);
    }

    @Test
    void likeInsertsIfAbsentAndReturnsTheCurrentCount() {
        // given
        when(spotRepository.existsById(SPOT_ID)).thenReturn(true);
        when(spotLikeRepository.countBySpotId(SPOT_ID)).thenReturn(1L);

        // when
        SpotLikeResponse response = spotLikeService.like(USER_ID, SPOT_ID);

        // then
        verify(spotLikeRepository).insertIfAbsent(USER_ID, SPOT_ID);
        assertThat(response).isEqualTo(new SpotLikeResponse(SPOT_ID, 1L, true));
    }

    @Test
    void likingTwiceStillSucceedsWithoutAddingASecondRow() {
        // given: 이미 눌러서 insert 가 0 행을 넣는다
        when(spotRepository.existsById(SPOT_ID)).thenReturn(true);
        when(spotLikeRepository.insertIfAbsent(USER_ID, SPOT_ID)).thenReturn(0);
        when(spotLikeRepository.countBySpotId(SPOT_ID)).thenReturn(1L);

        // when
        SpotLikeResponse response = spotLikeService.like(USER_ID, SPOT_ID);

        // then
        assertThat(response.likeCount()).isEqualTo(1L);
        assertThat(response.likedByMe()).isTrue();
    }

    @Test
    void unlikeDeletesAndSucceedsEvenWhenNothingWasLiked() {
        // given: 누르지 않아서 delete 가 0 행을 지운다
        when(spotRepository.existsById(SPOT_ID)).thenReturn(true);
        when(spotLikeRepository.deleteByUserIdAndSpotId(USER_ID, SPOT_ID)).thenReturn(0);
        when(spotLikeRepository.countBySpotId(SPOT_ID)).thenReturn(0L);

        // when
        SpotLikeResponse response = spotLikeService.unlike(USER_ID, SPOT_ID);

        // then
        assertThat(response).isEqualTo(new SpotLikeResponse(SPOT_ID, 0L, false));
    }

    @Test
    void likeAndUnlikeFailForUnknownSpot() {
        // given
        when(spotRepository.existsById(404L)).thenReturn(false);

        // when, then
        assertThatThrownBy(() -> spotLikeService.like(USER_ID, 404L)).isInstanceOf(NotFoundException.class);
        assertThatThrownBy(() -> spotLikeService.unlike(USER_ID, 404L)).isInstanceOf(NotFoundException.class);
        verify(spotLikeRepository, never()).insertIfAbsent(any(), any());
        verify(spotLikeRepository, never()).deleteByUserIdAndSpotId(any(), any());
    }
}
