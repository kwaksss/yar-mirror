import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { MapScreen } from './MapScreen';
import { resetSpots } from '../spots/spotsStore';
import type { Spot } from '../types/spot';

const mockFetchNearbySpots = jest.fn();
const mockInjectJavaScript = jest.fn();

jest.mock('../api/spots', () => ({
  fetchNearbySpots: (...args: unknown[]) => mockFetchNearbySpots(...args),
}));

const mockFetchWalkingRoute = jest.fn();
jest.mock('../api/routes', () => ({
  fetchWalkingRoute: (...args: unknown[]) => mockFetchWalkingRoute(...args),
}));

let mockPermission: 'checking' | 'granted' | 'denied' = 'granted';

// 실시간 내 위치. 테스트에서 바꾼 뒤 다시 렌더링하면 위치가 갱신된 것처럼 보인다.
let mockMyPosition: { latitude: number; longitude: number } | null = null;

jest.mock('../hooks/useCurrentLocation', () => ({
  useCurrentLocation: () => ({
    center: { latitude: 37.5665, longitude: 126.978 },
    usingFallback: false,
    permission: mockPermission,
    requestPermission: jest.fn(),
    myPosition: mockMyPosition,
  }),
}));

jest.mock('../config/env', () => ({
  getAppExtra: () => ({
    apiBaseUrl: 'http://localhost:8080',
    kakaoJsKey: 'test-js-key',
    kakaoRestApiKey: '',
    googleClientId: '',
  }),
}));

jest.mock('react-native-webview', () => {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const ReactModule = require('react');
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { View } = require('react-native');
  return {
    WebView: ReactModule.forwardRef((props: any, ref: any) => {
      ReactModule.useImperativeHandle(ref, () => ({ injectJavaScript: mockInjectJavaScript }));
      return ReactModule.createElement(View, { testID: props.testID, onMessage: props.onMessage });
    }),
  };
});

const spot: Spot = {
  id: 42,
  name: '성수동 전신거울',
  address: '서울 성동구 성수이로 10',
  description: null,
  photoUrl: 'http://localhost:8080/local-storage/spots/uuid.jpg',
  photoUploadStatus: 'CONFIRMED',
  latitude: 37.5445,
  longitude: 127.0557,
  distanceMeters: 320,
  likeCount: 0,
};

const post = (payload: unknown) =>
  fireEvent(screen.getByTestId('kakao-map-webview'), 'message', {
    nativeEvent: { data: JSON.stringify(payload) },
  });

const navigation = {
  navigate: jest.fn(),
  addListener: jest.fn(() => () => undefined),
};

const renderScreen = () =>
  render(
    <MapScreen
      navigation={navigation as never}
      route={{ key: 'Map', name: 'Map', params: undefined } as never}
    />,
  );

