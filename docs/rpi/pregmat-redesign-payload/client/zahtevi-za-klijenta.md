# PREGMAT – šta nam je potrebno od vas

Poštovani, da bismo novu prodavnicu pustili u rad što pre, potrebno nam je nekoliko stvari od vas. Većinu možete pripremati dok mi radimo na sajtu. Spisak je poređan po tome šta nam treba prvo.

> Nacrt za razvojnog inženjera: pošaljite ovaj dokument zajedno sa fajlom `pregmat-sablon-proizvoda.xlsx`. Ovaj plan ništa ne šalje klijentu umesto vas.

## 1. Lista kategorija (prvo, pre unosa proizvoda)

Napravite listu kategorija i podkategorija, u redosledu u kom želite da se prikazuju na sajtu.

- Najviše dva nivoa: kategorija i podkategorija.
- Okvirno 8 do 15 glavnih kategorija.
- Upišite ih u list **„Kategorije”** u priloženom Excel šablonu (kolone: kategorija, podkategorija, redosled).

## 2. Proizvodi (Excel šablon)

Popunite list **„Proizvodi”** u fajlu `pregmat-sablon-proizvoda.xlsx`, jedan red po proizvodu (do oko 500 proizvoda). List **„Uputstvo”** objašnjava svaku kolonu. Obavezno za svaki proizvod:

| Kolona | Šta upisati |
|---|---|
| šifra | Vaša jedinstvena oznaka, npr. `LEP-001`. Ne menja se i ne ponavlja se, jer se po njoj vezuju slike i porudžbine. |
| naziv | Naziv proizvoda (model ili dimenzija mogu biti u nazivu). |
| kategorija | Izaberite sa spiska (uzima se iz lista „Kategorije”). |
| jedinica | Izaberite sa spiska: kom, kg, m², m, l, pak. To je jedinica na koju se odnosi cena. |
| cena | Cena po jedinici u dinarima, ceo broj, sa PDV-om. |

Opciono: podkategorija, brend, pakovanje (npr. „džak 25 kg”), količina pakovanja i jedinica pakovanja, stara cena (za akcije), nema na stanju, opis, specifikacija (u obliku `Naziv: vrednost | Naziv: vrednost`) i EAN.

Primer reda u šablonu je označen sa `[PLACEHOLDER primer` i treba ga obrisati.

## 3. Fotografije proizvoda

- Jedan ZIP sa slikama, poslat preko Google Drive-a ili slične veze.
- Ime fajla je **šifra proizvoda**: `LEP-001.jpg` je glavna slika, `LEP-001-2.jpg`, `LEP-001-3.jpg` … do `-8` su dodatne slike.
- Formati: JPG, PNG ili WebP, najviše 10 MB po slici. Preporučena veličina je oko 1200 × 800 piksela.
- Proizvod bez slike će se prikazati sa neutralnom sličicom, pa slike možete dodavati i kasnije.

## 4. Podaci o firmi (zakonski obavezni na sajtu)

- Pun naziv firme, matični broj i PIB.
- Adresa sedišta i adresa prodavnice.
- Telefon, email za kontakt i radno vreme.
- Email adresa na koju stižu zahtevi za porudžbinu.

## 5. Tekst za stranicu „Dostava”

Kratak tekst vlasnika: područje dostave, da li je moguće preuzimanje u prodavnici, cene dostave ili „po dogovoru”, i napomena da se dostava i njena cena dogovaraju telefonom za svaku porudžbinu.

## 6. Domen

Domen `.rs` registruje firma na svoje ime, što pre. Nama treba domen za slanje email obaveštenja sa vaše adrese (SPF, DKIM, DMARC) i za objavljivanje sajta.

## 7. Mesečni budžet za hosting

Hosting je mesto na kom se sajt nalazi. Izaberite jednu od opcija ispod. Nalozi se otvaraju na ime vaše firme. Pre konačne odluke proverićemo da sajt ispravno radi na izabranom hostingu.

**Domaći hosting (preporučujemo)**

Plaćanje u dinarima i podrška na srpskom.

