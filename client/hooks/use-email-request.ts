"use client";
import { useEffect, useState } from "react";

// A single navigation handoff. Do not put the address or credentials in a URL or persistent storage.
let registration: { email: string; expires: number } | undefined;

export function registrationSent(email: string) {
  registration = { email, expires: Date.now() + 60000 };
}
export function useRegistrationEmail() {
  const [address, setAddress] = useState("");
  useEffect(() => {
    if (registration && registration.expires > Date.now())
      setAddress(registration.email);
    registration = undefined;
  }, []);
  return address;
}

export function useResendTimer() {
  const [until, setUntil] = useState(0);
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    if (!until) return;
    const timer = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) window.clearInterval(timer);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [until]);
  return {
    remaining,
    start: () => {
      setUntil(Date.now() + 30000);
      setRemaining(30);
    },
  };
}
