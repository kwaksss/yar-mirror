import type {
  ReverseGeocodeRequest,
  ReverseGeocodeResult,
} from '../hooks/useReverseGeocode';
import type { PlaceSearchRequest, PlaceSearchResult } from '../hooks/usePlaceSearch';
import type { LatLng, MapRegion } from '../types/geo';
import type { Spot } from '../types/spot';

/** 지도(WebView/iframe) 안의 Kakao SDK 가 앱으로 보내는 메시지. */
export type KakaoMapMessage =
  | { type: 'ready' }
  | { type: 'error'; message: string }
  | { type: 'dragstart' }
  | ({ type: 'idle' } & MapRegion)
  | ({ type: 'mapPress' } & LatLng)
  | { type: 'markerPress'; spotId: number }
  | ({ type: 'geocode' } & ReverseGeocodeResult)
  | ({ type: 'places' } & PlaceSearchResult);

export type KakaoMapViewProps = {
  center: LatLng;
  markers?: Spot[];
  level?: number;
  onRegionChange?: (region: MapRegion) => void;
  onMarkerPress?: (spotId: number) => void;
  onMapPress?: (position: LatLng) => void;
  /** 실시간 내 위치 점. null/생략이면 그리지 않는다. */
  myLocation?: LatLng | null;
  /** 사용자가 지도를 끌기 시작했을 때. */
  onUserDrag?: () => void;
  /** 사용자가 고른 위치에 표시할 단일 마커. null/생략이면 표시하지 않는다. */
  selectedPosition?: LatLng | null;
  /**
   * 지도를 이 좌표로 부드럽게 옮긴다. id 가 바뀔 때마다 한 번 실행된다(같은 마커를 다시 눌러도 이동).
   * offsetY 만큼 화면 가운데보다 위에 둔다.
   */
  focusRequest?: MapFocusRequest | null;
  /**
   * 지도에 그릴 경로선 좌표(순서대로). null/생략, 또는 유효한 점이 2개 미만이면 경로선을 지운다.
   * 좌표가 바뀌어 새로 그릴 때마다 경로 전체가 보이게 지도 범위를 맞춘다.
   * 경로가 있는 동안에는 center 가 바뀌어도 지도를 옮기지 않는다(맞춘 범위를 덮지 않게).
   */
  route?: readonly LatLng[] | null;
  /** 경로 범위를 맞출 때 위·아래 여백(px). 지도 위에 떠 있는 UI 에 가리지 않게 한다. 생략하면 48. */
  routePadding?: RoutePadding;
  /** Coordinate to reverse-geocode through the already-loaded Kakao JS SDK. */
  geocodeRequest?: ReverseGeocodeRequest | null;
  onGeocodeResult?: (result: ReverseGeocodeResult) => void;
  /** 이 검색어로 카카오 장소 검색을 한다. 결과는 onPlaceSearchResult 로 온다. */
  placeSearchRequest?: PlaceSearchRequest | null;
  onPlaceSearchResult?: (result: PlaceSearchResult) => void;
};

export type MapFocusRequest = LatLng & {
  id: number;
  offsetY: number;
};

export type RoutePadding = { top: number; bottom: number };

export type MarkerPayload = {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
};