| Opcija | Država | Cena | Napomena |
|---|---|---|---|
| **A. Unlimited.rs, paket OPTIMUM+ (preporučujemo)** | Srbija | 11.990 RSD godišnje sa PDV-om (oko 1.000 RSD mesečno) | Rezervne kopije se prave svaki dan. |
| **B. BeoHosting, paket STANDARD** | Srbija | 8.800 RSD godišnje (oko 730 RSD mesečno), proveriti PDV | Rezervne kopije se prave svaki dan. |

**Strani hosting**

Plaća se karticom u evrima ili dolarima, a podrška je na engleskom.

| Opcija | Država | Cena | Napomena |
|---|---|---|---|
| **C. Hostinger, paket Unlimited** | Evropa | oko 305 RSD mesečno (2,79 USD) uz plaćanje 4 godine unapred (oko 14.600 RSD), posle toga oko 1.850 RSD mesečno | Baza podataka je kod posebnog besplatnog servisa. Garancija povraćaja novca 30 dana. |
| **D. NEOSERV, paket GREEN** | Slovenija | oko 190 RSD mesečno prve godine (1,63 EUR), posle toga oko 675 RSD mesečno, bez PDV-a | Najjeftiniji. Pre izbora proveriti da li paket ima dovoljno memorije. |
| **E. alwaysdata, paket Small** | Francuska | oko 590 RSD mesečno (5 EUR) uz godišnje plaćanje, bez PDV-a | Rezervne kopije se čuvaju 7 dana. |
| **F. Uberspace** | Nemačka | oko 700–1.400 RSD mesečno (6–12 EUR, iznos birate sami) | Bez ugovorne obaveze, otkazuje se bilo kada. |

**Besplatni i inostrani cloud servisi**

| Opcija | Država | Cena | Napomena |
|---|---|---|---|
| **G. Netlify + Neon + Cloudflare** | Inostranstvo | 0 RSD | Postoji mesečno ograničenje. Ako se potroši, sajt može prestati da radi do sledećeg meseca. |
| **H. Vercel + Neon + Cloudflare** | Nemačka | oko 2.200–2.700 RSD mesečno (20–25 USD) | Najmanje održavanja. Plaća se karticom u dolarima. |

**Zakupljen server**

Server i rezervne kopije održavamo mi, po posebnom dogovoru, osim ako održavanje ne platite provajderu.

| Opcija | Država | Cena | Napomena |
|---|---|---|---|
| **I. Metoda, VPS 2** | Srbija | 1.990 RSD mesečno sa PDV-om | Za godinu unapred plaća se 11 meseci (21.890 RSD). |
| **J. AdriaHost, VPS S 2.0** | Holandija (domaći provajder) | 4.550 RSD mesečno, proveriti PDV | Jači server. Za godinu unapred plaća se 10 meseci. Održavanje provajdera se doplaćuje 7.200 RSD mesečno. |
**Ostali troškovi:** domen `.rs` košta oko 2.040 RSD godišnje. Slanje email obaveštenja i čuvanje slika su za vaš obim posla besplatni.

**Naša preporuka je opcija A:** domaći provajder, plaćanje u dinarima i svakodnevne rezervne kopije. Ako želite najmanji trošak, moguće su opcije D ili G.

Pošaljite nam email sa opcijom koju birate. Cene su proverene 10. decembra 2026. i mogu se promeniti. Iznosi u evrima i dolarima su preračunati u dinare po približnom kursu.

> Interno: poređenje, izvori i bodovanje opcija su u [notes/hosting-options.md](../notes/hosting-options.md).

## 8. Odobrenje pravnih tekstova

Pripremamo nacrte stranica „Uslovi kupovine”, „Reklamacije” i „Privatnost”. Pre objave potrebno je vaše pismeno odobrenje (email je dovoljan).

## Kratak pregled i rokovi

| # | Stavka | Potrebno do |
|---|---|---|
| 1 | Lista kategorija | Pre unosa proizvoda |
| 2 | Popunjen šablon proizvoda | Pre učitavanja kataloga |
| 3 | Fotografije (ZIP) | Zajedno sa šablonom, ili kasnije |
| 4 | Podaci o firmi | Pre objave sajta |
| 5 | Tekst „Dostava” | Pre objave sajta |
| 6 | Domen | Što pre |
| 7 | Odluka o budžetu | Pre izbora hostinga |
| 8 | Odobrenje pravnih tekstova | Pre objave sajta |
