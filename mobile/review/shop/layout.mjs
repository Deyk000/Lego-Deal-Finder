// Use logical window sizes so the same app can reflow after a fold, rotation,
// or a resize in Android multi-window without guessing the device model.
export function shopLayout(width, fontScale = 1) {
  const windowWidth = Math.max(0, width);
  const expanded = windowWidth >= 840;
  const medium = windowWidth >= 600;
  const gutter = expanded ? 28 : medium ? 24 : windowWidth < 360 ? 14 : 18;
  const contentWidth = Math.min(windowWidth, 1120);
  const innerWidth = Math.max(0, contentWidth - gutter * 2);
  const gap = medium ? 16 : 12;
  const minimumCard = (medium ? 170 : 126) * Math.max(1, fontScale);
  const columns = Math.max(1, Math.min(expanded ? 4 : medium ? 3 : 2,
    Math.floor((innerWidth + gap) / (minimumCard + gap))));
  const cardWidth = Math.max(0, Math.floor((innerWidth - gap * (columns - 1)) / columns));
  return {
    contentWidth, innerWidth, gutter, gap, columns, cardWidth,
    medium, expanded,
    listWidth: innerWidth >= 590 * Math.max(1, fontScale) ? Math.floor((innerWidth - gap) / 2) : null,
    thumbnailWidth: windowWidth <= 320 || fontScale >= 1.3 ? 68 : 88,
    browseSplit: innerWidth >= 590 * Math.max(1, fontScale),
    browsePaneWidth: Math.min(430, Math.ceil(contentWidth * 0.45)),
    detailSplit: innerWidth >= 552 * Math.max(1, fontScale),
    scannerWidth: Math.min(contentWidth, 580),
    navigationWidth: Math.min(contentWidth, 640),
    panelWidth: Math.min(contentWidth, 500),
  };
}
