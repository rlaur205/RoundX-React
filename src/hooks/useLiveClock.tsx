// Display the provider's clock sample without extrapolating delayed data.
export function useLiveClock(initialSeconds: number | undefined, isLive: boolean) {
  return isLive ? initialSeconds : undefined;
}
