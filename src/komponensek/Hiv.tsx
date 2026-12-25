import Link from "next/link";
import type { ComponentProps } from "react";
import { ut, type Nyelv } from "@/lib/ut";

/** Belső hivatkozás a nyelv alá, előtöltés nélkül: egy eszközoldalon 40-nél is több van belőle. */
export const Hiv = ({ ny, href, ...p }: Omit<ComponentProps<typeof Link>, "href"> & { ny: Nyelv; href: string }) => <Link prefetch={false} href={ut(ny, href)} {...p} />;
