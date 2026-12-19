import ContactBlock from "@/components/pages/ContactBlock";
import InfoPageRoute, { infoPageMetadata } from "@/components/pages/InfoPageRoute";
import { getSiteSettings } from "@/services/settingsService";

const SLUG = "kontakt";

export const generateMetadata = () => infoPageMetadata(SLUG);

/** `/kontakt`: the contact data from the site settings above the page text (FR-068). */
export default async function ContactPage() {
  const settings = await getSiteSettings();
  return <InfoPageRoute slug={SLUG} before={<ContactBlock settings={settings} />} />;
}
