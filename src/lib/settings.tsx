'use client';

import React, { createContext, useContext, useMemo } from 'react';

/** Site-wide settings (from DB) made available to client components. */
const SettingsContext = createContext<Record<string, string>>({});

export function SettingsProvider({
  settings,
  children,
}: {
  settings: Record<string, string>;
  children: React.ReactNode;
}) {
  const value = useMemo(() => settings, [settings]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Record<string, string> {
  return useContext(SettingsContext);
}
