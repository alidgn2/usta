// Both coordinates are in screen points. Android may already resize the window.
export function chatInset(top: number, height: number, keyboardTop: number | null) {
  if (keyboardTop === null || height <= 0 || keyboardTop <= 0) return 0;
  return Math.ceil(Math.max(0, Math.min(height, top + height - keyboardTop)));
}
