"use client";

import { useEffect, useRef } from "react";
import { languages, useChangeLocale, useCurrentLocale } from "locales/client";

import { useUpdateUserLocale } from "@/entities/user/model/update-user-locale";

export function useAutoLocale() {
  const currentLocale = useCurrentLocale();
  const changeLocale = useChangeLocale();
  const updateUserLocale = useUpdateUserLocale();
  const hasAutoDetected = useRef(false);

  useEffect(() => {
    // Only run auto-detection once on mount
    if (hasAutoDetected.current) return;

    const detectedLocale = document.cookie
      .split("; ")
      .find((row) => row.startsWith("detected-locale="))
      ?.split("=")[1];

    // Only change to a language the site serves: a cookie left from a retired language ("en") would
    // otherwise send the visitor to /en, which redirects back to /ro.
    if (detectedLocale && detectedLocale !== currentLocale && languages.includes(detectedLocale)) {
      hasAutoDetected.current = true;

      // Change locale on client
      changeLocale(detectedLocale as any);

      // Save to database silently
      updateUserLocale.mutate({ locale: detectedLocale });
    }
  }, []); // Remove dependencies to run only once
}
