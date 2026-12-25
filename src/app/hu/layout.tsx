import { Keret, alapMeta } from "@/komponensek/Keret";

export { viewport } from "@/komponensek/Keret";
export const metadata = alapMeta("hu");
export default function Layout({ children }: { children: React.ReactNode }) { return <Keret ny="hu">{children}</Keret>; }
