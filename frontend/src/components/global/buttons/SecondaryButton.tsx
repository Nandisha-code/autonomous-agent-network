import type { ButtonHTMLAttributes, ReactNode } from "react";
export function SecondaryButton({
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button className="global-button global-button-secondary" {...props}>
      {children}
    </button>
  );
}
