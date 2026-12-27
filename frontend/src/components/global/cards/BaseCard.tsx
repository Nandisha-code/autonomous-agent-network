import type { ReactNode } from "react";
export function BaseCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={`base-card ${className}`}>{children}</section>;
}
