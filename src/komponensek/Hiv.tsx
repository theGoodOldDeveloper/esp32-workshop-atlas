import Link from "next/link";
import type { ComponentProps } from "react";
import { ut } from "@/lib/ut";

/** Belső hivatkozás a /hu alá, előtöltés nélkül: egy eszközoldalon 40-nél is több van belőle. */
export const Hiv = ({ href, ...p }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) => <Link prefetch={false} href={ut(href)} {...p} />;
