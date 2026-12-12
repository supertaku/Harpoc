export interface ResidentBodyRectangle {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface ResidentBadgeTextMetrics {
  readonly x: number;
  readonly width: number;
}

export interface ResidentDecorationLayout {
  readonly badge: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly textX: number;
    readonly textY: number;
  };
  readonly focusedHalo: {
    readonly cx: number;
    readonly cy: number;
    readonly radius: number;
  } | null;
}

/** Places the resident's badge and optional halo relative to the placed body sprite. */
export function residentDecorationLayout(
  body: ResidentBodyRectangle,
  text: ResidentBadgeTextMetrics,
  focused: boolean,
): ResidentDecorationLayout {
  const centerX = body.x + body.width / 2;
  const badgeWidth = Math.max(18, text.width + 8);
  const badgeHeight = 10;
  const badgeX = centerX - badgeWidth / 2;
  const badgeY = body.y - 12;

  return {
    badge: {
      x: badgeX,
      y: badgeY,
      width: badgeWidth,
      height: badgeHeight,
      textX: centerX - text.width / 2 - text.x,
      textY: badgeY + 7.5,
    },
    focusedHalo: focused
      ? { cx: centerX, cy: body.y + body.height * 0.55, radius: body.width * 0.72 }
      : null,
  };
}
