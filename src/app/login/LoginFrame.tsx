import type { ReactNode } from "react";
import { Suspense } from "react";
import styles from "./login.module.css";

export const loginAppearance = {
  variables: {
    colorPrimary: "#31527b",
    colorForeground: "#172b46",
    fontFamily: "Arial, sans-serif",
    borderRadius: "8px",
  },
  elements: {
    rootBox: { width: "100%" },
    cardBox: { width: "100%", boxShadow: "none" },
    card: { paddingInline: 0 },
  },
};

export default function LoginFrame({ children }: { children: ReactNode }) {
  return (
    <main className={styles.container}>
      <section className={styles.card}>
        <div className={styles.brand}>
          <div className={styles.logo}>
            <svg
              width="34"
              height="34"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <path d="M8 21h8M12 17v4" />
            </svg>
          </div>

          <h1>PROGRAMA</h1>
        </div>
        <Suspense>{children}</Suspense>
      </section>
    </main>
  );
}
