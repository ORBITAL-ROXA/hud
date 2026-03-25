import React from "react";
import { twMerge } from "tailwind-merge";

interface ButtonContainedProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export const ButtonContained = ({
  children,
  className,
  ...rest
}: ButtonContainedProps) => {
  return (
    <button
      {...rest}
      className={twMerge(
        "noDrag flex items-center justify-center rounded bg-primary px-5 py-1.5 font-heading text-xs font-semibold uppercase tracking-wider text-button-text shadow-glow-purple transition-colors hover:bg-primary-dark",
        className,
      )}
    >
      {children}
    </button>
  );
};
