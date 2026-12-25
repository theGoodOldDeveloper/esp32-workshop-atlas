import { PanelLap, panelMeta, panelUtak } from "@/oldalak/panel";

type P = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => panelUtak("en");
export const generateMetadata = (x: P) => panelMeta("en", x);
export default function Oldal(x: P) { return <PanelLap ny="en" params={x.params} />; }
