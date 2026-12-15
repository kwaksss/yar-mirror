import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { fetchSpotDetail, likeSpot, unlikeSpot } from '../api/spots';
import { KakaoMapView } from '../components/KakaoMapView';
import { PinDot } from '../components/ui/Icons';
import { useCurrentLocation } from '../hooks/useCurrentLocation';
import { useInsets } from '../hooks/useInsets';
import { useReverseGeocode } from '../hooks/useReverseGeocode';
import { displayableAddress } from '../utils/address';
import { FloatingBackButton } from '../navigation/HeaderBackButton';
import type { RootScreenProps } from '../navigation/types';
import { CONTENT_MAX_WIDTH, colors, radius, space, type } from '../theme';
import type { SpotDetail } from '../types/spot';
import { formatDistance, haversineMeters } from '../utils/distance';

/** 상세 화면의 작은 위치 지도는 골목 단위까지 보이도록 기본 지도보다 가깝게 본다. */
const DETAIL_MAP_LEVEL = 3;

function formatRegisteredDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 등록`;
}

export function SpotDetailScreen({ navigation, route }: RootScreenProps<'SpotDetail'>) {
  const { spotId } = route.params;
  const { center } = useCurrentLocation();
  const insets = useInsets();
  const [spot, setSpot] = useState<SpotDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const result = await fetchSpotDetail(spotId, {
          latitude: center.latitude,
          longitude: center.longitude,
        });
        if (!cancelled) setSpot(result);
      } catch {
        if (!cancelled) setError('스팟 정보를 불러오지 못했어요. 잠시 후 다시 열어 주세요.');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [spotId, center.latitude, center.longitude]);

  // 주소 없이 저장된 스팟(등록 때 조회 실패, 예전 버전이 저장한 좌표 표기 포함)은 아래 위치 지도의
  // 카카오 SDK 로 스팟 좌표의 도로명 주소를 다시 조회해 보여 준다(저장된 값은 바꾸지 않는다).
  // 좌표 자체는 화면에 보여 주지 않는다.
  const geocode = useReverseGeocode();
  const { requestAddress } = geocode;
  const storedAddress = displayableAddress(spot?.address);
  const needsLookup = spot !== null && storedAddress === null;
  const lookupLat = spot?.latitude;
  const lookupLng = spot?.longitude;

  useEffect(() => {
    if (!needsLookup || lookupLat === undefined || lookupLng === undefined) return;
    requestAddress({ latitude: lookupLat, longitude: lookupLng });
  }, [needsLookup, lookupLat, lookupLng, requestAddress]);

  const spotPosition = useMemo(
    () =>
      lookupLat === undefined || lookupLng === undefined
        ? null
        : { latitude: lookupLat, longitude: lookupLng },
    [lookupLat, lookupLng],
  );

  // 좋아요: 화면을 먼저 바꾸고(낙관적 갱신) 응답 값으로 맞춘다. 실패하면 누르기 전 값으로 되돌린다.
  const [liking, setLiking] = useState(false);
  const [likeError, setLikeError] = useState<string | null>(null);

  const toggleLike = async () => {
    if (!spot || liking) return;
    const before = { likeCount: spot.likeCount, likedByMe: spot.likedByMe };
    const nextLiked = !before.likedByMe;
    setLiking(true);
    setLikeError(null);
    setSpot({ ...spot, likedByMe: nextLiked, likeCount: before.likeCount + (nextLiked ? 1 : -1) });
    try {
      const result = nextLiked ? await likeSpot(spot.id) : await unlikeSpot(spot.id);
      setSpot((s) => (s ? { ...s, likeCount: result.likeCount, likedByMe: result.likedByMe } : s));
    } catch {
      setSpot((s) => (s ? { ...s, ...before } : s));
      setLikeError('좋아요를 반영하지 못했어요. 잠시 후 다시 눌러 주세요.');
    } finally {
      setLiking(false);
    }
  };

  const backButton = (
    <FloatingBackButton
      navigation={navigation}
      style={[styles.back, { top: insets.top + space.md }]}
    />
  );

  if (error || !spot || !spotPosition) {
    return (
      <View style={styles.centered}>
        {error ? (
          <Text testID="spot-detail-error" style={[type.body, styles.errorText]}>
            {error}
          </Text>
        ) : (
          <ActivityIndicator color={colors.accent} />
        )}
        {backButton}
      </View>
    );
  }

  const distanceMeters =
    spot.distanceMeters ??
    haversineMeters(center, { latitude: spot.latitude, longitude: spot.longitude });
  const registered = formatRegisteredDate(spot.createdAt);

  let shownAddress: string;
  if (storedAddress) {
    shownAddress = storedAddress;
  } else if (geocode.address) {
    shownAddress = geocode.address;
  } else if (geocode.status === 'pending' || geocode.status === 'idle') {
    shownAddress = '주소 확인 중...';
  } else {
    shownAddress = '주소 정보 없음';
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}>
        <View style={styles.column}>
          {spot.photoUrl ? (
            <Image
              testID="spot-photo"
              source={{ uri: spot.photoUrl }}
              style={styles.photo}
              resizeMode="cover"
            />
          ) : (
            <View style={[styles.photo, styles.photoPlaceholder]}>
              <Text style={type.caption}>아직 사진이 없어요</Text>
            </View>
          )}

          <View style={styles.sheet}>
            <View style={styles.titleRow}>
              <Text style={[type.display, styles.title]}>{spot.name}</Text>
              <Pressable
                testID="spot-like-button"
                accessibilityRole="button"
                accessibilityLabel={spot.likedByMe ? '좋아요 취소' : '좋아요'}
                accessibilityState={{ selected: spot.likedByMe, disabled: liking }}
                disabled={liking}
                onPress={toggleLike}
                style={({ pressed }) => [
                  styles.likeButton,
                  spot.likedByMe && styles.likeButtonOn,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.likeHeart}>{spot.likedByMe ? '♥' : '♡'}</Text>
                <Text testID="spot-like-count" style={styles.likeCount}>
                  {spot.likeCount}
                </Text>
              </Pressable>
            </View>
            {likeError ? (
              <Text testID="spot-like-error" style={[type.caption, styles.likeError]}>
                {likeError}
              </Text>
            ) : null}

            <View style={styles.addressRow}>
              <PinDot />
              <Text testID="spot-address" style={[type.body, styles.address]}>
                {shownAddress}
              </Text>
            </View>

            <View style={styles.distanceChip}>
              <Text testID="spot-distance" style={styles.distanceText}>
                현재 위치에서 {formatDistance(distanceMeters)}
              </Text>
            </View>

            <Pressable
              testID="walk-to-spot-button"
              accessibilityRole="button"
              style={({ pressed }) => [styles.walkButton, pressed && styles.pressed]}
              // navigate 는 아래에 있는 지도 위에 지도를 하나 더 쌓는다. popTo 로 그 지도로 돌아간다.
              onPress={() => navigation.popTo('Map', { walkTo: { spotId: spot.id } })}
            >
              <Text style={styles.walkButtonText}>걸어서 가기</Text>
            </Pressable>

            {spot.description ? (
              <Text style={[type.body, styles.description]}>{spot.description}</Text>
            ) : null}

            <View testID="spot-location-map" style={styles.mapBox}>
              <KakaoMapView
                center={spotPosition}
                level={DETAIL_MAP_LEVEL}
                selectedPosition={spotPosition}
                geocodeRequest={geocode.request}
                onGeocodeResult={geocode.handleResult}
              />
            </View>

            {registered ? <Text style={[type.caption, styles.registered]}>{registered}</Text> : null}
          </View>
        </View>
      </ScrollView>
      {backButton}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.paper },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.paper,
    padding: space.xxl,
  },
  errorText: { textAlign: 'center' },
  back: { position: 'absolute', left: space.lg },
  scroll: { flexGrow: 1 },
  column: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  // 거울샷은 세로 사진이 대부분이라 3:4(세로형 4:3) 비율로 고정한다.
  photo: { width: '100%', aspectRatio: 3 / 4, backgroundColor: colors.surface },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center' },
  // 사진 아래쪽에 살짝 겹쳐 올라오는 본문 — 지도 미리보기 시트가 그대로 펼쳐진 모양을 잇는다.
  sheet: {
    marginTop: -radius.sheet,
    backgroundColor: colors.paper,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: space.xl,
    paddingTop: space.xxl,
    gap: space.md,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  title: { flex: 1 },
  // 이름 오른쪽의 알약 모양 좋아요 버튼. 누른 상태는 연한 빨간 바탕으로 구분한다.
  likeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 6,
    backgroundColor: colors.surface,
  },
  likeButtonOn: { backgroundColor: '#FDECEC' },
  likeHeart: { fontSize: 16, lineHeight: 20, color: colors.danger },
  likeCount: { ...type.label, color: colors.danger },
  likeError: { color: colors.danger },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  address: { flex: 1 },
  distanceChip: {
    alignSelf: 'flex-start',
    backgroundColor: colors.accentSoft,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: 6,
  },
  distanceText: { ...type.caption, fontWeight: '700', color: colors.accent },
  walkButton: {
    marginTop: space.xs,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walkButtonText: { ...type.label, color: colors.paper },
  pressed: { opacity: 0.75 },
  description: {
    marginTop: space.sm,
    paddingTop: space.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.line,
    color: colors.ink,
    lineHeight: 24,
  },
  mapBox: {
    height: 180,
    marginTop: space.sm,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  registered: { marginTop: space.xs },
});
