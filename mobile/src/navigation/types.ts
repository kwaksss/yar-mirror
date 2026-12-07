import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { LatLng } from '../types/geo';

export type RootStackParamList = {
  Login: undefined;
  /**
   * focus: 지도를 이 좌표로 옮긴다. 스팟 등록 직후 등록한 위치를 보여 줄 때 쓴다.
   * walkTo: 이 스팟까지 도보 안내를 시작한다. 스팟 상세의 "걸어서 가기"가 넘긴다.
   */
  Map: { focus?: LatLng; walkTo?: { spotId: number } } | undefined;
  SpotDetail: { spotId: number };
  SpotRegister: { initialCenter?: LatLng } | undefined;
};

export type RootScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  T
>;
