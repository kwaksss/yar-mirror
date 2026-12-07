import type { LatLng } from '../types/geo';

/**
 * 경로 좌표를 지도 HTML 의 `setRoute` 에 넘길 JSON 문자열(`[[lat,lng],...]`)로 바꾼다.
 * 그릴 수 없는 경로(없음, 유효한 점이 2개 미만)는 null 이다. null 이면 경로선을 지운다.
 *
 * 문자열로 비교하므로, 화면이 매 렌더마다 새 배열을 넘겨도 좌표가 같으면 다시 그리지 않는다.
 * 다시 그리면 지도 범위도 다시 맞춰져 사용자가 옮긴 지도가 되돌아간다.
 */
export function toRoutePayload(route: readonly LatLng[] | null | undefined): string | null {
  if (!route) return null;
  const points = route
    .filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude))
    .map((p) => [p.latitude, p.longitude]);
  return points.length >= 2 ? JSON.stringify(points) : null;
}