describe('MapScreen spot preview', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetSpots();
    mockFetchNearbySpots.mockResolvedValue([spot]);
  });

  it('opens a preview sheet on marker tap instead of navigating straight away', async () => {
    await renderScreen();
    await waitFor(() => expect(screen.getByTestId('nearby-count')).toHaveTextContent('주변 1곳'));

    await post({ type: 'markerPress', spotId: 42 });

    expect(screen.getByTestId('spot-preview-sheet')).toBeTruthy();
    expect(screen.queryByTestId('add-spot-button')).toBeNull();
    expect(navigation.navigate).not.toHaveBeenCalled();
  });

  it('navigates to the detail when the preview is tapped', async () => {
    await renderScreen();
    await waitFor(() => expect(screen.getByTestId('nearby-count')).toHaveTextContent('주변 1곳'));
    await post({ type: 'markerPress', spotId: 42 });

    fireEvent.press(screen.getByTestId('spot-preview-open'));

    expect(navigation.navigate).toHaveBeenCalledWith('SpotDetail', { spotId: 42 });
  });

  it('closes the preview when the empty map is tapped', async () => {
    await renderScreen();
    await waitFor(() => expect(screen.getByTestId('nearby-count')).toHaveTextContent('주변 1곳'));
    await post({ type: 'markerPress', spotId: 42 });

    await post({ type: 'mapPress', latitude: 37.5, longitude: 127 });

    expect(screen.queryByTestId('spot-preview-sheet')).toBeNull();
    expect(screen.getByTestId('add-spot-button')).toBeTruthy();
  });

  it('pans the map to the tapped marker', async () => {
    await renderScreen();
    await waitFor(() => expect(screen.getByTestId('nearby-count')).toHaveTextContent('주변 1곳'));
    await post({ type: 'ready' });
    mockInjectJavaScript.mockClear();

    await post({ type: 'markerPress', spotId: 42 });

    const focus = mockInjectJavaScript.mock.calls
      .map((call) => String(call[0]))
      .find((script) => script.includes('focusOn'));
    expect(focus).toContain('focusOn(37.5445, 127.0557,');
  });

  it('pans to the newly registered spot when returning from registration', async () => {
    const { rerender } = await renderScreen();
    await post({ type: 'ready' });
    mockInjectJavaScript.mockClear();

    await rerender(
      <MapScreen
        navigation={navigation as never}
        route={
          {
            key: 'Map',
            name: 'Map',
            params: { focus: { latitude: 37.55, longitude: 127.04 } },
          } as never
        }
      />,
    );

    const focus = mockInjectJavaScript.mock.calls
      .map((call) => String(call[0]))
      .find((script) => script.includes('focusOn'));
    expect(focus).toContain('focusOn(37.55, 127.04, 0)');
  });
});

describe('MapScreen place search', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetSpots();
    mockFetchNearbySpots.mockResolvedValue([spot]);
  });

  it('searches through the map SDK and pans to the picked place', async () => {
    await renderScreen();
    await post({ type: 'ready' });
    mockInjectJavaScript.mockClear();

    await fireEvent.changeText(screen.getByTestId('place-search-input'), '망원역');
    await fireEvent(screen.getByTestId('place-search-input'), 'submitEditing');

    const searchScript = mockInjectJavaScript.mock.calls
      .map((call) => String(call[0]))
      .find((script) => script.includes('searchPlaces'));
    expect(searchScript).toContain('searchPlaces(1, "망원역")');

    await post({
      type: 'places',
      id: 1,
      failed: false,
      places: [{ name: '망원역 6호선', address: null, latitude: 37.5559, longitude: 126.9101 }],
    });
    await fireEvent.press(screen.getByTestId('place-search-result-0'));

    const focus = mockInjectJavaScript.mock.calls
      .map((call) => String(call[0]))
      .find((script) => script.includes('focusOn'));
    expect(focus).toContain('focusOn(37.5559, 126.9101, 0)');
    expect(screen.queryByTestId('place-search-results')).toBeNull();
  });
});

