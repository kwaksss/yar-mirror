import React from 'react';
import { render, screen } from '@testing-library/react-native';
import { SpotPhoto } from './SpotPhoto';

describe('SpotPhoto', () => {
  it('사진을 자르지 않고 3:4 검정 프레임에 넣는다', async () => {
    await render(<SpotPhoto uri="http://localhost/a.jpg" />);
    const photo = screen.getByTestId('spot-photo');
    expect(photo.props.resizeMode).toBe('contain');
    expect(photo).toHaveStyle({ aspectRatio: 3 / 4, backgroundColor: '#000' });
  });

  it('사진이 없으면 자리 표시를 보여 준다', async () => {
    await render(<SpotPhoto uri={null} />);
    expect(screen.queryByTestId('spot-photo')).toBeNull();
    expect(screen.getByText('아직 사진이 없어요')).toBeTruthy();
  });
});
