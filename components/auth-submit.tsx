"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

export function AuthSubmit({ label, pendingLabel, className, icon }: {
  label: string;
  pendingLabel: string;
  className: string;
  icon?: ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`focus-ring ${className}`}>
      {icon}
      {pending ? pendingLabel : label}
    </button>
  );
}
