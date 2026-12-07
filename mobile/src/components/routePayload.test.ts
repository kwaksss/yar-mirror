import { toRoutePayload } from './routePayload';

describe('toRoutePayload', () => {
  const a = { latitude: 37.5445, longitude: 127.0557 };
  const b = { latitude: 37.546, longitude: 127.0575 };

  it('serialises the route as [lat, lng] pairs in order', () => {
    expect(toRoutePayload([a, b])).toBe('[[37.5445,127.0557],[37.546,127.0575]]');
  });

  it('returns null when there is nothing to draw', () => {
    expect(toRoutePayload(null)).toBeNull();
    expect(toRoutePayload(undefined)).toBeNull();
    expect(toRoutePayload([])).toBeNull();
    expect(toRoutePayload([a])).toBeNull();
  });

  it('drops non-finite points instead of injecting them into the map script', () => {
    const bad = { latitude: Number.NaN, longitude: 127 };
    expect(toRoutePayload([a, bad, b])).toBe('[[37.5445,127.0557],[37.546,127.0575]]');
    expect(toRoutePayload([a, bad])).toBeNull();
  });
});
