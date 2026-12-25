import { PanelLap, panelMeta, panelUtak } from "@/oldalak/panel";

type P = { params: Promise<{ id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => panelUtak("hu");
export const generateMetadata = (x: P) => panelMeta("hu", x);
export default function Oldal(x: P) { return <PanelLap ny="hu" params={x.params} />; }
