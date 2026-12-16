import { useEffect, useState } from 'react';
import { launchEnd, launchStart, offerTerms } from './topics';

export function useOfferTerms() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const boundary = [launchStart, launchEnd].find((value) => value > now);
    if (!boundary) return;
    const timer = setTimeout(
      () => setNow(Date.now()),
      Math.min(86400000, Math.max(1, boundary - Date.now())),
    );
    return () => clearTimeout(timer);
  }, [now]);
  return offerTerms(now);
}
