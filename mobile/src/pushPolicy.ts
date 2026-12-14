export function pushDecision(
  choice: string | null,
  enabled: boolean | undefined,
  granted: boolean,
  canAsk: boolean,
) {
  if (enabled === false || (enabled === undefined && choice === 'off')) return 'off';
  if (granted) return 'register';
  if (canAsk && (enabled === true || choice === null)) return 'ask';
  return 'settings';
}
