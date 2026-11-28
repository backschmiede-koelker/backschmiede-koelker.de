"use client";

import type { ReactNode } from "react";
import { signOut } from "next-auth/react";

export function SignOutButton({
  children,
  className,
  title,
}: {
  children: ReactNode;
  className: string;
  title: string;
}) {
  return (
    <button type="button" onClick={() => void signOut({ callbackUrl: "/" })} className={className} title={title}>
      {children}
    </button>
  );
}
