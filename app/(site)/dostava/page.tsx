import InfoPageRoute, { infoPageMetadata } from "@/components/pages/InfoPageRoute";

const SLUG = "dostava";

export const generateMetadata = () => infoPageMetadata(SLUG);

export default function Page() {
  return <InfoPageRoute slug={SLUG} />;
}
