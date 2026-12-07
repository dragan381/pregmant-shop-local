<!-- Raw findings from subagent rpi:domain-researcher. Date: 2026-12-05. Saved by the main session. F = fact with a source, J = judgement, U = unknown or unverified. -->

# Domain research: PREGMAT, a webshop for construction materials and tools in Serbia (order by email, no online payment)

## Key findings (most important first)

1. **Serbia has a new consumer protection law.** The new Zakon o zaštiti potrošača (ZZP) is published in Sl. glasnik RS 35/2026. It came into force on 1 May 2026, and most of it applies from 1 or 2 August 2026 (sources disagree on the exact day). Articles 4 and 6 have applied since 1 May 2026. It replaces the 2021 law, so any template or blog post based on the 2021 law is out of date. **Implication:** write the legal pages from the 2026 text. [Paragraf, 2026-06-08](https://www.paragraf.rs/dnevne-vesti/080626/080626-vest1.html), [Vujinović & Partners, undated](https://vujinovicpartners.rs/novi-zakon-o-zastiti-potrosaca-u-srbiji/)
2. **ZZP Art. 6 adds a new price-list duty.** Traders must show both the sale price and the unit price. They must also publish a machine-readable price list for each sales outlet, update it in real time, allow price-comparison tools, and register on the National Open Data Portal. A news report from June 2026 said the bylaw with the details had not yet been published. **Implication:** this is the biggest legal unknown. Design the product data so a price feed (CSV/JSON) can be exported. [Paragraf consolidated ZZP text](https://www.paragraf.rs/propisi/zakon_o_zastiti_potrosaca.html), [Paragraf, 2026-06-08](https://www.paragraf.rs/dnevne-vesti/080626/080626-vest1.html)
3. **The 2026 Zakon o trgovini forbids hiding prices and requires unit prices.** Art. 35 says the retail price is final and includes taxes, and it must be shown in dinars. Prepackaged goods also need a unit price per kg, l, m, m² or m³. A shop that sells both retail and wholesale must show both prices (Art. 35 para. 11). No provision was found that allows "cena na upit" (price on request). **Implication:** show prices including PDV and add a unit-price field (for example, adhesive in a 25 kg bag shows a price per kg). Avoid "na upit" for consumer-visible products. [Paragraf, Zakon o trgovini 52/2019, 35/2026](https://www.paragraf.rs/propisi/zakon_o_trgovini.html)
4. **The checkout must give specific information before the order and confirm it afterwards.**
   - Before the order button: ZZP Art. 32(4) and the Art. 12 and Art. 27 information.
   - The button must clearly say that the order carries an obligation to pay (Art. 32(5)). Otherwise the consumer isn't bound (Art. 32(6)).
   - Delivery limits and payment methods must be shown by the start of checkout (Art. 32(7)).
   - The withdrawal form and the Art. 27 information must reach the customer on a durable medium, at the latest on delivery (Art. 32(2)).
   - The e-commerce law requires an electronic confirmation of the order "without delay" (ZET Art. 14) and a way to correct input errors before sending (Art. 12(2)).

   **Implication:** add a review step, a clearly worded submit button, a confirmation email, and a paper withdrawal form packed with deliveries. [ZZP](https://www.paragraf.rs/propisi/zakon_o_zastiti_potrosaca.html), [ZET](https://www.paragraf.rs/propisi/zakon_o_elektronskoj_trgovini.html)
5. **The planned "email is optional" field conflicts with ZET Art. 14.** That article requires an electronic confirmation of receipt. **Implication:** make email required, or get a lawyer to confirm that an on-screen confirmation, SMS or Viber message is enough.
6. **Complaints (reklamacije) have fixed rules.**
   - The website must say how and where complaints are accepted (Art. 63(4)).
   - Receipt must be confirmed with a registry number.
   - The shop must reply within 8 days and resolve the complaint within 15 days (30 days for technical goods).
   - A complaint log must be kept for at least 2 years.

   **Implication:** the /reklamacije page is required. A complaint log in the admin is a good later feature. [ZZP Art. 63](https://www.paragraf.rs/propisi/zakon_o_zastiti_potrosaca.html)
7. **Consumers have a 14-day right to withdraw from distance purchases** (ZZP Art. 29–30). If the shop doesn't tell them about this right, the period is extended by 12 months. Some exceptions are relevant to building materials (Art. 38): goods made to the buyer's specification (for example, cut to size or paint tinted to a colour) and goods that become inseparably mixed after delivery. The ZZP covers **consumers only**, meaning natural persons buying outside their business (Art. 5). **Implication:** the withdrawal text and form are needed for private buyers. Company orders (with PIB) are outside the ZZP. Products need a flag such as "made to order / not returnable".
8. **Fiscal receipts are required for online retail sales.** Anyone selling goods online at retail must issue a fiscal receipt and send it with the goods, or electronically with the buyer's consent. **Implication:** the order process must fit the shop's existing fiscal device and its process at pickup or delivery. The website doesn't issue fiscal receipts itself. [Poreska uprava, 2022-10-19](https://www.purs.gov.rs/lat/eFiskalizacija/novosti/8613/efiskalizacija---prodaja-robe-preko-interneta.html)
9. **Google merchant listings require that a shopper can buy on the page, and Merchant Center free listings don't support Serbia.** **Implication:** plan for Product and Offer rich snippets, not Shopping listings. [Google merchant listing docs](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing), [Merchant Center free listings](https://support.google.com/merchants/answer/13692890?hl=en)
10. **The European Accessibility Act (EAA) applies only to e-commerce services offered to consumers in the EU, and microenterprises are exempt.** It doesn't legally apply to PREGMAT. WCAG 2.2 AA is still the right reference level for a showcase site. [Directive 2019/882](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32019L0882), [W3C, What's new in WCAG 2.2, 2023-10-05](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)

---

## 1. How contractors buy and what they need

**Facts**
- A Serbian building-materials retailer (velog.rs, undated) shows Ytong blocks with:
  - the price per **piece** including PDV (706,00 RSD/kom)
  - **pieces per pallet** (25)
  - **pieces per m²** (8.0) and **per m³** (26.66), which are coverage figures
  - the manufacturer or importer

  It doesn't show an SKU, stock or a minimum order. This is a single example and weak evidence of a market norm. [velog.rs](https://velog.rs/pdf/ytong_blokovi/ytong_blok_30x625x20cm-11340)
- Regional supplier directories describe the usual B2B process as inquiry → site visit or **predračun** → offer. This is weak, Croatian-market evidence. [emajstor.hr](https://www.emajstor.hr/imenik/gradzevinski_material)
- Viber is very widespread in Serbia. The only figures found are a website-integration share (Viber 48.7%, WhatsApp 44.8%, 2026), not user numbers. This is weak evidence. [wmtips](https://www.wmtips.com/technologies/instant-messaging/country/rs/)
- Under Zakon o trgovini Art. 35, the unit price is mandatory for prepackaged goods (kg, l, m, m², m³). The minister decides which goods need it. [Zakon o trgovini](https://www.paragraf.rs/propisi/zakon_o_trgovini.html)

**Judgement** (no reliable Serbian survey found)
- Contractors order by **phone and Viber first**. A webshop for them is mainly a catalogue and price reference, plus a quick way to submit an order.
- They need these on a listing: price per selling unit, the selling unit, packaging (bag 25 kg, 6 m² per pack, 25 pcs per pallet), coverage (pieces per m², kg per m²), brand, SKU, and stock.
- Repeat orders ("order again") and a copyable order summary are valuable later.

**Edge cases worth a requirement**
- **Selling unit differs from the pricing unit.** Example: tiles sold per pack but priced per m², or blocks priced per piece and bought by the pallet.
- **Fractional quantities** (2.5 m², 12.5 m of rebar) as opposed to whole packs. Decide for each product whether quantities are rounded up to whole packs.
- **Minimum order and step** (for example, a minimum of 1 pallet, steps of 1 pack).
- **"Na upit" products.** For consumers this appears to conflict with Art. 35, so a lawyer should confirm.
- Out of stock, but can be ordered or delivered later.
- Tinted paint and cut-to-size goods, which can't be withdrawn under ZZP Art. 38.
- Quantity discounts and contractor prices. Art. 35 para. 11 (show both retail and wholesale prices) may apply.

**So what for requirements**
- The product model needs: `sellingUnit`, `pricingUnit`, `packaging` text, `unitsPerPack` and `unitsPerPallet`, `coverage` (value + unit), `minQty`, `qtyStep`, `allowFraction`, `brand`, `sku`, `stock`, `madeToOrder/nonReturnable`, and `unitPrice` (derived or entered).
- Prices are shown **including PDV**. Keep a price model that can later hold price tiers and a wholesale price.
- Show the phone number, a Viber link and the order form on every product page. The web order shouldn't replace the phone.
- Show the unit price per kg, l or m² next to the package price where the product is prepackaged.

## 2. Legal and regulatory requirements

| Regulation | Applies? | Concrete obligations for PREGMAT | Source |
|---|---|---|---|
| **ZZP** (Sl. glasnik 35/2026) | **Yes**, for orders from private persons | **Art. 12, information before the contract:** product characteristics; business name, PIB, seat address and phone; price plus delivery costs or a statement that they may be charged; payment and delivery method and deadline; legal liability for non-conformity; how complaints are filed; out-of-court dispute resolution. **Art. 27:** an email address, withdrawal terms, exceptions to withdrawal, return through a postal operator, and out-of-court dispute resolution. **All information must be in Serbian** (Art. 12, 27(4)). **Art. 32:** the button wording, payment and delivery limits shown at the start of checkout, and confirmation plus the withdrawal form on a durable medium. **Art. 29–30, 38:** the 14-day withdrawal right and its exceptions. **Art. 63:** complaint information on the website, an 8-day reply, 15-day resolution and a 2-year complaint log. **Art. 6:** unit price and the machine-readable price list. | [Paragraf ZZP](https://www.paragraf.rs/propisi/zakon_o_zastiti_potrosaca.html) (consolidated text, accessed 2026-12-05) |
| **Zakon o trgovini** (52/2019, 35/2026) | **Yes** | Art. 32: business name, **matični broj**, **PIB**, seat address and the sales-point address, all available before purchase. Art. 35: price including taxes, in RSD, a unit price, the price next to the product description, and both retail and wholesale prices if both are sold. Art. 34(5): product declaration data available before purchase. | [Paragraf ZOT](https://www.paragraf.rs/propisi/zakon_o_trgovini.html) |
| **Zakon o elektronskoj trgovini (ZET)** (41/2009, 95/2013, 52/2019) | **Yes** | Art. 6: name, seat, email, registry entry and PIB, "directly and permanently accessible"; prices clear, including whether delivery and taxes are included. Art. 12: describe the ordering steps and terms; allow input errors to be corrected. Art. 13: terms must be storable and printable. Art. 14: confirm the order electronically without delay. Fines: 100,000–1,500,000 RSD for a legal entity (Art. 22). Art. 16(3) requires keeping IP and user data for 30 days or more, but it **appears to target providers that transmit messages**; a lawyer should confirm whether it applies here. | [Paragraf ZET](https://www.paragraf.rs/propisi/zakon_o_elektronskoj_trgovini.html) |
| **ZZPL** (87/2018) | **Yes** | Art. 12: the legal basis for order data is the **contract**. Art. 23: a privacy notice covering identity and contacts, purposes, legal basis, recipients (hosting and email providers), transfers abroad, retention, rights and the right to complain to the Poverenik. Art. 47: a record of processing is required even for firms under 250 employees if the processing is **not occasional**, which may apply to regular orders (lawyer). Art. 52: notify the Poverenik of a data breach within 72 hours. Art. 56: a DPO (data protection officer) is probably not mandatory. There is **no** obligation to register with the Poverenik; the old Central Register is gone. | [Paragraf ZZPL](https://www.paragraf.rs/propisi/zakon_o_zastiti_podataka_o_licnosti.html), [pravniportal on records](https://www.pravniportal.com/?p=23641) |
| **Zakon o elektronskim komunikacijama** (35/2023), the cookie rule | Yes, if any cookies are used beyond strictly necessary ones | A secondary academic source says the EU ePrivacy cookie rule was transposed in **Art. 160 paras. 4–5**. The wording was not verified. | [Milosavljević, scidar.kg.ac.rs](https://scidar.kg.ac.rs/bitstream/123456789/23248/1/Majsko26-617-636.pdf), [RATEL law text](https://www.ratel.rs/storage/upload/2024/09/Zakon_o_elektronskim_komunikacijama_lat.pdf) |
| **Zakon o fiskalizaciji** | Yes, for the retail sale itself | Online retail must issue a fiscal receipt and send it with the goods, or electronically with the buyer's consent. If delivery is priced separately, the delivery firm issues its own receipt. This happens in the shop's existing fiscal or ERP process, not in the website. | [PURS, 2022-10-19](https://www.purs.gov.rs/lat/eFiskalizacija/novosti/8613/efiskalizacija---prodaja-robe-preko-interneta.html) |
| B2B e-invoicing (SEF) | Probably, for future B2B orders with PIB | Not researched in depth. The laws on e-invoicing and e-delivery notes were amended in 2026. | [KPMG, 2026-09](https://kpmg.com/rs/sr/analize-i-istrazivanja/poreske-vesti/2026/09/usvojene-su-izmene-i-dopune-zakona-o-elektronskom-fakturisanju.html) |

**Judgement on what the site must show**
- **Footer on every page:** business name, seat address, store address, matični broj, PIB, phone, email, working hours, and links to Uslovi kupovine, Reklamacije, Privatnost and Dostava.
- **/uslovi-kupovine:** how to order and how the contract is concluded (that the shop confirms by phone), prices including PDV, payment methods, delivery terms and costs, the 14-day withdrawal right with its exceptions, return costs, and out-of-court dispute resolution.
- **/reklamacije:** where, how and when complaints are accepted, the deadlines, and a contact.
- **/privatnost:** an Art. 23 notice. If cookies are used, add a cookie section.
- **Checkout:** a review step, a short statement of key terms with links, a button with clear wording (for example "Poruči sa obavezom plaćanja"; the exact wording needs a lawyer), and a confirmation email that includes the order number, the terms and the withdrawal form.
- **Withdrawal form:** downloadable, and also sent or packed in paper with deliveries. The minister prescribes the form (Art. 29(7)).
- **Cookies:** if the site uses only technically necessary cookies, no consent banner is needed (judgement). Adding analytics means consent first.

**So what for requirements**
- Keep the legal texts in Payload globals, so the client and a lawyer can edit them without a developer.
- Store order data needed as evidence: a terms version or snapshot, a timestamp, IP, and price shown at the time of the order.
- Prices are stored and shown **including PDV**. If net prices are wanted for B2B later, store both.
- Product data must be exportable as a machine-readable price list (CSV/JSON) for ZZP Art. 6.

## 3. Serbian market specifics

| Topic | Fact / judgement | Source |
|---|---|---|
| .rs domain | **F:** RNIDS runs .rs and .срб. Registration goes through **accredited registrars** for 1–10 years, first come first served. .rs is open to anyone; .co.rs is for business entities. **F:** registrars set their own retail prices. The only RNIDS price figures found are old or wholesale (1,700 RSD + PDV per domain-year as a registrar advance). **U:** current retail price; check 2–3 registrars. | [RNIDS how to register](https://www.rnids.rs/en/како-регистровати-rs-и-срб-домен), [RNIDS general terms, 2016](https://www.rnids.rs/registar_dokumenata/2016_05_28-opsti-uslovi-registracije-domena.pdf), [RNIDS registrar terms](https://or.rnids.rs/kako-postati-ovlasceni-registar/) |
| Script | **F:** the law on Cyrillic (2021) obliges public bodies and companies with majority public capital. Private firms are **not obliged**. **J:** Latin script is the norm in B2B e-commerce; Cyrillic is optional. | [021.rs report](https://www.021.rs/info/srbija/283766/usvojen-predlog-zakona-o-ocuvanju-cirilice-obaveze-za-javna-stimulacije-za-privatna-preduzeca) |
| Language of mandatory information | **F:** the ZZP requires all consumer information in **Serbian** (Art. 12, 27(4)). | [ZZP](https://www.paragraf.rs/propisi/zakon_o_zastiti_potrosaca.html) |
| Searching without diacritics | **U:** no source found. **J:** many users type "sljunak", "cement" or "gips ploca", so site search must ignore diacritics (č/ć→c, š→s, ž→z, đ→dj or d) and ideally match Cyrillic too. | none |
| PIB | **F:** 9 digits; the last digit is a check digit. The algorithm is ISO 7064 MOD 11,10 according to a non-official source and the python-stdnum implementation (example: 101134702). **J:** validate the format on the client side and treat the checksum as advisory. | [python-stdnum rs/pib.py](https://sources.debian.org/data/main/p/python-stdnum/2.1-3/stdnum/rs/pib.py) |
| JMBG | **J:** don't collect it. It isn't needed to fulfil an order and would breach the data-minimisation principle (ZZPL). | general ZZPL principle; not checked article by article |
| Phone format | **[ASSUMPTION]** +381 country code, then 0 is dropped (011 for Belgrade becomes +381 11; mobile 06x becomes +381 6x). Not verified against the RATEL numbering plan this session. Accept "06x…", "+3816x…" and "003816x…" and normalise them. | to check: RATEL numbering plan |
| Currency | **F:** prices in dinars (Art. 35 para. 14). The ISO code is RSD. **J:** "1.200 RSD" is fine. No legal rule on "RSD" vs "din." was found. | [Zakon o trgovini](https://www.paragraf.rs/propisi/zakon_o_trgovini.html) |

**So what for requirements:** search that ignores diacritics; phone number normalisation; an optional PIB field with format validation; no JMBG; prices in RSD including PDV; legal texts in Serbian.

## 4. Accessibility and quality

**Facts**
- WCAG 2.2 became a W3C Recommendation on 2023-10-05. New AA criteria:
  - **2.4.11 Focus Not Obscured (Minimum)**
  - **2.5.7 Dragging Movements**
  - **2.5.8 Target Size (Minimum), 24×24 CSS px**
  - **3.3.8 Accessible Authentication (Minimum)**

  New Level A criteria: **3.2.6 Consistent Help** and **3.3.7 Redundant Entry**. Criterion 4.1.1 was removed. [W3C](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)
- EAA (Directive 2019/882):
  - It covers "e-commerce services" provided to **consumers** after 28 June 2025.
  - **Microenterprises providing services are exempt** (fewer than 10 staff and €2M turnover or less, Art. 3(23), 4(5)).
  - Following harmonised standards gives a presumption of conformity (Art. 15). [EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32019L0882)

**Judgement**
- The EAA doesn't apply to a Serbian shop selling in Serbia, and the shop is likely a microenterprise anyway.
- For a portfolio aimed at EU clients, claim "built to WCAG 2.2 AA". The harmonised standard EN 301 549 references WCAG. **[ASSUMPTION]** that its current version maps to WCAG 2.1 AA; not verified this session.
- **The project's 44 px target is above the 24 px AA minimum.**

**Relevant to this catalogue**
- **2.4.11:** the sticky header and sticky cart bar must not cover focused elements. Use `scroll-padding-top`.
- **3.2.6:** the phone number and help link must sit in the same place on every page.
- **3.3.7:** don't ask for the address twice; prefill on a second order.
- **3.3.8:** the admin login must allow paste and password managers.
- **2.5.7:** no slider-only price filter; also provide number inputs.

**So what for requirements:** acceptance criteria per page for WCAG 2.2 AA; a test pass at 390 px and 1280 px; contrast tokens already planned in CLAUDE.md.

## 5. SEO facts

**Facts (Google Search Central)**
- **Merchant listings** are only for pages where a shopper can buy, and only single-product pages.
  - Required properties: `name`, `image`, `offers` (an Offer), `price` greater than 0, and `priceCurrency` (ISO 4217, so "RSD").
  - Availability values include InStock, OutOfStock, LimitedAvailability, BackOrder, PreOrder and others.
  - Sale prices use `UnitPriceSpecification` with `priceType` StrikethroughPrice. Unit pricing uses `referenceQuantity`.
  - Shipping and return markup is recommended. [Merchant listing structured data](https://developers.google.com/search/docs/appearance/structured-data/merchant-listing)
- **Merchant Center free listings:** Serbia isn't in the supported-country list as of 2026-12-05. A separate currency page does list Serbia with RSD. [Free listings](https://support.google.com/merchants/answer/13692890?hl=en), [Currencies](https://support.google.com/merchants/answer/160637?hl=en)
- **Pagination:**
  - Give each page a unique URL (`?strana=2`) with its own canonical. Don't canonicalise to page 1.
  - Google no longer uses rel next/prev.
  - Use crawlable `<a href>` links and no `#` fragments.
  - Use `noindex` or robots.txt for filter and sort variations.
  - Infinite scroll or "load more" needs `<a href>` fallbacks. [Pagination best practices](https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading)

**Unknowns:** Serbian keyword patterns ("cena", "prodaja", "građevinski materijal Beograd"). No reliable source was found. **J:** check them in Google Search Console and Keyword Planner after launch.

**So what for requirements**
- Use Product + Offer (RSD, availability) + BreadcrumbList on product pages.
- Whether merchant-listing eligibility holds when an order is submitted without payment is **uncertain**. Treat it as a bonus, not a goal.
- Pagination in the URL with a self-canonical; sort and filter variants noindexed; a sitemap of products and categories.
- Unit price via `referenceQuantity`.

## 6. Order-handling business rules

**Facts that constrain this**
- **Confirming the order:** the electronic confirmation must come without delay (ZET Art. 14). The durable-medium confirmation and the withdrawal form are due by delivery at the latest (ZZP Art. 32(2)).
- **Price promise:** the trader must keep to the published price list (ZZP Art. 6, summarised paragraphs 2–6).
- **Complaints:** they get a registry number, and the complaint log is kept for 2 years or more (ZZP Art. 63).
- **Withdrawal period:** if the withdrawal information is missing, the right lasts 12 months longer (ZZP Art. 30(6)). **J:** keep order and terms evidence for at least that long.
- **Data breaches:** must be reported within 72 hours (ZZPL Art. 52).

**Judgement: recommended rules**

| Rule | Recommendation |
|---|---|
| Pricing at submission | The server reloads prices and stock. If anything changed since it was added to the cart, show the change and ask the customer to confirm before submitting. Store a **price snapshot** for each order line. |
| Stock decrement | **Reserve** stock when the order is submitted, so stock shown to others drops. **Release** it when the order is cancelled or rejected, and **commit** it on confirmation. Alternative for the 1-month launch: decrement on submit and restore on cancel. |
| Phone confirmation changes quantity or price | The admin can edit lines and must give a reason. Send a revised confirmation email, because the contract terms changed. Keep the original snapshot. |
| Statuses | Nova → Potvrđena → Spremna za preuzimanje / U isporuci → Završena; plus Otkazana (by the customer or by the shop). Optionally "Čeka kupca" when the customer can't be reached. |
| Order number | Human-readable and sequential per year, for example `PG-2026-000123`. Don't expose internal database IDs. |
| Retention | Keep orders at least as long as accounting and tax rules require; the period is **unknown** and needs an accountant. Anonymise them after that. Keep the complaint log 2 years or more. Purge spam and abandoned data quickly. |
| Spam | A honeypot field, rate limiting per IP (for example 5 orders per 10 minutes), and a server-side Zod check. Keep IP addresses only as long as needed (ZZPL: legitimate interest; mention it in the privacy notice). Avoid reCAPTCHA unless needed, because it sends data to Google and would need consent and disclosure. |
| Company orders | The "Poručujem kao firmu" checkbox: name, PIB and optionally matični broj. Those orders fall outside the ZZP but need e-invoicing (SEF) later. |

## Domain glossary

| Term | Meaning |
|---|---|
| Ugovor na daljinu | A distance contract, concluded without both parties being physically present |
| Pravo na odustanak | The consumer's 14-day right to withdraw from a distance contract |
| Reklamacija | A complaint about goods that don't conform to the contract |
| Evidencija reklamacija | The complaint log (bound book or electronic), kept 2 years or more |
| Jedinična cena | Unit price, the price including tax per kg, l, m, m² or m³ |
| Predračun | A pro-forma invoice used for prepayment by companies |
| PIB / MB | Tax ID (9 digits) / company registration number (matični broj) |
| Fiskalni račun | A fiscal receipt from a fiscal device, required for retail sales |
| SEF | Sistem e-faktura, the state e-invoicing system for B2B and B2G |
| Trajni nosač zapisa | A durable medium (paper, email, PDF) |

## Edge cases and failure scenarios worth a requirement
- The customer gives no email. The legally required electronic confirmation then can't be sent (ZET Art. 14).
- A price changes between adding to the cart and submitting, or during the phone confirmation.
- Two customers order the last items in stock at the same time, so stock could go negative.
- A fractional quantity on a product sold only in whole packs.
- A tinted, cut or made-to-order product is returned, which is excluded under Art. 38. It needs a product flag and wording in the order.
- A sole-trader majstor buys as a consumer. Whether the ZZP applies depends on the purpose of the purchase; ask a lawyer.
- The customer can't be reached by phone, so the order is left pending. Set a timeout for releasing the reserved stock.
- An order bot or competitor scraper fills in the form.
- A product without a price, or with price "na upit".

## Assumptions made by the agent
- [ASSUMPTION] The client sells both retail (private persons) and to firms, so both ZZP rules and Art. 35 para. 11 (show both prices) may apply.
- [ASSUMPTION] The client already has a fiscal device or POS for in-store and delivery sales.
- [ASSUMPTION] Phone format and normalisation rules, and that EN 301 549 maps to WCAG 2.1 AA.
- [ASSUMPTION] The client has fewer than 10 employees (relevant to the EAA microenterprise exemption).

## Unknowns / needs a lawyer or accountant

**Lawyer**
1. ZZP Art. 6: the bylaw on the machine-readable price list and Open Data Portal registration. Has it been published, and does it cover a small shop with one sales point?
2. Exact wording of the order button (Art. 32(5)), and when the contract is concluded: on the web order or on the phone confirmation?
3. Whether an optional email is acceptable under ZET Art. 14, or whether an on-screen confirmation, SMS or Viber message is enough.
4. Whether "cena na upit" is allowed for consumers, and whether quantity or contractor prices trigger Art. 35 para. 11 (showing both retail and wholesale prices).
5. Which unit-price product groups the minister's list covers (the bylaw under Art. 35 para. 9).
6. Which Art. 38 exceptions apply to tinted paint, cut rebar, opened bags of cement or adhesive, and pallets.
7. Whether ZET Art. 16(3) (30-day IP retention) applies to this shop.
8. ZZPL Art. 47: is a record of processing required? Data transfers to US hosting or email providers (Art. 64–65, not read). The exact wording of the cookie rule (ZEK Art. 160).
9. The out-of-court dispute resolution body to name, and the official withdrawal form.
10. Exact application date: 1 or 2 August 2026 (sources disagree).

**Accountant**
11. Retention periods for orders and invoices under the Serbian Zakon o računovodstvu (not verified; search returned only Croatian law).
12. Fiscal receipts for cash on delivery, card on delivery and bank transfer, B2C and B2B.
13. SEF e-invoicing and predračun handling for future B2B orders with PIB.

**Not found**
14. Typical Serbian contractor order sizes and how often contractors use Viber vs phone vs web.
15. Serbian keyword data.
16. Current retail prices for a .rs domain.

## Sources (all accessed 2026-12-05; the publication date is given where the page shows one)
1. Paragraf: Zakon o zaštiti potrošača, Sl. glasnik RS 35/2026 (consolidated): https://www.paragraf.rs/propisi/zakon_o_zastiti_potrosaca.html
2. Paragraf / Danas: Primena Zakona počinje 2. avgusta 2026 (2026-06-08): https://www.paragraf.rs/dnevne-vesti/080626/080626-vest1.html
3. JMS Law: Šta donosi novi ZZP (undated): https://jmslaw.rs/blog/sta-donosi-novi-zakon-o-zastiti-potrosaca-2026/
4. Advokat BK: Novi ZZP 2026 (2026-07-31): https://advokatbk.rs/2026/07/31/novi-zakon-o-zastiti-potrosaca-2026-prava-kupaca/
5. Vujinović & Partners (undated): https://vujinovicpartners.rs/novi-zakon-o-zastiti-potrosaca-u-srbiji/
6. Paragraf: Zakon o trgovini (52/2019, 35/2026): https://www.paragraf.rs/propisi/zakon_o_trgovini.html
7. Paragraf: Zakon o elektronskoj trgovini (41/2009, 95/2013, 52/2019): https://www.paragraf.rs/propisi/zakon_o_elektronskoj_trgovini.html
8. Paragraf: Zakon o zaštiti podataka o ličnosti (87/2018): https://www.paragraf.rs/propisi/zakon_o_zastiti_podataka_o_licnosti.html
9. Pravniportal on records of processing (undated): https://www.pravniportal.com/?p=23641
10. Milosavljević, academic paper on cookies and ZEK Art. 160: https://scidar.kg.ac.rs/bitstream/123456789/23248/1/Majsko26-617-636.pdf
11. RATEL: Zakon o elektronskim komunikacijama (Latin): https://www.ratel.rs/storage/upload/2024/09/Zakon_o_elektronskim_komunikacijama_lat.pdf
12. Poreska uprava: eFiskalizacija, prodaja robe preko interneta (2022-10-19): https://www.purs.gov.rs/lat/eFiskalizacija/novosti/8613/efiskalizacija---prodaja-robe-preko-interneta.html
13. KPMG Serbia: e-invoicing amendments (2026-09): https://kpmg.com/rs/sr/analize-i-istrazivanja/poreske-vesti/2026/09/usvojene-su-izmene-i-dopune-zakona-o-elektronskom-fakturisanju.html
14. RNIDS: how to register a .rs domain: https://www.rnids.rs/en/како-регистровати-rs-и-срб-домен
15. RNIDS general terms (2016-05-28): https://www.rnids.rs/registar_dokumenata/2016_05_28-opsti-uslovi-registracije-domena.pdf
16. RNIDS registrar accreditation: https://or.rnids.rs/kako-postati-ovlasceni-registar/
17. 021.rs: law on Cyrillic, obligations vs incentives (2021): https://www.021.rs/info/srbija/283766/usvojen-predlog-zakona-o-ocuvanju-cirilice-obaveze-za-javna-stimulacije-za-privatna-preduzeca
18. python-stdnum, Serbian PIB: https://sources.debian.org/data/main/p/python-stdnum/2.1-3/stdnum/rs/pib.py
19. Google: merchant listing structured data: https://developers.google.com/search/docs/appearance/structured-data/merchant-listing
20. Google: pagination and incremental loading: https://developers.google.com/search/docs/specialty/ecommerce/pagination-and-incremental-page-loading
21. Google Merchant Center: free listings countries: https://support.google.com/merchants/answer/13692890?hl=en
22. Google Merchant Center: languages and currencies: https://support.google.com/merchants/answer/160637?hl=en
23. W3C: What's new in WCAG 2.2 (2023-10-05): https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/
24. EUR-Lex: Directive (EU) 2019/882, the European Accessibility Act: https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32019L0882
25. velog.rs: Ytong product sheet (undated, weak evidence): https://velog.rs/pdf/ytong_blokovi/ytong_blok_30x625x20cm-11340
26. emajstor.hr: supplier directory (weak, Croatian): https://www.emajstor.hr/imenik/gradzevinski_material
27. wmtips: messaging apps in Serbia (2026, weak): https://www.wmtips.com/technologies/instant-messaging/country/rs/
