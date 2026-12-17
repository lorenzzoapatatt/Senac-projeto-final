"use client";

import { useClerk } from "@clerk/nextjs";

export function SettingsButton() {
  const clerk = useClerk();

  return (
    <button
      type="button"
      className="dashboard-settings"
      aria-haspopup="dialog"
      disabled={!clerk.loaded}
      onClick={() => clerk.openUserProfile()}
    >
      Configurações
    </button>
  );
}
