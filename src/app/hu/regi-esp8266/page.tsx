import { RegiLap, regiMeta } from "@/oldalak/regi-esp8266";

export const metadata = regiMeta("hu");
export default function Oldal() { return <RegiLap ny="hu" />; }
