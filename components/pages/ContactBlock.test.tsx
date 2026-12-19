import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ContactBlock from "./ContactBlock";

const settings = {
  shopAddress: "Industrijska 5, Beograd",
  phone: "+381 11 000 0000",
  email: "info@example.com",
  workingHours: "Pon–pet 7–17",
  mapUrl: "",
  mapEmbedUrl: "https://www.google.com/maps/embed?pb=1",
};

describe("ContactBlock (FR-068)", () => {
  it("shows address, call and mail links, hours, the maps link and the map behind a button", () => {
    const html = renderToStaticMarkup(<ContactBlock settings={settings} />);
    expect(html).toContain("Industrijska 5, Beograd");
    expect(html).toContain('href="tel:+381110000000"');
    expect(html).toContain('href="mailto:info@example.com"');
    expect(html).toContain("Pon–pet 7–17");
    expect(html).toContain("Otvori u Google mapama");
    expect(html).toContain("Prikaži mapu");
    // Server HTML holds no iframe: nothing is requested from Google before the click (NFR-013).
    expect(html).not.toContain("<iframe");
  });

  it("uses the share link when it is a Google Maps link", () => {
    const html = renderToStaticMarkup(<ContactBlock settings={{ ...settings, mapUrl: "https://maps.app.goo.gl/AbC" }} />);
    expect(html).toContain('href="https://maps.app.goo.gl/AbC"');
  });

  it("hides the map without a valid embed, and the call controls without a callable number", () => {
    const html = renderToStaticMarkup(
      <ContactBlock settings={{ ...settings, phone: "nema", email: " ", mapEmbedUrl: "https://evil.example/maps/embed?pb=1" }} />,
    );
    expect(html).not.toContain("Prikaži mapu");
    expect(html).not.toContain("tel:");
    expect(html).not.toContain("Pozovite");
    expect(html).not.toContain("mailto:");
  });
});
