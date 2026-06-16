"use client";

import { useEffect } from "react";

/**
 * Catches errors thrown in the root layout itself. Must render its own
 * <html>/<body> and cannot rely on app styles, so it's intentionally inline.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "system-ui, sans-serif",
          background: "#0b1220",
          color: "#e6edf6",
          padding: "1.5rem",
        }}
      >
        <div style={{ textAlign: "center", maxWidth: 440 }}>
          <p style={{ fontSize: 56, fontWeight: 800, color: "#004ac6", margin: 0 }}>500</p>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: "0.5rem 0" }}>Something went wrong</h1>
          <p style={{ color: "#9fb0c3", fontSize: 14 }}>
            A critical error occurred. Please try again.
          </p>
          <button
            onClick={reset}
            style={{
              marginTop: 20,
              background: "#004ac6",
              color: "#fff",
              border: "none",
              borderRadius: 999,
              padding: "12px 28px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
