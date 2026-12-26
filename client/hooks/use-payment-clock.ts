"use client";
import { useEffect, useState } from 'react';

export function usePaymentClock(deadline?: string, intervalMs = 15_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!deadline) return;
    const update = () => setNow(Date.now());
    update();
    const timer = setInterval(update, intervalMs);
    window.addEventListener('focus', update);
    return () => { clearInterval(timer); window.removeEventListener('focus', update); };
  }, [deadline, intervalMs]);
  return now;
}
