import type { InfoPage, InfoPageSlug, InlineContent, PageBlock } from "@/lib/pages/types";

/**
 * [PLACEHOLDER] Info and legal pages (FR-066 to FR-071, FR-129). The developer drafted the legal texts
 * from the domain research for the client's written approval (Q-16, C-08); they are not legal advice.
 * Every page starts with a "[PLACEHOLDER" mark (BR-014), and every detail only the client can know
 * (delivery area, dispute body, providers, addresses) is a "[PLACEHOLDER: …]" gap, never invented.
 * Phase 8 seeds these texts into the Payload `pages` collection.
 */

const APPROVAL_MARK = "[PLACEHOLDER: tekst za odobrenje klijenta]";
const CLIENT_TEXT_MARK = "[PLACEHOLDER: tekst klijenta]";

const h2 = (text: string): PageBlock => ({ type: "heading", level: 2, text });
const p = (...content: InlineContent[]): PageBlock => ({ type: "paragraph", content });
const ul = (...items: (InlineContent | InlineContent[])[]): PageBlock => ({
  type: "list",
  items: items.map((item) => (Array.isArray(item) ? item : [item])),
});
const link = (text: string, href: string): InlineContent => ({ text, href });

const kontakt: InfoPage = {
  slug: "kontakt",
  title: "Kontakt",
  description:
    "Adresa prodavnice, telefon, email i radno vreme. Pozovite nas radi porudžbine, cene ili isporuke građevinskog materijala.",
  body: [
    p(CLIENT_TEXT_MARK),
    h2("Poručivanje telefonom"),
    p(
      "Za veće količine, posebne zahteve ili proveru dostupnosti najbrže je da nas pozovete. Zahtev možete poslati i preko sajta, pa ćemo vas mi pozvati radi dogovora o ceni, količini i isporuci.",
    ),
    h2("Kako do nas"),
    p("[PLACEHOLDER: opis lokacije, parking i prilaz za kamione i prikolice]"),
  ],
};

const oNama: InfoPage = {
  slug: "o-nama",
  title: "O nama",
  description: "PREGMAT – građevinski materijal i alat za izvođače, majstore i sve koji grade i renoviraju.",
  body: [
    p(CLIENT_TEXT_MARK),
    p("[PLACEHOLDER: kratka priča o firmi – od kada radite, gde se nalazite i čime se bavite]"),
    h2("Šta nudimo"),
    p("[PLACEHOLDER: glavne grupe proizvoda i brendovi sa kojima radite]"),
    h2("Za izvođače i majstore"),
    p("[PLACEHOLDER: uslovi za izvođače, veće količine, isporuka na gradilište]"),
  ],
};

const dostava: InfoPage = {
  slug: "dostava",
  title: "Dostava i preuzimanje",
  description:
    "Isporuka i njena cena se dogovaraju telefonom za svaku porudžbinu. Područje isporuke, cene i preuzimanje u prodavnici.",
  body: [
    p(APPROVAL_MARK),
    h2("Kako se dogovara isporuka"),
    p(
      "Isporuka i njena cena se dogovaraju telefonom za svaku porudžbinu. Kada pošaljete zahtev, pozvaćemo vas radi dogovora o ceni, količini, terminu i mestu isporuke.",
    ),
    h2("Područje isporuke"),
    p("[PLACEHOLDER: područje isporuke, npr. grad i okolina do određene udaljenosti]. Za isporuku van tog područja pozovite nas."),
    h2("Cena isporuke"),
    p("Cena isporuke je po dogovoru."),
    p("[PLACEHOLDER: od čega zavisi cena isporuke, okvirni cenovnik ili besplatna isporuka iznad određenog iznosa, ako postoji]"),
    h2("Preuzimanje u prodavnici"),
    p(
      "[PLACEHOLDER: da li je moguće lično preuzimanje i pod kojim uslovima]. Adresa i radno vreme prodavnice su na stranici ",
      link("Kontakt", "/kontakt"),
      ".",
    ),
    h2("Istovar"),
    p("[PLACEHOLDER: uslovi istovara, pristup kamionom, roba na paletama i povrat paleta]"),
  ],
};

