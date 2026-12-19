import InfoPageRoute, { infoPageMetadata } from "@/components/pages/InfoPageRoute";

const SLUG = "uslovi-kupovine";

export const generateMetadata = () => infoPageMetadata(SLUG);

export default function Page() {
  return <InfoPageRoute slug={SLUG} />;
}
