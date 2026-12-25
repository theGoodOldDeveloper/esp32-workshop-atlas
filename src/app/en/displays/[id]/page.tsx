import { KijelzoLap, kijelzoMeta, kijelzoUtak } from "@/oldalak/kijelzo";

type P = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => kijelzoUtak("en");
export const generateMetadata = (x: P) => kijelzoMeta("en", x);
export default function Oldal(x: P) { return <KijelzoLap ny="en" params={x.params} />; }
