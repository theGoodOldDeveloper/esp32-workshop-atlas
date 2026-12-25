import { ErzekeloLap, erzekeloMeta, erzekeloUtak } from "@/oldalak/erzekelo";

type P = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => erzekeloUtak("en");
export const generateMetadata = (x: P) => erzekeloMeta("en", x);
export default function Oldal(x: P) { return <ErzekeloLap ny="en" params={x.params} />; }
