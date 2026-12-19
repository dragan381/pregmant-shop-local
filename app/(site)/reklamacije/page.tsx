import InfoPageRoute, { infoPageMetadata } from "@/components/pages/InfoPageRoute";

const SLUG = "reklamacije";

export const generateMetadata = () => infoPageMetadata(SLUG);

export default function Page() {
  return <InfoPageRoute slug={SLUG} />;
}
