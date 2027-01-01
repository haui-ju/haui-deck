"use client";

import { useEffect } from "react";

/**
 * Crea la cookie `sid` (la sesión con el backend de pruebas) si no existe. No pinta nada.
 */
const SessionId = () => {
  useEffect(() => {
    if (document.cookie.split("; ").some((item) => item.startsWith("sid=")))
      return;
    document.cookie = `sid=${crypto.randomUUID()}; path=/; max-age=31536000; SameSite=Lax`;
  }, []);

  return null;
};

export default SessionId;
