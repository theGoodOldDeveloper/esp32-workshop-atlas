import Link from "next/link";
import type { ComponentProps } from "react";

/** Belső hivatkozás előtöltés nélkül: egy eszközoldalon 40-nél is több van belőle. */
export const Hiv = (p: ComponentProps<typeof Link>) => <Link prefetch={false} {...p} />;
