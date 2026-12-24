import { clampOffset, clampZoom, cropRect, fitWithin, rotatedSize } from './photoCrop';

describe('fitWithin', () => {
  it('shrinks a 24MP photo so its long side fits', () => {
    expect(fitWithin({ width: 5712, height: 4284 }, 3000)).toEqual({ width: 3000, height: 2250 });
    expect(fitWithin({ width: 4284, height: 5712 }, 3000)).toEqual({ width: 2250, height: 3000 });
  });

  it('keeps a small photo as is', () => {
    const small = { width: 1200, height: 900 };
    expect(fitWithin(small, 3000)).toBe(small);
  });
});

const landscape = { width: 4000, height: 3000 };
const tall = { width: 900, height: 1600 }; // 9:16

describe('cropRect', () => {
  it('keeps the whole landscape photo at minimum zoom (margins are not part of the file)', () => {
    expect(cropRect(landscape, 1, { x: 0, y: 0 })).toEqual({
      originX: 0,
      originY: 0,
      width: 4000,
      height: 3000,
    });
  });

  it('cuts only the top and bottom of a 9:16 photo at minimum zoom', () => {
    expect(cropRect(tall, 1, { x: 0, y: 0 })).toEqual({
      originX: 0,
      originY: 200,
      width: 900,
      height: 1200,
    });
  });

  it('crops the area moved into the frame after zooming in', () => {
    // 2배에서 오른쪽 끝까지 밀면(x = 0.5) 사진의 왼쪽 절반이 보인다.
    expect(cropRect(tall, 2, { x: 0.5, y: 0 })).toEqual({
      originX: 0,
      originY: 500,
      width: 450,
      height: 600,
    });
  });

  it('always returns a 3:4 area for a photo exactly as tall as the frame', () => {
    expect(cropRect({ width: 3000, height: 4000 }, 1, { x: 0, y: 0 })).toEqual({
      originX: 0,
      originY: 0,
      width: 3000,
      height: 4000,
    });
  });
});

describe('clampOffset', () => {
  it('stops the photo at its edge so the frame never shows empty space', () => {
    expect(clampOffset(tall, 2, { x: 5, y: -9 })).toEqual({ x: 0.5, y: -(2 * 1600 / 900 - 4 / 3) / 2 });
  });

  it('keeps the margin axis of a landscape photo centered', () => {
    expect(clampOffset(landscape, 1, { x: 0.3, y: 0.2 })).toEqual({ x: 0, y: 0 });
  });

  it('limits zoom to 1..3', () => {
    expect(clampZoom(0.5)).toBe(1);
    expect(clampZoom(5)).toBe(3);
  });
});

describe('rotation', () => {
  it.each([
    [90, { width: 3000, height: 4000 }],
    [180, { width: 4000, height: 3000 }],
    [270, { width: 3000, height: 4000 }],
  ] as const)('crops in the coordinates of the photo rotated %i degrees', (rotation, size) => {
    const rotated = rotatedSize(landscape, rotation);
    expect(rotated).toEqual(size);
    expect(cropRect(rotated, 1, { x: 0, y: 0 })).toEqual({ originX: 0, originY: 0, ...size });
  });
});
