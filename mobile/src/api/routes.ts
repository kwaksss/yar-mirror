import { apiClient } from './client';
import type { LatLng } from '../types/geo';

export type WalkingRoute = {
  distanceMeters: number;
  durationSeconds: number;
  coordinates: LatLng[];
};

export function fetchWalkingRoute(from: LatLng, spotId: number): Promise<WalkingRoute> {
  return apiClient
    .get<WalkingRoute>('/routes/walking', {
      params: { fromLat: from.latitude, fromLng: from.longitude, spotId },
    })
    .then((res) => res.data);
}