describe('MapScreen my location', () => {
  const focusScripts = () =>
    mockInjectJavaScript.mock.calls
      .map((call) => String(call[0]))
      .filter((script) => script.includes('focusOn'));

  const rerenderScreen = (rerender: (element: React.ReactElement) => unknown) =>
    rerender(
      <MapScreen
        navigation={navigation as never}
        route={{ key: 'Map', name: 'Map', params: undefined } as never}
      />,
    );

  beforeEach(() => {
    jest.clearAllMocks();
    resetSpots();
    mockFetchNearbySpots.mockResolvedValue([spot]);
    mockMyPosition = { latitude: 37.55, longitude: 126.91 };
  });

  afterAll(() => {
    mockMyPosition = null;
  });

  it('draws my location without moving the map until the button is pressed', async () => {
    const { rerender } = await renderScreen();
    await post({ type: 'ready' });
    expect(
      mockInjectJavaScript.mock.calls.some((call) =>
        String(call[0]).includes('setMyLocation(37.55, 126.91)'),
      ),
    ).toBe(true);
    mockInjectJavaScript.mockClear();

    mockMyPosition = { latitude: 37.551, longitude: 126.91 };
    await rerenderScreen(rerender);

    expect(focusScripts()).toEqual([]);
    expect(
      mockInjectJavaScript.mock.calls.some((call) =>
        String(call[0]).includes('setMyLocation(37.551, 126.91)'),
      ),
    ).toBe(true);
  });

  it('pans to me on the button and keeps following as I move', async () => {
    const { rerender } = await renderScreen();
    await post({ type: 'ready' });
    mockInjectJavaScript.mockClear();

    await fireEvent.press(screen.getByTestId('my-location-button'));
    expect(focusScripts()).toEqual([expect.stringContaining('focusOn(37.55, 126.91, 0)')]);

    mockMyPosition = { latitude: 37.552, longitude: 126.912 };
    await rerenderScreen(rerender);

    expect(focusScripts()).toHaveLength(2);
    expect(focusScripts()[1]).toContain('focusOn(37.552, 126.912, 0)');
  });

  it('stops following once the user drags the map', async () => {
    const { rerender } = await renderScreen();
    await post({ type: 'ready' });
    await fireEvent.press(screen.getByTestId('my-location-button'));
    await post({ type: 'dragstart' });
    mockInjectJavaScript.mockClear();

    mockMyPosition = { latitude: 37.553, longitude: 126.913 };
    await rerenderScreen(rerender);

    expect(focusScripts()).toEqual([]);
  });

  it('hides the button while the preview sheet is open', async () => {
    await renderScreen();
    await waitFor(() => expect(screen.getByTestId('nearby-count')).toHaveTextContent('주변 1곳'));

    await post({ type: 'markerPress', spotId: 42 });

    expect(screen.queryByTestId('my-location-button')).toBeNull();
  });
});

