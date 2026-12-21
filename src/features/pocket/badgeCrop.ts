type ImageSize = { width: number; height: number };

export type CropWindow = { x: number; y: number; side: number };

export function centerCrop({ width, height }: ImageSize): CropWindow {
  const side = Math.min(width, height);
  return { x: (width - side) / 2, y: (height - side) / 2, side };
}

function clampCrop({ width, height }: ImageSize, crop: CropWindow): CropWindow {
  return {
    ...crop,
    x: Math.min(Math.max(0, crop.x), width - crop.side),
    y: Math.min(Math.max(0, crop.y), height - crop.side),
  };
}

export function panCrop(size: ImageSize, crop: CropWindow, dx: number, dy: number, viewport: number) {
  return clampCrop(size, {
    ...crop,
    x: crop.x - dx * crop.side / viewport,
    y: crop.y - dy * crop.side / viewport,
  });
}

export function zoomCrop(size: ImageSize, crop: CropWindow, amount: number): CropWindow {
  const maxSide = Math.min(size.width, size.height);
  const side = Math.min(maxSide, Math.max(maxSide / 4, crop.side / amount));
  return clampCrop(size, {
    side,
    x: crop.x + (crop.side - side) / 2,
    y: crop.y + (crop.side - side) / 2,
  });
}
