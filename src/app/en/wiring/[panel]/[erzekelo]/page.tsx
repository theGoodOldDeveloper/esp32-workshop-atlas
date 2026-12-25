import { BekotesLap, bekotesMeta, bekotesUtak } from "@/oldalak/bekotes";

type P = { params: Promise<{ panel: string; erzekelo: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => bekotesUtak("en");
export const generateMetadata = (x: P) => bekotesMeta("en", x);
export default function Oldal(x: P) { return <BekotesLap ny="en" params={x.params} />; }
