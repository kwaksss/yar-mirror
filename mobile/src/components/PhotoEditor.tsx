import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import {
  FRAME_HEIGHT,
  clampOffset,
  clampZoom,
  cropRect,
  fitWithin,
  rotatedSize,
  type Rotation,
  type Size,
} from '../utils/photoCrop';
import { colors, space, type } from '../theme';

export type EditedPhoto = { uri: string; contentType: string };

type Props = {
  uri: string;
  /** 고른 사진의 원본 크기. 0 이면(웹에서 읽기 실패) 직접 읽는다. */
  width: number;
  height: number;
  onCancel: () => void;
  onDone: (photo: EditedPhoto) => void;
};

// 웹 expo-image-manipulator 는 원본 크기 canvas 에 먼저 그린다. iOS Safari 는 canvas 면적이
// 약 16.7MP 를 넘으면 그리지 못하므로, 넘겨주기 전에 긴 변을 이 값까지 줄인다.
const WEB_MAX_SIDE = 3000;

async function shrinkOnWeb(uri: string, size: Size): Promise<{ uri: string; size: Size }> {
  const target = fitWithin(size, WEB_MAX_SIDE);
  if (target === size) return { uri, size };
  const img = new window.Image();
  img.src = uri;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = target.width;
  canvas.height = target.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas context unavailable');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, target.width, target.height);
  return { uri: canvas.toDataURL('image/jpeg', 0.92), size: target };
}

type Framing = { zoom: number; x: number; y: number };
const INITIAL: Framing = { zoom: 1, x: 0, y: 0 };

