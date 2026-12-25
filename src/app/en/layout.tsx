import { Keret, alapMeta } from "@/komponensek/Keret";

export { viewport } from "@/komponensek/Keret";
export const metadata = alapMeta("en");
export default function Layout({ children }: { children: React.ReactNode }) { return <Keret ny="en">{children}</Keret>; }
