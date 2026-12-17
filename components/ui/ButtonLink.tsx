// Enlace con forma de botón. Úsalo en vez de anidar <Button> dentro de <Link>.

import Link from "next/link";
import type { ComponentProps } from "react";
import { buttonClasses, type ButtonVariant, type ButtonSize } from "./Button";

type Props = ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize };

export default function ButtonLink({ variant, size, className, ...rest }: Props) {
  return <Link className={buttonClasses(variant, size, className)} {...rest} />;
}