const reklamacije: InfoPage = {
  slug: "reklamacije",
  title: "Reklamacije",
  description:
    "Gde i kako se podnosi reklamacija, šta treba priložiti i u kom roku odgovaramo i rešavamo reklamaciju.",
  body: [
    p(APPROVAL_MARK),
    p(
      "Ako proizvod koji ste kupili ima nedostatak ili ne odgovara onome što je dogovoreno, imate pravo na reklamaciju u skladu sa Zakonom o zaštiti potrošača. Prodavac odgovara za nesaobraznost robe koja se pojavi u roku od dve godine od dana kada vam je roba predata.",
    ),
    h2("Gde i kako se podnosi reklamacija"),
    p("Reklamaciju možete podneti na jedan od sledećih načina:"),
    ul(
      "lično u prodavnici, u radno vreme: [PLACEHOLDER: adresa prodavnice]",
      "emailom na adresu [PLACEHOLDER: email za reklamacije]",
      "poštom na adresu sedišta: [PLACEHOLDER: adresa sedišta]",
      "telefonom na broj [PLACEHOLDER: telefon]",
    ),
    p(
      "Uz reklamaciju priložite račun ili drugi dokaz o kupovini (na primer otpremnicu ili potvrdu o uplati), opišite nedostatak i, ako možete, pošaljite fotografije.",
    ),
    h2("Rokovi"),
    ul(
      "Na reklamaciju odgovaramo najkasnije u roku od 8 dana od dana prijema.",
      "Reklamaciju rešavamo najkasnije u roku od 15 dana od dana podnošenja.",
    ),
    p("[PLACEHOLDER: proveriti sa pravnikom načine podnošenja i rokove za tehničku robu, npr. električni alat]"),
    h2("Evidencija reklamacija"),
    p(
      "Svaku reklamaciju upisujemo u evidenciju reklamacija i potvrđujemo vam njen prijem, uz broj pod kojim je zavedena.",
    ),
    p("Prava kupca pri odustanku od kupovine opisana su na stranici ", link("Uslovi kupovine", "/uslovi-kupovine"), "."),
  ],
};

const usloviKupovine: InfoPage = {
  slug: "uslovi-kupovine",
  title: "Uslovi kupovine",
  description:
    "Kako se šalje zahtev, kada nastaje ugovor, cene sa PDV-om, plaćanje, isporuka, pravo na odustanak od 14 dana i rešavanje sporova.",
  body: [
    p(APPROVAL_MARK),
    h2("Kako se šalje zahtev"),
    ul(
      "Izaberite proizvode i količine i dodajte ih u zahtev.",
      "Otvorite zahtev, upišite ime i prezime, telefon i, ako želite dostavu, adresu dostave, pa pošaljite zahtev.",
      "Pozvaćemo vas radi dogovora o ceni, količini i isporuci.",
    ),
    h2("Zahtev je neobavezujući"),
    p(
      "Zahtev poslat preko sajta je neobavezujući i ničim vas ne obavezuje. Ugovor o kupovini nastaje tek kada se prodavac i kupac telefonom ili emailom dogovore o ceni, količini i isporuci. Na sajtu se ništa ne plaća.",
    ),
    h2("Cene"),
    p(
      "Sve cene su u dinarima (RSD) i sadrže PDV. Iznos u zahtevu je okvirni iznos; konačnu cenu potvrđujemo pri dogovoru.",
    ),
    h2("Načini plaćanja"),
    p("Plaćanje pouzećem ili uplatom na račun."),
    p("[PLACEHOLDER: kako se izdaju račun i predračun]"),
    h2("Isporuka"),
    p(
      "Isporuka i njena cena se dogovaraju telefonom za svaku porudžbinu. Više o tome pročitajte na stranici ",
      link("Dostava i preuzimanje", "/dostava"),
      ".",
    ),
    h2("Pravo na odustanak"),
    p(
      "Ako kupujete kao fizičko lice (potrošač), imate pravo da odustanete od ugovora zaključenog na daljinu u roku od 14 dana od dana kada vam je roba predata, bez navođenja razloga.",
    ),
    p(
      "Izjavu o odustanku pošaljite na [PLACEHOLDER: email i adresa za odustanak]. Robu vratite najkasnije u roku od 14 dana od dana slanja izjave. Troškove vraćanja robe snosi [PLACEHOLDER: kupac ili prodavac]. Novac, uključujući troškove isporuke, vraćamo najkasnije u roku od 14 dana od dana prijema izjave o odustanku.",
    ),
    p("[PLACEHOLDER: procena troška vraćanja glomazne robe (palete, džakovi) koja ne može da se vrati poštom]"),
    p("[PLACEHOLDER: obrazac za odustanak – prilaže se uz isporuku]"),
    h2("Izuzeci od prava na odustanak"),
    ul(
      "roba proizvedena po vašim posebnim zahtevima, na primer sečena na meru ili boja tonirana po porudžbini",
      "roba koja se posle isporuke, zbog svoje prirode, nerazdvojivo meša sa drugom robom",
      "[PLACEHOLDER: ostali izuzeci koje potvrdi klijent ili pravnik]",
    ),
    p("Pravo na odustanak nemaju kupci koji kupuju kao firma (pravno lice ili preduzetnik)."),
    h2("Reklamacije"),
    p("Kako se podnosi reklamacija i u kom roku je rešavamo, pročitajte na stranici ", link("Reklamacije", "/reklamacije"), "."),
    h2("Vansudsko rešavanje sporova"),
    p(
      "Ako spor ne rešimo dogovorom, potrošač može da pokrene postupak vansudskog rešavanja potrošačkog spora pred telom sa liste koju vodi ministarstvo nadležno za zaštitu potrošača.",
    ),
    p("[PLACEHOLDER: naziv i kontakt tela za vansudsko rešavanje potrošačkih sporova]"),
    h2("Prodavac"),
    p("[PLACEHOLDER: naziv firme, adresa sedišta, matični broj, PIB, telefon i email]"),
  ],
};

