import { ErzekeloLap, erzekeloMeta, erzekeloUtak } from "@/oldalak/erzekelo";

type P = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => erzekeloUtak("hu");
export const generateMetadata = (x: P) => erzekeloMeta("hu", x);
export default function Oldal(x: P) { return <ErzekeloLap ny="hu" params={x.params} />; }
