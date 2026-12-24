import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, PanResponder, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { FilterMode, Image, ImageFormat, MipmapMode, Skia, loadData, type SkImage } from '@shopify/react-native-skia';
import { Canvas } from '../../ui/Canvas';
import { centerCrop, panCrop, zoomCrop, type CropWindow } from './badgeCrop';
import { Button, mint, ui } from './kit';

export function BadgeCropDialog({ uri, onCancel, onComplete }: {
  uri: string;
  onCancel: () => void;
  onComplete: (crop: Uint8Array) => Promise<void>;
}) {
  const { width, height } = useWindowDimensions();
  const viewport = Math.max(128, Math.min(width - 84, height - 248, 300));
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [image, setImage] = useState<SkImage>();
  useEffect(() => {
    let active = true;
    loadData(uri, (data) => Skia.Image.MakeImageFromEncoded(data)).then((decoded) => {
      if (!active) {
        decoded?.dispose();
      } else if (decoded) {
        setImage(decoded);
      } else {
        setError(true);
      }
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [uri]);
  const size = useMemo(() => image ? { width: image.width(), height: image.height() } : undefined, [image]);
  const [selection, setSelection] = useState<CropWindow>();
  const crop = selection ?? (size && centerCrop(size));
  const current = useRef(crop);
  const start = useRef(crop);
  current.current = crop;
  const gesture = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => !!size,
    onMoveShouldSetPanResponder: () => !!size,
    onPanResponderGrant: () => { start.current = current.current; },
    onPanResponderMove: (_, { dx, dy }) => {
      if (size && start.current) setSelection(panCrop(size, start.current, dx, dy, viewport));
    },
  }), [size, viewport]);

  function zoom(amount: number) {
    if (size && crop) setSelection(zoomCrop(size, crop, amount));
  }

  async function confirm() {
    if (!image || !crop || saving) return;
    setSaving(true);
    setError(false);
    try {
      const side = Math.max(1, Math.min(512, Math.round(crop.side)));
      const surface = Skia.Surface.MakeOffscreen(side, side);
      if (!surface) throw new Error('Could not create crop');
      try {
        const canvas = surface.getCanvas();
        canvas.clear(Skia.Color('transparent'));
        canvas.drawImageRectOptions(image, Skia.XYWHRect(crop.x, crop.y, crop.side, crop.side),
          Skia.XYWHRect(0, 0, side, side), FilterMode.Linear, MipmapMode.None);
        surface.flush();
        const result = surface.makeImageSnapshot();
        try {
          const bytes = result.encodeToBytes(ImageFormat.PNG);
          if (!bytes?.length) throw new Error('Could not save crop');
          await onComplete(bytes);
        } finally {
          result.dispose();
        }
      } finally {
        surface.dispose();
      }
    } catch {
      setError(true);
      setSaving(false);
    }
  }

  const scale = crop && viewport / crop.side;
  const maxSide = size && Math.min(size.width, size.height);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => { if (!saving) onCancel(); }}>
      <View style={[ui.center, styles.backdrop]}>
        <View style={[ui.panel, { width: '100%', maxWidth: 400 }]} accessibilityViewIsModal>
          <Text style={ui.title}>Crop your image</Text>
          <Text style={ui.sub}>Drag to position your image. Zoom in or out to fit the square.</Text>
          <View
            style={[styles.cropFrame, { width: viewport, height: viewport }]}
            accessibilityLabel="Crop preview"
            {...gesture.panHandlers}
          >
            {image && crop && scale ? (
              <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
                <Image image={image} x={-crop.x * scale} y={-crop.y * scale}
                  width={image.width() * scale} height={image.height() * scale} fit="fill" />
              </Canvas>
            ) : <Text style={ui.sub}>{error ? 'Couldn’t open image' : 'Loading image…'}</Text>}
          </View>
          <View style={[ui.row, { justifyContent: 'center' }]}>
            <Button label="Zoom out" disabled={saving || !crop || crop.side === maxSide} onPress={() => zoom(1 / 1.25)}>
              <Text style={[ui.name, { paddingHorizontal: 16 }]}>−</Text>
            </Button>
            <Button label="Reset crop" disabled={saving || !size} onPress={() => setSelection(undefined)}>
              <Text style={[ui.sub, { paddingHorizontal: 10 }]}>Reset</Text>
            </Button>
            <Button label="Zoom in" disabled={saving || !crop || !maxSide || crop.side <= maxSide / 4} onPress={() => zoom(1.25)}>
              <Text style={[ui.name, { paddingHorizontal: 16 }]}>+</Text>
            </Button>
          </View>
          {error && <Text style={ui.sub} accessibilityRole="alert">Couldn’t crop this image. Please try again.</Text>}
          <View style={[ui.row, { justifyContent: 'space-between' }]}>
            <Button label="Cancel crop" disabled={saving} onPress={onCancel}>
              <Text style={[ui.sub, { paddingHorizontal: 12 }]}>Cancel</Text>
            </Button>
            <Button label="Use cropped image" icon="done" tint={mint} disabled={!crop || saving} onPress={() => void confirm()}>
              <Text style={[ui.name, { paddingHorizontal: 12 }]}>Use image</Text>
            </Button>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#25162790', padding: 20 },
  cropFrame: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center', backgroundColor: '#E6DDCC',
    overflow: 'hidden' },
});
