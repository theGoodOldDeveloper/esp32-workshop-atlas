import { KijelzoLap, kijelzoMeta, kijelzoUtak } from "@/oldalak/kijelzo";

type P = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => kijelzoUtak("hu");
export const generateMetadata = (x: P) => kijelzoMeta("hu", x);
export default function Oldal(x: P) { return <KijelzoLap ny="hu" params={x.params} />; }