const privatnost: InfoPage = {
  slug: "privatnost",
  title: "Politika privatnosti",
  description:
    "Ko obrađuje vaše podatke iz zahteva, u koju svrhu, kome ih dostavljamo, koliko ih čuvamo i koja su vaša prava.",
  body: [
    p(APPROVAL_MARK),
    h2("Ko obrađuje podatke"),
    p(
      "Rukovalac podacima je [PLACEHOLDER: naziv firme, adresa sedišta, matični broj i PIB]. Za pitanja o vašim podacima pišite na [PLACEHOLDER: email].",
    ),
    h2("Koje podatke prikupljamo"),
    p("Kada pošaljete zahtev, prikupljamo:"),
    ul(
      "ime i prezime, broj telefona i adresu dostave",
      "email adresu i napomenu, ako ih upišete",
      "naziv firme i PIB, ako poručujete kao firma",
      "proizvode i količine iz zahteva",
    ),
    p(
      "Ime i prezime, telefon i, za dostavu, adresa potrebni su da bismo obradili zahtev; bez njih zahtev ne možemo primiti. Ne prikupljamo JMBG ni podatke o platnim karticama.",
    ),
    h2("Svrha i pravni osnov"),
    p(
      "Podatke koristimo da bismo vas kontaktirali radi dogovora o zahtevu i da bismo isporučili robu. Pravni osnov je preduzimanje radnji na vaš zahtev pre zaključenja ugovora i izvršenje ugovora.",
    ),
    p(
      "Radi zaštite obrasca od zloupotrebe, pri slanju zahteva beležimo vašu IP adresu u pseudonimizovanom (heširanom) obliku i brišemo je najkasnije posle 30 dana. Pravni osnov je naš legitimni interes.",
    ),
    p("[PLACEHOLDER: serverski logovi hostinga – šta beleže i koliko dugo se čuvaju]"),
    h2("Kome dostavljamo podatke"),
    p("Podatke obrađuju samo pružaoci usluga koji nam omogućavaju rad sajta:"),
    ul(
      "hosting sajta: [PLACEHOLDER: naziv i zemlja]",
      "baza podataka: [PLACEHOLDER: naziv i zemlja]",
      "slanje obaveštenja emailom: [PLACEHOLDER: naziv i zemlja]",
      "poštansko sanduče prodavnice: [PLACEHOLDER: provajder i zemlja]",
    ),
    p("[PLACEHOLDER: osnov za prenos podataka van Srbije, ako se neki pružalac nalazi u inostranstvu]"),
    p("Vaše podatke ne prodajemo i ne koristimo ih za reklame."),
    h2("Koliko dugo čuvamo podatke"),
    p(
      "Podatke iz zahteva čuvamo 12 meseci. Posle toga brišemo ime, telefon, adresu, email, podatke o firmi i napomenu, a broj zahteva i stavke zadržavamo radi evidencije.",
    ),
    p("[PLACEHOLDER: duži rok, ako ga traže računovodstveni propisi]"),
    h2("Kolačići i mapa"),
    p(
      "Sajt ne koristi kolačiće za praćenje ni za reklame. Izabrane proizvode pamti samo vaš pregledač, najduže 30 dana od poslednje posete.",
    ),
    p(
      "Mapa na stranici ",
      link("Kontakt", "/kontakt"),
      " učitava se sa Google servera tek kada kliknete „Prikaži mapu”. Tada Google prima vašu IP adresu i može da postavi svoje kolačiće.",
    ),
    h2("Vaša prava"),
    p("Imate pravo da tražite:"),
    ul(
      "pristup svojim podacima i njihovu kopiju",
      "ispravku netačnih podataka",
      "brisanje podataka",
      "ograničenje obrade",
      "prenos podataka drugom rukovaocu",
    ),
    p("Imate i pravo na prigovor na obradu zasnovanu na legitimnom interesu. Zahtev pošaljite na [PLACEHOLDER: email]."),
    p(
      "Ako smatrate da vaše podatke obrađujemo suprotno zakonu, možete podneti pritužbu Povereniku za informacije od javnog značaja i zaštitu podataka o ličnosti (",
      link("www.poverenik.rs", "https://www.poverenik.rs/"),
      ").",
    ),
  ],
};

export const placeholderPages: Record<InfoPageSlug, InfoPage> = {
  kontakt,
  "o-nama": oNama,
  dostava,
  reklamacije,
  "uslovi-kupovine": usloviKupovine,
  privatnost,
};
