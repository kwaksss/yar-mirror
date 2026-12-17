import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors, type } from '../theme';

/** 스팟 사진을 가로 3 : 세로 4 프레임에 잘림 없이 넣는다. 가로 사진은 위아래가 검정 여백이 된다. */
export function SpotPhoto({ uri }: { uri: string | null }) {
  if (!uri) {
    return (
      <View style={[styles.frame, styles.placeholder]}>
        <Text style={type.caption}>아직 사진이 없어요</Text>
      </View>
    );
  }
  return (
    <Image
      testID="spot-photo"
      source={{ uri }}
      style={[styles.frame, styles.photo]}
      resizeMode="contain"
    />
  );
}

const styles = StyleSheet.create({
  // 거울샷은 세로 사진이 대부분이라 가로 3 : 세로 4 로 고정한다.
  frame: { width: '100%', aspectRatio: 3 / 4 },
  photo: { backgroundColor: '#000' },
  placeholder: { backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
