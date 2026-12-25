import { BekotesLap, bekotesMeta, bekotesUtak } from "@/oldalak/bekotes";

type P = { params: Promise<{ panel: string; erzekelo: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => bekotesUtak("hu");
export const generateMetadata = (x: P) => bekotesMeta("hu", x);
export default function Oldal(x: P) { return <BekotesLap ny="hu" params={x.params} />; }
