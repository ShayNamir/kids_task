import { StyleSheet } from 'react-native';
import { Star, Tooth } from 'phosphor-react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import {
  CoinBadge,
  Confetti,
  KidButton,
  KidCard,
  ParentButton,
  ParentCard,
  PinPad,
  ProgressBar,
} from '../../components/ui';

describe('components/ui', () => {
  it('KidButton enforces a min 64x64 hit target and fires onPress', async () => {
    const onPress = jest.fn();
    await render(<KidButton label="עשיתי!" icon={Tooth} onPress={onPress} />);
    const pressable = screen.getByRole('button');
    const styleProp = pressable.props.style;
    const flat = StyleSheet.flatten(
      typeof styleProp === 'function' ? styleProp({ pressed: false }) : styleProp,
    );
    expect(flat.minWidth).toBeGreaterThanOrEqual(64);
    expect(flat.minHeight).toBeGreaterThanOrEqual(64);
    await fireEvent.press(pressable);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('KidCard renders title, subtitle, and icon', async () => {
    await render(<KidCard title="סידור המיטה" subtitle="5 כוכבים" icon={Star} />);
    expect(screen.getByText('סידור המיטה')).toBeTruthy();
    expect(screen.getByText('5 כוכבים')).toBeTruthy();
  });

  it('ProgressBar mounts for a clamped progress value', async () => {
    const view = await render(<ProgressBar progress={1.5} />);
    expect(view.toJSON()).toBeTruthy();
  });

  it('PinPad completes after four digits', async () => {
    const onComplete = jest.fn();
    await render(<PinPad onComplete={onComplete} />);
    await fireEvent.press(screen.getByText('1'));
    await fireEvent.press(screen.getByText('2'));
    await fireEvent.press(screen.getByText('3'));
    expect(onComplete).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText('4'));
    expect(onComplete).toHaveBeenCalledWith('1234');
  });

  it('CoinBadge shows the coin value', async () => {
    await render(<CoinBadge value={42} />);
    expect(screen.getByText('42')).toBeTruthy();
  });

  it('Confetti renders piece container when active', async () => {
    const view = await render(<Confetti active />);
    expect(view.toJSON()).toBeTruthy();
  });

  it('ParentButton and ParentCard render labels', async () => {
    const onPress = jest.fn();
    await render(
      <>
        <ParentButton label="שמירה" onPress={onPress} />
        <ParentCard title="לוח בקרה" body="בקשות ממתינות" />
      </>,
    );
    await fireEvent.press(screen.getByText('שמירה'));
    expect(onPress).toHaveBeenCalled();
    expect(screen.getByText('לוח בקרה')).toBeTruthy();
    expect(screen.getByText('בקשות ממתינות')).toBeTruthy();
  });
});