describe('MapScreen walking guide', () => {
  const walkingRoute = {
    distanceMeters: 320,
    likeCount: 0,
    durationSeconds: 290,
    coordinates: [
      { latitude: 37.55, longitude: 126.91 },
      { latitude: 37.5445, longitude: 127.0557 },
    ],
  };

  const scripts = () => mockInjectJavaScript.mock.calls.map((call) => String(call[0]));

  // 스팟 상세의 "걸어서 가기"가 navigate('Map', { walkTo }) 로 돌아온 것처럼 다시 렌더링한다.
  // 같은 params 객체로 다시 렌더링하면 안내를 새로 시작하지 않는다(실제 내비게이션과 같다).
  const walkParams = { walkTo: { spotId: 42 } };
  const startGuide = (rerender: (element: React.ReactElement) => unknown) =>
    rerender(
      <MapScreen
        navigation={navigation as never}
        route={{ key: 'Map', name: 'Map', params: walkParams } as never}
      />,
    );

  beforeEach(() => {
    jest.clearAllMocks();
    resetSpots();
    mockFetchNearbySpots.mockResolvedValue([spot]);
    mockMyPosition = { latitude: 37.55, longitude: 126.91 };
    mockPermission = 'granted';
  });

  afterAll(() => {
    mockMyPosition = null;
    mockPermission = 'granted';
  });

  it('draws the route from my position with distance and time, and clears it on stop', async () => {
    mockFetchWalkingRoute.mockResolvedValue(walkingRoute);
    const { rerender } = await renderScreen();
    await post({ type: 'ready' });
    mockInjectJavaScript.mockClear();

    await startGuide(rerender);

    expect(mockFetchWalkingRoute).toHaveBeenCalledWith({ latitude: 37.55, longitude: 126.91 }, 42);
    await waitFor(() =>
      expect(screen.getByTestId('walking-guide-status')).toHaveTextContent('도보 320m · 약 5분'),
    );
    const drawn = scripts().find((s) => s.includes('setRoute([['));
    expect(drawn).toContain('setRoute([[37.55,126.91],[37.5445,127.0557]], {"top":');
    expect(screen.queryByTestId('add-spot-button')).toBeNull();

    mockInjectJavaScript.mockClear();
    await fireEvent.press(screen.getByTestId('walking-guide-stop'));

    expect(scripts()).toEqual(
      expect.arrayContaining([expect.stringContaining('setRoute(null')]),
    );
    expect(screen.queryByTestId('walking-guide-panel')).toBeNull();
    expect(screen.getByTestId('add-spot-button')).toBeTruthy();
  });

  it('starts guidance when the map is opened with walkTo', async () => {
    mockFetchWalkingRoute.mockResolvedValue(walkingRoute);
    await render(
      <MapScreen
        navigation={navigation as never}
        route={{ key: 'Map', name: 'Map', params: walkParams } as never}
      />,
    );

    await waitFor(() =>
      expect(screen.getByTestId('walking-guide-status')).toHaveTextContent('도보 320m · 약 5분'),
    );
    expect(mockFetchWalkingRoute).toHaveBeenCalledWith({ latitude: 37.55, longitude: 126.91 }, 42);
  });

  it('ignores a route that arrives after the guide was stopped', async () => {
    let resolveRoute: (value: typeof walkingRoute) => void = () => undefined;
    mockFetchWalkingRoute.mockReturnValue(
      new Promise((resolve) => {
        resolveRoute = resolve;
      }),
    );
    const { rerender } = await renderScreen();
    await post({ type: 'ready' });
    await startGuide(rerender);
    await fireEvent.press(screen.getByTestId('walking-guide-stop'));
    mockInjectJavaScript.mockClear();

    await act(async () => resolveRoute(walkingRoute));

    expect(scripts().some((s) => s.includes('setRoute([['))).toBe(false);
    expect(screen.queryByTestId('walking-guide-panel')).toBeNull();
  });

  it('still asks for the route when permission reads denied but my position is known', async () => {
    // 첫 위치 확인이 시간 초과되면 denied 가 되지만, 위치 구독은 위치를 받을 수 있다.
    mockFetchWalkingRoute.mockResolvedValue(walkingRoute);
    mockPermission = 'denied';
    const { rerender } = await renderScreen();

    await startGuide(rerender);

    expect(mockFetchWalkingRoute).toHaveBeenCalledTimes(1);
    await waitFor(() =>
      expect(screen.getByTestId('walking-guide-status')).toHaveTextContent('도보 320m · 약 5분'),
    );
  });

  it('waits for my position before asking for the route', async () => {
    mockFetchWalkingRoute.mockResolvedValue(walkingRoute);
    mockMyPosition = null;
    const { rerender } = await renderScreen();

    await startGuide(rerender);
    expect(mockFetchWalkingRoute).not.toHaveBeenCalled();
    expect(screen.getByTestId('walking-guide-status')).toHaveTextContent('경로를 찾는 중...');

    mockMyPosition = { latitude: 37.551, longitude: 126.911 };
    await startGuide(rerender);

    expect(mockFetchWalkingRoute).toHaveBeenCalledTimes(1);
    expect(mockFetchWalkingRoute).toHaveBeenCalledWith({ latitude: 37.551, longitude: 126.911 }, 42);
  });

  it('explains that location permission is needed when it was denied', async () => {
    mockPermission = 'denied';
    mockMyPosition = null;
    const { rerender } = await renderScreen();

    await startGuide(rerender);

    expect(mockFetchWalkingRoute).not.toHaveBeenCalled();
    expect(screen.getByTestId('walking-guide-status')).toHaveTextContent(
      '위치 권한이 있어야 길 안내를 시작할 수 있어요.',
    );
  });

  it('explains when the route cannot be found', async () => {
    mockFetchWalkingRoute.mockRejectedValue(new Error('502'));
    const { rerender } = await renderScreen();

    await startGuide(rerender);

    await waitFor(() =>
      expect(screen.getByTestId('walking-guide-status')).toHaveTextContent(
        '경로를 찾지 못했어요. 잠시 후 다시 시도해 주세요.',
      ),
    );
    await fireEvent.press(screen.getByTestId('walking-guide-stop'));
    expect(screen.queryByTestId('walking-guide-panel')).toBeNull();
  });
});
