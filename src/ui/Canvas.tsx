import { createContext, useContext, useEffect } from 'react';
import { AppState } from 'react-native';
import { Canvas as SkiaCanvas, Group, useCanvasRef, type CanvasProps, type Transforms3d } from '@shopify/react-native-skia';

/** Moves or mirrors everything drawn inside, for a canvas that shows only a strip of a bigger picture. */
export const Turned = createContext<Transforms3d | undefined>(undefined);

// Android may throw pictures away while Harpoc is in the background. Coming back once left empty icons
// and a dark town, so everything on screen is drawn again on return.
const drawn = new Set<() => void>();
AppState.addEventListener('change', (state) => {
  if (state === 'active') for (const ms of [150, 900]) setTimeout(() => drawn.forEach((redraw) => redraw()), ms);
});

// On Android, Skia drops a change that lands while the picture before it is still being drawn,
// which left bare floors and missing characters. Drawing once more afterwards always catches up.
export function Canvas({ children, ...props }: Omit<CanvasProps, 'ref'>) {
  const canvas = useCanvasRef();
  const turned = useContext(Turned);
  useEffect(() => {
    const timers = [120, 800, 2500].map((ms) => setTimeout(() => canvas.current?.redraw(), ms));
    return () => timers.forEach(clearTimeout);
  }, [canvas, children]);
  useEffect(() => {
    const redraw = () => canvas.current?.redraw();
    drawn.add(redraw);
    return () => void drawn.delete(redraw);
  }, [canvas]);
  return <SkiaCanvas ref={canvas} {...props}>{turned ? <Group transform={turned}>{children}</Group> : children}</SkiaCanvas>;
}
