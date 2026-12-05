import { makeMutable, type SharedValue } from 'react-native-reanimated';

/*
 * Web: no candle light. Skia on web needs CanvasKit's large .wasm file, so web always
 * gets the tap version of Light your flame (flameMode), and this stand-in
 * keeps Skia out of the web bundle.
 */

type Props = {
  progress: SharedValue<number>;
  originX: SharedValue<number>;
  originY: SharedValue<number>;
};

export function FlameTakeover(_props: Props) {
  return null;
}

export const flameClock: SharedValue<number> = makeMutable(0);

export function resetFlameClock() {}
