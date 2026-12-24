/**
 * 사진 편집기의 좌표 계산. 프레임 너비를 1 로 둔 단위를 쓴다(프레임 높이 4/3).
 * 최소 배율(zoom 1)은 사진 너비 = 프레임 너비다.
 */
export type Size = { width: number; height: number };
export type Offset = { x: number; y: number };
export type Rotation = 0 | 90 | 180 | 270;
export type CropRect = { originX: number; originY: number; width: number; height: number };

export const FRAME_HEIGHT = 4 / 3;
export const MAX_ZOOM = 3;

/** 90·270 도로 돌리면 가로·세로가 바뀐다. 이후 계산은 돌린 뒤 크기로 한다. */
export function rotatedSize(size: Size, rotation: Rotation): Size {
  return rotation % 180 === 0 ? size : { width: size.height, height: size.width };
}

/** 긴 변이 max 를 넘으면 비율을 지켜 줄인다. 넘지 않으면 받은 값을 그대로 돌려준다. */
export function fitWithin(size: Size, max: number): Size {
  const scale = max / Math.max(size.width, size.height);
  if (scale >= 1) return size;
  return { width: Math.round(size.width * scale), height: Math.round(size.height * scale) };
}

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(1, zoom));
}

/** 사진이 프레임보다 큰 축은 빈 곳이 안 생기게 제한하고, 작은 축(최소 배율의 여백)은 가운데에 둔다. */
export function clampOffset(image: Size, zoom: number, offset: Offset): Offset {
  const limit = (shown: number, frame: number, value: number) => {
    const max = Math.max(0, (shown - frame) / 2);
    return Math.min(max, Math.max(-max, value));
  };
  return {
    x: limit(zoom, 1, offset.x),
    y: limit((zoom * image.height) / image.width, FRAME_HEIGHT, offset.y),
  };
}

/** 프레임과 사진이 겹친 영역을 (돌린 뒤) 사진 픽셀 좌표로 바꾼다. 여백은 넣지 않는다. */
export function cropRect(image: Size, zoom: number, offset: Offset): CropRect {
  const scale = zoom / image.width; // 프레임 단위 / 사진 픽셀
  const axis = (frame: number, shown: number, move: number, pixels: number) => {
    const start = (frame - shown) / 2 + move;
    const from = Math.max(0, start);
    const to = Math.min(frame, start + shown);
    const origin = Math.min(pixels - 1, Math.max(0, Math.round((from - start) / scale)));
    return [origin, Math.min(pixels - origin, Math.round((to - from) / scale))];
  };
  const [originX, width] = axis(1, zoom, offset.x, image.width);
  const [originY, height] = axis(FRAME_HEIGHT, zoom * (image.height / image.width), offset.y, image.height);
  return { originX, originY, width, height };
}
