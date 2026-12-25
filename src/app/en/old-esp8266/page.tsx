import { RegiLap, regiMeta } from "@/oldalak/regi-esp8266";

export const metadata = regiMeta("en");
export default function Oldal() { return <RegiLap ny="en" />; }