/** 가로 3 : 세로 4 프레임 위에서 사진을 옮기고, 확대하고, 90도씩 돌려 겹친 영역만 잘라 낸다. */
export function PhotoEditor({ uri, width, height, onCancel, onDone }: Props) {
  const [original, setOriginal] = useState<Size | null>(width > 0 && height > 0 ? { width, height } : null);
  const [rotation, setRotation] = useState<Rotation>(0);
  const [view, setView] = useState<Framing>(INITIAL);
  const [stage, setStage] = useState<Size>({ width: 0, height: 0 });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (original) return;
    Image.getSize(
      uri,
      (w, h) => setOriginal({ width: w, height: h }),
      () => setError('사진을 읽지 못했어요. 다른 사진을 골라 주세요.'),
    );
  }, [original, uri]);

  const image = original ? rotatedSize(original, rotation) : null;
  // 화면 영역 안에 들어가는 가장 큰 3:4 프레임. 좌표는 프레임 너비 단위라 px 은 이 값으로 바꾼다.
  const frameWidth = Math.min(stage.width, stage.height / FRAME_HEIGHT);

  // done 은 누른 시점의 view 로 자르므로 저장 중에는 화면 프레이밍도 고정한다.
  // PanResponder 는 만든 시점의 update 를 쥐고 있어 state 대신 ref 로 본다.
  const savingRef = useRef(false);
  const update = (next: (prev: Framing) => Framing) =>
    setView((prev) => {
      if (!image || savingRef.current) return prev;
      const raw = next(prev);
      const zoom = clampZoom(raw.zoom);
      return { zoom, ...clampOffset(image, zoom, raw) };
    });

  const gesture = useRef({ dx: 0, dy: 0, distance: 0 });
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          gesture.current = { dx: 0, dy: 0, distance: 0 };
        },
        // 손가락이 바뀌면 이전 손가락으로 잰 핀치 거리를 버린다. dx·dy 는 누적값이라 그대로 둔다.
        onPanResponderStart: () => {
          gesture.current.distance = 0;
        },
        onPanResponderEnd: () => {
          gesture.current.distance = 0;
        },
        onPanResponderMove: (event, state) => {
          if (!frameWidth) return;
          const touches = event.nativeEvent.touches ?? [];
          let ratio = 1;
          if (touches.length >= 2) {
            const distance = Math.hypot(
              touches[0].pageX - touches[1].pageX,
              touches[0].pageY - touches[1].pageY,
            );
            if (gesture.current.distance) ratio = distance / gesture.current.distance;
            gesture.current.distance = distance;
          } else {
            gesture.current.distance = 0;
          }
          const moveX = (state.dx - gesture.current.dx) / frameWidth;
          const moveY = (state.dy - gesture.current.dy) / frameWidth;
          gesture.current.dx = state.dx;
          gesture.current.dy = state.dy;
          update((prev) => ({ zoom: prev.zoom * ratio, x: prev.x + moveX, y: prev.y + moveY }));
        },
      }),
    // update 는 image 에만 기대므로 image 를 이루는 값으로 다시 만든다.
    [frameWidth, original, rotation],
  );

  // 웹 마우스 휠로 확대·축소한다. RN 에는 휠 이벤트가 없어 DOM 에 직접 단다.
  // 웹 Modal 은 자식을 마운트 뒤에 그리므로 effect 대신 callback ref 로 단다.
  const updateRef = useRef(update);
  updateRef.current = update;
  const detachWheel = useRef<(() => void) | null>(null);
  const stageRef = useCallback((node: View | null) => {
    detachWheel.current?.();
    detachWheel.current = null;
    const element = node as unknown as HTMLElement | null;
    if (Platform.OS !== 'web' || !element?.addEventListener) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const ratio = Math.exp(-event.deltaY / 500);
      updateRef.current((prev) => ({ ...prev, zoom: prev.zoom * ratio }));
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    detachWheel.current = () => element.removeEventListener('wheel', onWheel);
  }, []);

  const rotate = () => {
    setRotation((r) => (((r + 90) % 360) as Rotation));
    setView(INITIAL); // 가로·세로가 바뀌므로 최소 배율·가운데로 다시 맞춘다.
  };

  const done = async () => {
    if (!image || !original) return;
    savingRef.current = true;
    setSaving(true);
    setError(null);
    try {
      const source = Platform.OS === 'web' ? await shrinkOnWeb(uri, original) : { uri, size: original };
      const context = ImageManipulator.manipulate(source.uri);
      if (rotation) context.rotate(rotation);
      // 좌표는 프레임 너비 단위라, 줄인 크기로 계산해도 같은 영역이 잘린다.
      context.crop(cropRect(rotatedSize(source.size, rotation), view.zoom, view));
      const rendered = await context.renderAsync();
      const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
      onDone({ uri: saved.uri, contentType: 'image/jpeg' });
    } catch {
      setError('사진을 자르지 못했어요. 다시 시도해 주세요.');
      savingRef.current = false;
      setSaving(false);
    }
  };

  const onStageLayout = (event: LayoutChangeEvent) => {
    const { width: w, height: h } = event.nativeEvent.layout;
    setStage({ width: w, height: h });
  };

  // 돌린 사진을 그리려면 돌리기 전 크기의 Image 를 가운데에 두고 transform 으로 돌린다.
  const shownW = view.zoom * frameWidth;
  const shownH = image ? (shownW * image.height) / image.width : 0;
  const sideways = rotation % 180 !== 0;
  const elementW = sideways ? shownH : shownW;
  const elementH = sideways ? shownW : shownH;
  const centerX = frameWidth / 2 + view.x * frameWidth;
  const centerY = (frameWidth * FRAME_HEIGHT) / 2 + view.y * frameWidth;

  return (
    <Modal visible animationType="slide" onRequestClose={onCancel}>
      <View testID="photo-editor" style={styles.screen}>
        <View style={styles.toolbar}>
          <Pressable testID="photo-editor-cancel" accessibilityRole="button" onPress={onCancel} hitSlop={8}>
            <Text style={styles.action}>취소</Text>
          </Pressable>
          <Pressable
            testID="photo-editor-rotate"
            accessibilityRole="button"
            onPress={rotate}
            disabled={saving}
            hitSlop={8}
          >
            <Text style={styles.action}>90° 회전</Text>
          </Pressable>
          <Pressable
            testID="photo-editor-done"
            accessibilityRole="button"
            onPress={() => void done()}
            disabled={!image || saving}
            hitSlop={8}
          >
            {saving ? (
              <ActivityIndicator color={colors.paper} />
            ) : (
              <Text style={[styles.action, styles.primary, !image && styles.disabled]}>완료</Text>
            )}
          </Pressable>
        </View>

        <View ref={stageRef} style={styles.stage} onLayout={onStageLayout} {...responder.panHandlers}>
          {frameWidth > 0 ? (
            <View style={[styles.frame, { width: frameWidth, height: frameWidth * FRAME_HEIGHT }]}>
              {image ? (
                <Image
                  source={{ uri }}
                  resizeMode="stretch"
                  style={{
                    position: 'absolute',
                    width: elementW,
                    height: elementH,
                    left: centerX - elementW / 2,
                    top: centerY - elementH / 2,
                    transform: [{ rotate: `${rotation}deg` }],
                  }}
                />
              ) : null}
              <View pointerEvents="none" style={styles.frameLine} />
            </View>
          ) : null}
        </View>

        <Text style={styles.hint}>
          {error ?? (Platform.OS === 'web' ? '드래그로 옮기고, 휠이나 두 손가락으로 확대해요' : '드래그로 옮기고, 두 손가락으로 확대해요')}
        </Text>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000' },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: space.xl,
    paddingTop: space.xxl,
    paddingBottom: space.lg,
  },
  action: { ...type.label, color: colors.paper },
  primary: { color: '#A5A1FF' },
  disabled: { opacity: 0.4 },
  // touchAction: 웹에서 드래그·핀치가 페이지 스크롤·확대로 새지 않게 한다.
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center', ...(Platform.OS === 'web' ? ({ touchAction: 'none' } as object) : null) },
  frame: { overflow: 'hidden' },
  frameLine: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
  hint: { ...type.caption, color: 'rgba(255,255,255,0.7)', textAlign: 'center', padding: space.xl },
});
