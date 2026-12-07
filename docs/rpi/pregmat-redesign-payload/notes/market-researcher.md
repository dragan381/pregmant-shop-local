<!-- Raw findings from subagent rpi:market-researcher. Date: 2026-12-05. Saved by the main session. [F] = fact seen on the live page or search result, [J] = judgement, [U] = unknown, [ASSUMPTION] = unverified. -->

# Market research: construction-materials and tools webshops for PREGMAT (Serbia)

Accessed 2026-12-05 unless noted.

Method limits:
- WebFetch returns extracted page text, so the mobile layout, JavaScript behaviour and JSON-LD were not visible.
- Madras product and category pages returned HTTP 429 on every retry.
- Screwfix and Würth DE returned 403. Toolstation was unreachable (ENOTFOUND or 502). Those three are described from search snippets only.
- Checkout flows were not tested on any site.
- No Serbian review-site data could be found for these shops (see the complaints section).

## Summary

- **The Serbian field is thin on exactly what contractors need.** Of the 8 Serbian shops inspected, none showed all of the following on cards or product pages: SKU, unit, packaging, stock status and a "PDV included" statement. Gradim comes closest, but only on the product page. [F] ([Gradim product](https://gradim.rs/proizvod/sika-thermocoat-uni-25kg-6945), [Gradim category](https://gradim.rs/materijali-za-hidroizolacije))
- **PREGMAT's ordering model already exists locally.** Eveta (Subotica) takes the order in the cart, then phones the buyer to confirm the final price and delivery. Jonimpex and Opra use email or request-for-quote. [F] ([Eveta](https://eveta.rs/proizvod/blok-giter-25x19x19/), [Jonimpex](https://jonimpex.rs/shop/gipsani-program/gips-ploce/gips-karton-ploce-rigips-125mm-12m-x-2m/), [Opra](https://opra.rs/))
- **The best patterns come from outside Serbia.** Hornbach.ro shows stock count at the selected store, price "per kg", pallet-quantity volume prices and "all prices include TVA". Merkur.si puts "64 vreč/paleta" in the product title. [F] ([Hornbach product](https://www.hornbach.ro/p/beton-uscat-predozat-baumit-all-in-25-kg-gri/12108674/), [Hornbach category](https://www.hornbach.ro/c/materiale-de-constructii/S14744/f/Tip%20produs=Ciment), [Merkur](https://www.merkur.si/cement-lafarge-klasik-ii-b-s-42-5n-hun-25-kg-64-vrec-paleta/))
- **Most of the chosen design is supported, with two adjustments.** The quantity stepper on the card was not seen on any competitor card, so it is a differentiator. A **brand filter** is missing from the planned filter list, yet Gradim, Hornbach and Prodavnica Alata all have one. [F]
- **There is a new legal factor.** The new Serbian Zakon o zaštiti potrošača (Sl. glasnik RS 35/2026, deferred application) requires clear sale and unit prices and has stricter online-sales rules. This affects the "Akcija / old price" badge and the price-per-unit display. [F] ([Paragraf law text](https://www.paragraf.rs/propisi/zakon-o-zastiti-potrosaca-2026.html), [Paragraf news, 26.04.2026](https://www.paragraf.rs/dnevne-vesti/290426/290426-vest5.html))

## Competitor table

| Product | Type | Target segment | Key features (verified) | Pricing shown | Strengths | Weaknesses | Source |
|---|---|---|---|---|---|---|---|
| **Gradim.rs** (Novi Sad per search listing) | Direct (broad building shop) | Consumers and small trade, nationwide | 15 top-level categories with flyouts. Search needs 3+ characters. Attribute filters (Vrsta, Primena, Proizvođač). Sort by name, price and discount. Pagination (16 pages in one category). Category SEO text. Product page: šifra, "Jedinica mere", pack contents, "Na stanju", "Isporuka 2-5 radnih dana", datasheet PDF. Card, bank-transfer and cash-on-delivery payment. | e.g. Sika ThermoCoat UNI 25 kg: 725 RSD /kom (was 850), "PDV je uračunat u cenu" | Most complete product page found in Serbia. Clear delivery and payment options. Phone "Podrška 062-480-880" with hours. | List cards show no unit or stock. No price per kg or m². No B2B features visible. No grid/list toggle seen. | [home](https://gradim.rs/), [product](https://gradim.rs/proizvod/sika-thermocoat-uni-25kg-6945), [category](https://gradim.rs/materijali-za-hidroizolacije), [payment/delivery](https://gradim.rs/info/nacin-placanja-i-isporuka) |
| **Eveta.rs** (Subotica) | Direct (closest to PREGMAT) | Contractors and homebuilders (rebar, bricks, timber, facade) | 11 categories, 1-2 levels. "Pretraži" search. Cards have "Dodaj u korpu". Product page: "Pakovanje: 160 kom/pal.", šifra, quantity stepper. After purchase the team calls to confirm price and delivery. Viber link. | "66 rsd" (unit not stated). Ranges for variants (23 to 36 rsd). "Cene su podložne promenama". | Same confirm-by-phone model. Diacritics-insensitive search (tested). Brand strip and references. | No stock indicator. No filters. No PDV wording. Price unit unclear. Rotating hero banners. | [home](https://eveta.rs/), [product](https://eveta.rs/proizvod/blok-giter-25x19x19/), [category](https://eveta.rs/kategorija/armatura/) |
| **Jonimpex.rs** (Smederevo) | Direct | Contractors and consumers, local delivery | About 20 categories, up to 5 levels deep. "Zahtev za ponudu" (mailto). Product page: "940 RSD /tabla", šifra, quantity field, "Dodaj u korpu" plus "Zatražite ponudu". Free delivery in the Smederevo area. Orders by phone or email. AKCIJA, NAJPRODAVANIJE and NOVO tags. | "940 RSD /tabla" (Rigips 12.5 mm 1.2×2 m), no PDV wording | Unit stated in the price. Quote fallback. Declaration and spec tabs. Services section (container rental, machinery work). | Delivery limited to Smederevo area. Very heavy pages (more than 200K characters of text). No stock label in the product-page text. Some search-snippet prices may be stale. | [home](https://jonimpex.rs/), [product](https://jonimpex.rs/shop/gipsani-program/gips-ploce/gips-karton-ploce-rigips-125mm-12m-x-2m/), [search snippets](https://jonimpex.rs/kategorija-proizvoda/gipsani-program/gips-ploce/) |
| **Madras.rs** (Belgrade) | Direct | Builders and tradespeople in Belgrade, plus a B2B portal | 9 top-level categories (building materials, electrical, bathroom, plumbing, tools, fasteners, PPE, brands, Akcije). Separate **B2B portal** (b2b.madras.rs). Akcije and Outlet. Policy pages. | Sika Ceram 220 25 kg: 1,345 RSD (was 1,550) per search snippet, with the product consumption given | Only Serbian site found with a B2B portal. Fasteners and PPE categories. Wide brand range. | Free-delivery threshold differs by page (10k, 15k, 20k, 30k RSD, or by distance). Prices differ between page types (per search summary). No search box visible in extracted text [U]. Card and product detail not verified (HTTP 429). | [home](https://madras.rs/), [Sika product](https://madras.rs/products/sika-ceram-220-lep-za-keram-25kg), [B2B](https://b2b.madras.rs) |
| **Plana Promet** | Direct | General building, painting and tools | Phone "069/644-494" in the header. Search. 18+ categories, 2-3 levels. Cards show **"Na stanju"** with a "Dostupnost" link. "Prijava reklamacija", "Podaci o firmi", "Reference". 10% off the first order. | Old and new price on promo cards | Phone and stock label on the card. Complaint and company pages. | No SKU, unit or PDV on cards. B2B not visible. | [home](https://planapromet.rs/) |
| **Prodavnica Alata** | Direct (tools) | Pros and hobby users | About 19 categories. Cards show a discount badge, brand and price, with "U korpu" or **"Za poručivanje"**. Filters: Kategorije, Brend, Cena. 5,171 items in Akcije (216 pages). Free delivery over 15,000 RSD. Delivery time shown per product. | Regular and promo prices | Brand and price filters. Buying guides. Trust badges (eTrustmark). | Phone only in the footer. No SKU, unit or stock on cards. No B2B. | [home](https://www.prodavnicaalata.rs), [akcije](https://www.prodavnicaalata.rs/akcije) |
| **Jugosistem WebShop** | Direct (bulk materials) | Builders, South Serbia | Categories: Cement, Zidni blokovi (Ytong, Silka and others), Termoizolacija, Armatura. Filters: **Cena min/max** and **Dostupnost** (Na zalihama / Nije na zalihama / Na sniženju). 5 sort options. **Grid 2-6 columns plus List**, 20/24/36/all per page. | "2.600,00 din sa PDV-om" | Closest to the planned filter and view set. Cement and blocks present. | Unit only inside the product name (e.g. "/M3"). No SKU or stock on card. Untranslated English UI strings ("Quick View", "View as"). Multi-vendor registration form ("Shop Name") that makes no sense for buyers. | [materijali](https://www.jugosistem.rs/materijali/) |
| **Opra.rs** | Direct (wholesale, pallets) | Contractors buying rough materials | Categories with counts (OSB, bricks and blocks, cement, rebar). Price **per paleta**. "ZATRAŽI PONUDU" (request-for-quote cart). "Brza isporuka", factory to site. | e.g. "173,298.00 rsd" per pallet (Blažujka 20 mm) | Pallet-based price. Request-for-quote model. | No PDV or stock shown. No phone in the header. Price format "6,992.00" is not Serbian style. | [home](https://opra.rs/) |
| **Super Alati** | Indirect (tools) | Tool buyers | Category tree with product counts. Cart total shown with discount. | not public in the text read | Large tool range | Some categories show "(0)", and one an implausible count (19603). Data hygiene. Phone and search not seen. | [home](https://www.superalati.rs) |
| **Hornbach.ro** (Romania, EU reference) | International reference | DIY and pros ("Servicii PROFI") | Store selector. Filters: Disponibilitate, Preţ, Marcă, Tip produs. 7 sort options. Per-store stock count and aisle. Volume price. Click-and-collect in about 2 hours. Spec table. | e.g. 24,50 lei /sac, 23,80 at 54 bags, "Toate prețurile conțin TVA" | Per-kg price comparison on cards. Stock at the chosen store. Pallet-count tiers. | Some cement is "Nu poate fi comandat online" (reserve only). No view toggle seen. No add-to-cart in extracted category text. | [category](https://www.hornbach.ro/c/materiale-de-constructii/S14744/f/Tip%20produs=Ciment), [product](https://www.hornbach.ro/p/beton-uscat-predozat-baumit-all-in-25-kg-gri/12108674/), [home](https://www.hornbach.ro/) |
| **Merkur.si** (Slovenia, ex-YU reference) | International reference | Consumers and companies | SKU. Pack and pallet count in the title. "Preveri zalogo v najbližjem centru". Click-and-collect (25 points). **B2B link in header**, "Prodaja podjetjem", MerkurPartner portal. Safety data sheet download. | Cement 25 kg: 4,99 € regular, 2,50 € promo (to 31.12.2026, B2C only) | Visible B2B path. SDS download. | Loyalty price is B2C-only. No DDV wording seen. | [product](https://www.merkur.si/cement-lafarge-klasik-ii-b-s-42-5n-hun-25-kg-64-vrec-paleta/) |
| **Toolstation** (UK) | International reference (snippets only) | Trades | Stock by chosen store or delivery. Click-and-collect in about 5 minutes. Trade Club Credit Account (up to 60 days). Prices shown ex-VAT with VAT beside. Pack prices with per-unit price. schema.org availability in markup. | n/a | Live stock and account model | Trustpilot complaints about "in stock" accuracy and late delivery (see below) | [help](https://www.toolstation.com/help-and-advice/buying-from-us) (search snippet), [Trustpilot](https://uk.trustpilot.com/review/www.toolstation.com?page=7) |
| **Screwfix** (UK) | International reference (snippets only) | Trades | Check stock in the local store, pay online, collect in as little as 1 minute. Trade credit account works online, by phone and at counters. | n/a | Collect-today clarity | Site not fetchable (403) | [search results](https://www.screwfix.com/help/clickandcollect) |

Not found, so not included:
- A Bauhaus Serbia webshop: bauhaus.rs redirects to the corporate bauhaus.info. [F] (observed 2026-12-05)
- A Hornbach Serbia shop. [U]
- Leroy Merlin .rs: ENOTFOUND.
- Any Bosnian or Montenegrin construction webshop worth benchmarking. Only OLX.ba seller shops (for example MMD Prom, prices in KM including PDV, nationwide courier, per a search snippet) and Glovo listings turned up. [F] ([MMD Prom](https://olx.ba/shops/MMD_Prom/onama))
- Croatia: only Mall.hr (a consumer marketplace) and a wholesale-registration form from Alles d.o.o. asking for OIB, company, address and phone. It describes no terms. [F] ([form](https://form.jotform.com/202543339222347))

Regional coverage outside Serbia is therefore weak. Slovenia and Romania were used as proxies.

## Feature matrix (rows = sites)

Y = seen. n = not seen in the pages that could be read. ? = not verifiable.

| Site | Phone in header | Search | Diacritics-insensitive | Category depth | SKU | Unit/pack | Price per unit | PDV stated | Stock label | Quick add on card | Qty stepper | Filters | Grid/list | RFQ / phone order | B2B / PIB / predračun | Delivery info |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Gradim | Y (062-480-880) | Y, min 3 chars | ? | 2 | Y (product page) | Y (product page) | "/kom", not per kg | Y "PDV je uračunat" | Y "Na stanju" (product page) | n | ? | Vrsta, Primena, Proizvođač | n | n | n | Y, "Gradim Express", "Lično preuzimanje" |
| Eveta | Y (+ Viber) | Y | **Y (tested)** | 1-2 | Y (product page) | Y "160 kom/pal." | Unit unstated | n | n | Y | Y (product page) | n | n | Y (phone confirm) | n | Y (after confirmation) |
| Jonimpex | Y | ? | ? | up to 5 | Y | Y ("/tabla") | Y per unit | n | label unclear | ? | Y (product page) | ? | ? | Y ("Zatražite ponudu") | n (quote only) | Y (local area only) |
| Madras | Y | not seen | ? | 2-3 | article code Y | in name | ? | ? | ? | ? | ? | ? | ? | ? | **B2B portal** | Y (inconsistent) |
| Plana Promet | Y (069/644-494) | Y | ? | 2-3 | n | n | n | n | **Y "Na stanju"** | ? | ? | ? | ? | n | n | Y (link) |
| Prodavnica Alata | footer only | not seen | ? | 2 | n (in name) | in name | n | n | n; "Za poručivanje" | Y "U korpu" | n | Kategorije, Brend, Cena | n | Y ("Za poručivanje") | n | Y, free over 15,000 RSD |
| Jugosistem | Y (018 550 911) | ? | ? | 3 | n | in name | n | **Y "sa PDV-om"** | filter only | Y "Kupi odmah" | ? | **Cena, Dostupnost** | **Y** | n ("besplatna kalkulacija") | n | vague |
| Opra | n | Y | ? | 2 | n | **per paleta** | per pallet | n | n | RFQ | ? | n | n | **Y (RFQ)** | n | Y ("Brza isporuka") |
| Hornbach.ro | store | Y | ? | many | Y | Y | **Y "per kg"** | **Y** | **Y, count per store** | ? | Y "Cantitate (sac)" | **Y (6 filters)** | n | n/a | "Servicii PROFI" | Y |
| Merkur.si | ? | ? | ? | many | Y | Y (pallet in title) | "/ kos" | n | check-store link | ? | ? | ? | ? | n/a | **Y (B2B link, partner portal)** | Y |

## Per-site notes (what stands out)

- **Gradim:** Product-page quality is the benchmark. List cards are weak: image, brand, name (pack size inside the name), old and new price only. Delivery and payment are explicit: courier, Gradim Express or pickup, with card, transfer or cash on delivery. Bank-transfer orders are cancelled after 7 days without payment. [F] ([payment/delivery](https://gradim.rs/info/nacin-placanja-i-isporuka))
- **Eveta:** The only verified site that combines SKU, "kom/pal." packaging, a quantity stepper and the confirm-by-phone message. Its weakness is the unstated price unit: "66 rsd" does not say whether that is per piece or per pallet. A contractor could misread it. [F]
- **Jonimpex:** The unit sits in the price ("/tabla"). Delivery is stated as Smederevo area only, which is an honest statement of scope. Plain product text is buried under a very large repeated menu. [F]
- **Madras:** The only B2B portal found. Its free-delivery rules vary by page. [F] ([Madras search results](https://madras.rs/collections/akcije))
- **Jugosistem:** It has the exact filter set planned (availability, price, sort) plus grid and list. The English leftovers suggest an unlocalised theme. [F]
- **Opra:** Pallet-based pricing with a quote cart. The clearest example of a non-checkout flow.
- **Hornbach.ro:** The pro reference. Stock count per store, a price per kg on the card, and a volume price tied to pallet size (54 bags at 23,80 vs 24,50, about 2.9% off). It also labels items that cannot be ordered online but can be reserved. [F]
- **Toolstation and Screwfix:** Their main idea is live stock tied to a chosen store. Toolstation reviewers still complain that "in stock" is not always true (below). [F] (snippets)

## Common patterns contractors clearly expect

Evidence base: competitor behaviour, plus [J] on audience expectations. No direct contractor user research was found.

| Pattern | Evidence | Status |
|---|---|---|
| Category tree plus search plus a visible phone | Present on nearly all Serbian sites (Plana, Gradim, Eveta, Jonimpex) | Table stakes |
| Product page with šifra, unit and pack | Gradim, Eveta, Jonimpex, Hornbach, Merkur | Table stakes (but missing on cards almost everywhere) |
| Old price and discount badge | Gradim, Plana, Prodavnica Alata, Madras | Table stakes |
| Akcije section and brand promos | Nearly all | Table stakes |
| Delivery and payment page | Gradim, Madras, Jonimpex, Plana | Table stakes, but quality varies |
| Complaint and company-data pages | Plana ("Prijava reklamacija", "Podaci o firmi"), Madras policy links | Table stakes (also legal) |
| Pallet or pack-quantity information | Eveta, Opra, Merkur, Hornbach | Differentiator in Serbia |
| Per-unit (kg or m²) price comparison | Hornbach only | Differentiator |
| Stock status | Gradim (product page), Plana (card), Jugosistem (filter), Hornbach (count) | Differentiator (inconsistent in Serbia) |
| Volume or pallet price tiers | Hornbach | Differentiator |
| Quote fallback for items without a price | Jonimpex, Opra, Prodavnica Alata | Common pattern |
| B2B portal or credit account | Madras, Merkur, Toolstation, Screwfix | Differentiator (not at the small-supplier level) |
| Datasheets (PDF) | Gradim ("Tehnički list"), Merkur (safety data sheet) | Valued for materials |
| Quantity stepper on the list card | Not seen on any competitor card | Differentiator |

## Recurring user complaints

Reviews for the Serbian shops could not be found (the search for Gradim returned nothing relevant). **[U]** Only international evidence exists:

- Stock shown as available online but not ready, or the wrong size, and late next-day delivery. Seen in Toolstation. [Trustpilot UK](https://uk.trustpilot.com/review/www.toolstation.com?page=7) (search snippets; the review count shown, about 557K, looks unreliable [U]).
- Slow or unanswered customer service. Seen in Toolstation. [Trustpilot UK](https://uk.trustpilot.com/review/www.toolstation.com?page=4)

Observed defects on Serbian sites (the agent's inspection, not user reviews):
- Inconsistent delivery thresholds (Madras).
- Missing price unit (Eveta).
- Untranslated English strings (Jugosistem).
- Odd category counts (Super Alati).

## Pricing, stock and delivery conventions in Serbia

**Facts**
- **Consumer prices must include taxes.** The 2026 consumer law, Čl. 6 st. 1, says the trader must show the sale price and unit price clearly. Čl. 19 st. 3 tač. 3 says the price includes taxes and other charges. [Paragraf law text](https://www.paragraf.rs/propisi/zakon-o-zastiti-potrosaca-2026.html) (the text read was truncated; the application date is not visible).
- **Observed wording:** Gradim "PDV je uračunat u cenu". Jugosistem "din sa PDV-om". Eveta, Opra, Jonimpex and Plana show no PDV statement on the pages read.
- **PDV rate:** 20% general and 10% reduced per secondary sources. The VAT law was amended in December 2025 (applying from 1 April 2026) and again in August 2026. It could not be confirmed whether rates changed. [KPMG](https://kpmg.com/rs/sr/insights/tax-alerts/2025/12/usvojene-su-izmene-i-dopune-zakona-o-pdv.html), [KPMG 2026-09](https://kpmg.com/rs/sr/analize-i-istrazivanja/poreske-vesti/2026/09/usvojene-su-izmene-i-dopune-zakona-o-porezu-na-dodatu-vrednost.html).
- **Older conventions, flagged as older than 18 months:** a 2023 Makita promo PDF said "sa PDV-om", and a 2023 Bosch Professional PDF gave recommended prices "bez PDV-a" (search snippets). Check VAT wording per brand. [search results](https://www.eponuda.com/oscilirajuc-i-alati-rezaci-brusilice-cene)
- **"On request" labels:** "Za poručivanje" (Prodavnica Alata), "Zatražite ponudu" (Jonimpex), "ZATRAŽI PONUDU" (Opra).
- **Stock labels:** "Na stanju" (Gradim, Plana), "Na zalihama / Nije na zalihama" (Jugosistem filter).
- **Delivery time:** Gradim "Isporuka 2-5 radnih dana". Madras 3-7 working days (search summary). Hornbach 2-4 days.
- **Free-delivery thresholds:** Prodavnica Alata 15,000 RSD. Madras 30,000 RSD, with other pages showing 10,000 to 20,000 depending on distance.
- **Discount reference price:** a parliamentary proposal (1266/26) would define the previous price as the lowest price in the prior 30 days. It could not be confirmed that this is in the adopted text. [U] [parliament doc](https://www.parlament.gov.rs/upload/archive/files/lat/pdf/predlozi_zakona/14_saziv/1266-26%20-%20Lat..pdf)
- **Other law points:** 14-day withdrawal for distance contracts (Čl. 29). Online sellers must publish PIB and matični broj (secondary source, not verified in the statute). [Paragraf](https://www.paragraf.rs/propisi/zakon-o-zastiti-potrosaca-2026.html)

**Judgement**
- The B2B convention of showing prices ex-PDV exists in tool-brand price lists. With mixed customers, a single clear "cena sa PDV-om" label is safest.
- "Na stanju / Poručivanje / Nema na stanju" matches the convention already in use. A third state ("Na poručivanje", 2-5 days) is common for materials delivered from the supplier.

## Design decisions: supported or contradicted

| Chosen decision | Verdict | Evidence |
|---|---|---|
| Quick-add on cards | Supported | Eveta, Prodavnica Alata, Jugosistem all have it |
| **Quantity stepper on cards** | Differentiator | Not seen on any competitor card; Eveta has it on the product page only |
| Grid/list toggle | Weakly supported | Only Jugosistem among those verified. It costs little but is not expected [J] |
| No auto carousels | Neutral | Eveta uses rotating hero banners. No data that carousels harm conversion. Decision is the developer's |
| Filters: availability, price, sort | Supported | Jugosistem, Hornbach |
| **Brand filter** | **Missing from the planned list** | Gradim "Proizvođač", Hornbach "Marcă", Prodavnica Alata "Brend". Contractors buy by brand (Sika, Knauf, Ceresit) [J] |
| Diacritics-insensitive search | Supported | Eveta passes ("saht" and "šaht" return the same item). Gradim's 3-character minimum blocks queries like "M8" [J] |
| Trust bar | Supported | Eveta, Madras banner, Gradim and Prodavnica Alata badges |
| Editable promo banner, hidden when empty | Supported | Akcije and banners everywhere |
| Phone and click-to-call prominent | Supported | Plana, Gradim, Eveta (+ Viber); Prodavnica Alata hides it in the footer |
| Category and product pages, breadcrumbs, SEO text | Supported | Gradim has all three; Eveta and Hornbach have breadcrumbs |
| Product structured data | [U] | JSON-LD not visible; Toolstation reportedly exposes schema.org availability |
| Deep mega-menu | Not needed | Jonimpex's 5 levels is a counter-example (heavy pages) [J] |

## Gaps and opportunities

1. **Unit and packaging visible on the card, not only on the product page.** Most Serbian sites hide it or bury it in the product name. **Implication for PREGMAT:** make unit, pack and "kom/pal." first-class fields and show them on cards. Avoid Eveta's ambiguous "66 rsd".
2. **Stock status.** Missing or inconsistent. **Implication:** use three labels plus a delivery-time hint. Keep it honest, because stock mistakes cost trust (Toolstation reviews).
3. **PDV and delivery terms stated clearly.** Few sites say it. **Implication:** one sentence on every product page and the info pages ("cena sa PDV-om", "dostava: ...").
4. **No B2B path at small suppliers.** Only Madras links a portal; Merkur shows one. **Implication:** a "Poručujem kao firmu" checkbox with PIB and a note that a predračun is possible is cheap and uncommon. No checkout was tested, so whether others collect PIB is [U].
5. **Search.** 3-character minimums and unknown diacritics handling. **Implication:** searching by šifra, by brand and without diacritics should work from day one.
6. **Contact.** Phone is hidden in places. **Implication:** keep the call button and a Viber or WhatsApp link (Eveta offers Viber).
7. **Price per kg or m² or volume tiers.** Only Hornbach. **Implication:** possible later, and it needs fields that support it. This fits the "price tiers later" plan.
8. **Mobile and performance.** [U], because the PageSpeed API returned 429 and mobile could not be tested. Jonimpex's very large pages hint at heavy mobile loads [ASSUMPTION]. **Implication:** run Lighthouse on Gradim, Madras and Eveta before design lock to set a bar to beat.

## Prioritised list for PREGMAT

**Must**
- Product page with šifra, unit, pack, price per unit with "PDV uračunat", stock label. (Gradim, Hornbach, Eveta; consumer law Čl. 6 and 19)
- Header phone with `tel:` link, plus company data, delivery, complaints and privacy pages. (Plana, Gradim; consumer law)
- Search that ignores diacritics and works on šifra, with no 3-character minimum. (Eveta works; Gradim's limit is a counter-example)
- Filters: availability, price, sort, **brand**. (Jugosistem, Hornbach, Gradim)
- Cart and order with an explicit "kontaktiraćemo vas da potvrdimo cenu i isporuku" message. (Eveta)
- Breadcrumbs plus unique titles on category and product pages. (Gradim, Eveta, Hornbach)
- Honest delivery/pickup copy with area and a threshold stated once. (Madras inconsistency is the counter-example)

**Should**
- Quantity stepper plus quick-add on cards. (Differentiator, none verified)
- Pallet or pack quantity hint ("160 kom/pal."). (Eveta, Merkur, Hornbach)
- "Zatražite ponudu" fallback for items without a price. (Jonimpex, Opra, Prodavnica Alata)
- Optional company fields (Firma, PIB) behind the checkbox. (No Serbian competitor seen; Madras and Merkur have portals)
- Related products and datasheet PDF upload. (Gradim, Jonimpex, Merkur)
- Akcija badge with old price, with the reference-price rule checked against the final law text. (Gradim, Plana)
- Unit price shown wherever the pack is not 1 unit. (Law Čl. 6)

**Could**
- Grid/list toggle. (Jugosistem only)
- Viber or WhatsApp link. (Eveta)
- Price per kg or m² on cards. (Hornbach)
- Volume price tiers. (Hornbach; design the model so it stays possible)
- Delivery-time hint per product ("2-5 radnih dana"). (Gradim)
- Customer accounts and a credit or invoicing path. (Madras, Merkur, Toolstation, Screwfix; out of scope for 1 month)

## Risks (market)

- **Incumbents outscale PREGMAT on range.** Gradim claims more than 80,000 items (per its search listing, [U] for the current number). A shop with 200 to 2,000 items must win on local relationship, speed and clarity, not breadth. [J]
- **Price-comparison aggregators and classifieds already rank for these products** (eponuda, halooglasi). [F] [eponuda](https://www.eponuda.com/molersko-gradjevinska-oprema-i-pribor-cene/sika-ceram-111-lepak-za-keramicke-plocice-25kg-cena-36234607)
- **Legal change.** The 2026 consumer law applies in a deferred way. Re-check before launch: price display, promo reference prices, online-sales information. [F]
- **VAT wording and rate.** Do not hard-code 20%; the law was amended twice in 12 months and the current rates could not be confirmed. [F]
- **Stale prices and stock** are the likely failure mode with a non-technical owner editing 200 to 2,000 products. Competitors show the same symptoms (Madras inconsistency, Jonimpex stale snapshots). [J] A bulk CSV import and a visible "last updated" date would reduce this. [J]
- **Evidence gaps.** No Serbian review data, no mobile testing, no checkout testing, no JSON-LD inspection, and thin coverage of Bosnia, Montenegro and Croatia.

## Sources

1. Gradim home — https://gradim.rs/ (2026-12-05)
2. Gradim product (Sika ThermoCoat UNI) — https://gradim.rs/proizvod/sika-thermocoat-uni-25kg-6945 (2026-12-05)
3. Gradim category (hidroizolacije) — https://gradim.rs/materijali-za-hidroizolacije (2026-12-05)
4. Gradim payment and delivery — https://gradim.rs/info/nacin-placanja-i-isporuka (2026-12-05, via search result)
5. Eveta home — https://eveta.rs/ (2026-12-05)
6. Eveta product — https://eveta.rs/proizvod/blok-giter-25x19x19/ (2026-12-05)
7. Eveta category — https://eveta.rs/kategorija/armatura/ (2026-12-05)
8. Eveta diacritics test, "saht" — https://eveta.rs/?s=saht&post_type=product (2026-12-05)
9. Eveta diacritics test, "šaht" — https://eveta.rs/?s=%C5%A1aht&post_type=product (2026-12-05)
10. Jonimpex home — https://jonimpex.rs/ (2026-12-05)
11. Jonimpex product — https://jonimpex.rs/shop/gipsani-program/gips-ploce/gips-karton-ploce-rigips-125mm-12m-x-2m/ (2026-12-05)
12. Madras home — https://madras.rs/ (2026-12-05)
13. Madras Sika Ceram 220 (search snippet only) — https://madras.rs/products/sika-ceram-220-lep-za-keram-25kg (2026-12-05)
14. Madras B2B portal (title only) — https://b2b.madras.rs (2026-12-05)
15. Plana Promet — https://planapromet.rs/ (2026-12-05)
16. Prodavnica Alata — https://www.prodavnicaalata.rs and https://www.prodavnicaalata.rs/akcije (2026-12-05)
17. Super Alati — https://www.superalati.rs (2026-12-05)
18. Jugosistem WebShop — https://www.jugosistem.rs/materijali/ (2026-12-05)
19. Opra — https://opra.rs/ (2026-12-05)
20. Hornbach.ro product — https://www.hornbach.ro/p/beton-uscat-predozat-baumit-all-in-25-kg-gri/12108674/ (2026-12-05)
21. Hornbach.ro category — https://www.hornbach.ro/c/materiale-de-constructii/S14744/f/Tip%20produs=Ciment (2026-12-05)
22. Hornbach.ro home — https://www.hornbach.ro/ (2026-12-05)
23. Merkur.si cement page — https://www.merkur.si/cement-lafarge-klasik-ii-b-s-42-5n-hun-25-kg-64-vrec-paleta/ (2026-12-05)
24. Toolstation help (snippet) — https://www.toolstation.com/help-and-advice/buying-from-us (2026-12-05; site not fetchable)
25. Toolstation B2B brochure (AW24, July 2024; older than 18 months, content unreadable) — https://cdn.aws.toolstation.com/items/manual/Toolstation_B2B_Account_Management_AW24.pdf
26. Toolstation Trustpilot — https://uk.trustpilot.com/review/www.toolstation.com?page=7 (2026-12-05, search snippet)
27. Screwfix click and collect (snippet, 403 on fetch) — https://www.screwfix.com/help/clickandcollect (2026-12-05)
28. Würth Germany eshop (snippet, 403 on fetch) — https://eshop.wuerth.de/en/US/EUR (2026-12-05)
29. Alles d.o.o. wholesale registration form (Croatia) — https://form.jotform.com/202543339222347 (2026-12-05)
30. MMD Prom, OLX.ba shop (snippet) — https://olx.ba/shops/MMD_Prom/onama (2026-12-05)
31. Zakon o zaštiti potrošača 2026 (Paragraf) — https://www.paragraf.rs/propisi/zakon-o-zastiti-potrosaca-2026.html (2026-12-05)
32. Paragraf news on the new trade laws (26.04.2026) — https://www.paragraf.rs/dnevne-vesti/290426/290426-vest5.html (2026-12-05)
33. Parliament proposal 1266/26 (30-day previous price, proposal only) — https://www.parlament.gov.rs/upload/archive/files/lat/pdf/predlozi_zakona/14_saziv/1266-26%20-%20Lat..pdf (2026-12-05, search snippet)
34. KPMG on the VAT law amendments (Dec 2025) — https://kpmg.com/rs/sr/insights/tax-alerts/2025/12/usvojene-su-izmene-i-dopune-zakona-o-pdv.html (2026-12-05)
35. KPMG VAT amendments (Sept 2026) — https://kpmg.com/rs/sr/analize-i-istrazivanja/poreske-vesti/2026/09/usvojene-su-izmene-i-dopune-zakona-o-porezu-na-dodatu-vrednost.html (2026-12-05)
36. eponuda price-comparison listing (Makita PDF, May 2023 and Bosch PDF, 2023; both older than 18 months) — https://www.eponuda.com/oscilirajuc-i-alati-rezaci-brusilice-cene (2026-12-05)
37. bauhaus.rs, redirect to https://www.bauhaus.info/ (2026-12-05, no Serbian webshop found)
