// Botón de la zona de usuario y buttonClasses() para dar forma de botón a otros elementos.

import type { ButtonHTMLAttributes, ReactNode } from "react";
import IndicadorDeCarga from "./IndicadorDeCarga";

export type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";
export type ButtonSize = "sm" | "md";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingText?: string;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-success-700 text-white border-success-700 hover:bg-success-800",
  secondary: "bg-white text-system-900 border-system-300 hover:border-brand-600",
  danger: "bg-white text-error-700 border-error-700 hover:bg-error-50",
  ghost: "bg-transparent text-system-600 border-transparent hover:text-system-900",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3.5 py-2 text-12 leading-4 max-md:min-h-11",
  md: "min-h-11 px-5 py-2.5 text-sm leading-5",
};

export function buttonClasses(variant: ButtonVariant = "secondary", size: ButtonSize = "md", className = "") {
  return `inline-flex items-center justify-center gap-2 rounded-pill border text-center font-bold transition-[color,background-color,border-color,scale,filter] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-45 disabled:cursor-not-allowed aria-disabled:opacity-45 aria-disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;
}

export default function Button({
  variant = "secondary",
  size = "md",
  className = "",
  loading = false,
  loadingText,
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button className={buttonClasses(variant, size, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <IndicadorDeCarga />}
      {loading && loadingText ? loadingText : children}
    </button>
  );
}
