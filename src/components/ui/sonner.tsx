"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      richColors
      closeButton
      toastOptions={{
        style: {
          background: "rgba(12, 18, 30, 0.96)",
          border: "1px solid rgba(255, 255, 255, 0.12)",
          color: "#F8FAFC"
        }
      }}
      {...props}
    />
  );
}
