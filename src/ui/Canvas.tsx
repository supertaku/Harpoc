import { useEffect } from 'react';
import { Canvas as SkiaCanvas, useCanvasRef, type CanvasProps } from '@shopify/react-native-skia';

// On Android, Skia drops a change that lands while the picture before it is still being drawn,
// which left bare floors and missing characters. Drawing once more afterwards always catches up.
export function Canvas({ children, ...props }: Omit<CanvasProps, 'ref'>) {
  const canvas = useCanvasRef();
  useEffect(() => {
    const timers = [120, 800, 2500].map((ms) => setTimeout(() => canvas.current?.redraw(), ms));
    return () => timers.forEach(clearTimeout);
  }, [canvas, children]);
  return <SkiaCanvas ref={canvas} {...props}>{children}</SkiaCanvas>;
}
