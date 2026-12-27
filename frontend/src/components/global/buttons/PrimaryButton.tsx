import type { ButtonHTMLAttributes, ReactNode } from "react";
export function PrimaryButton({
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button className="global-button global-button-primary" {...props}>
      {children}
    </button>
  );
}
