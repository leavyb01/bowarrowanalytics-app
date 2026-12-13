export function hourFromDrop(clientX, gridLeft, gridWidth, grabOffset) {
  if (![clientX, gridLeft, gridWidth, grabOffset].every(Number.isFinite) || gridWidth <= 0) {
    throw new RangeError("Cannot determine the drop time from the board position.");
  }
  const position = (clientX - gridLeft - grabOffset) / gridWidth;
  return Math.max(0, Math.min(23, Math.floor(position * 24 + 1e-8)));
}
