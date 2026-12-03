# Hírjárat weboldal

Oldal a hirjarat.hu-ra. A nyitóoldal a hónap metrótérképe, alatta a megállók (hírek) forrással. Az olvasók fiókot nyithatnak (e-mail vagy Google), hozzászólhatnak a megállókhoz, elmenthetik őket, és kérhetnek értesítőt az új térképről. Cloudflare-en fut (Workers, D1 adatbázis, levélküldés); a Resend tartalék levélküldő.

## Fájlok

| Fájl | Mire való |
|---|---|
| `public/index.html` | Nyitóoldal: térkép, jelmagyarázat, megállók, Instagram-gomb |
| `public/terkep-rajz.js`, `public/szerkeszto.html` (+ `szerkeszto.js`) | A Hírjárat-szerkesztő; admin fiókkal érhető el |
| `public/kiadas.html` (+ `szerkeszto-oldal.js`) | A weboldali térképkiadás és megállókezelés; admin fiókkal érhető el |
| `public/atvetel.html` (+ `szerkeszto-atvetel.js`) | Térkép átvétele a Hírjárat-szerkesztőből, belépés előtti továbbítással |
| `public/terkep.js`, `terkep-nagyito.js` | Kirajzolja a hónap térképét (a szerkesztőből, tartaléknak a `public/adatok/terkep.json`-ból), a megállók alá a Mentés gombot és a hozzászólásokat; a teljes képernyős nagyító |
| `public/belepes.html`, `fiok.html`, `moderacio.html` (+ `*-oldal.js`, `fiok.js`) | Belépés, Fiókom, hozzászólások moderálása |
| `src/index.js` | A szerver (Cloudflare Worker): belépés, hozzászólások, mentések, levelek, a nyitóoldal kezdő adatai és megosztási előnézete. Az adatbázis (D1) tábláit magától létrehozza. |
| `src/szuro.js` | Hozzászólás- és névszűrő (lásd lent) |
| `public/adatvedelem.html`, `adatok/adatvedelem-valtozas.json` | Adatkezelési tájékoztató, és mi változott benne legutóbb (ebből megy a levél) |
| `public/feltetelek.html` | Felhasználási feltételek |
| `public/copyright.html` | Szerzői jogi tájékoztató, engedélykérés és jogfenntartás |
| `public/leiratkozas.html` (+ `leiratkozas.js`) | Leiratkozás az értesítőről egy kattintással, belépés nélkül |
| `public/archivum.html` | Az összes közzétett hónap listája, kereséssel a hírek között (a törölt hónapok nem látszanak). |
| `public/adatok/terkep.json` | Tartalék tartalom, ha a szerver nem válaszol. Most üres, a hónapok a szerkesztőből jönnek. |
| `public/rolunk.html` | Rólunk, hozzászólási szabályok, kapcsolat |
| `public/style.css`, `fonts.css` + `fonts/` | Megjelenés, saját tárhelyről betöltött Barlow betűk |
| `public/favicon.svg`, `apple-touch-icon.png`, `og.png` | Ikonok, megosztási kép |
| `public/404.html`, `_headers`, `robots.txt`, `sitemap.xml`, `llms.txt` | Hibaoldal, biztonsági fejlécek, keresőknek szóló fájlok |

## Közzététel

A Cloudflare ebből a GitHub-tárolóból építi az oldalt: minden `main`-re kerülő változás után pár percen belül élesben van.

Első beállítás a Cloudflare-en: Create an app → Continue with GitHub → ez a tároló. Build parancs nincs, a deploy parancs `npx wrangler deploy` (a beállítás a `wrangler.jsonc`-ben van). Amikor a hirjarat.hu bejegyzése végleges, a projektben add hozzá saját domainként; a Cloudflare megmutatja, milyen névszervereket kell beállítani.

## Havi frissítés

A főoldalon a **Vezess végig a hónapon** gomb egyesével mutatja a híreket, Előző/Következő gombbal és az aktuális megállót kiemelő kis térképpel. Az Összes megálló vagy az utolsó hírnél a Befejezés visszaadja a teljes listát. A témaszűrő választása kilép a vezetett nézetből.

A **Megosztókártya** minden hírnél letölthető 1080×1350-es PNG-t készít címmel, dátummal, rövid összefoglalóval, forrással és térképrészlettel. Hosszú szöveget a képen három pont rövidít. A megálló közvetlen linkje másolható, és támogatott böngészőben a kép a rendszer megosztómenüjével is továbbítható. A funkciók a `public/olvasas.js` és `public/olvasas.css` fájlokban vannak; a meglévő olvasói eszközöket az `olvaso.js` tartalmazza. Böngészős ellenőrzés Windowson, telepített Chrome-mal: `node tests/olvasas.test.cjs` (helyi mintaadatokkal).

Olvasói funkciók: mobilon a teljes képernyős nagyító 200%-ról indul; a jelmagyarázat gombjai együtt szűrik a térképet és a hírkártyákat. A kártyák közvetlen, hónapot is tartalmazó linkje másolható. Az „Új” jelzés az adott böngészőben, a hónap előző megnyitása óta hozzáadott azonosítókat mutatja; első látogatáskor nincs jelölés. Tárolótörléskor ez az előzmény elvész.

A belépett olvasók hibajelzéseket küldhetnek (legfeljebb 1000 karakter, óránként 10). A Moderálás oldalon a szerkesztő látja és megoldottnak jelölheti őket; a napi feladat 90 nap után törli, a fióktörlés azonnal eltávolítja őket. Az adatbázistábla automatikusan létrejön.

A tájékoztatók felugró értesítőjében kézzel megírt összefoglaló jelenik meg. Az adatvédelemhez a `public/adatok/adatvedelem-valtozas.json`, a feltételekhez a `public/adatok/feltetelek-valtozas.json` fájl `valtozasok` listáját szerkeszd. Utána a projekt gyökeréből futtasd: `python scripts/policy-summary.py adatvedelem` vagy `python scripts/policy-summary.py feltetelek`. Ez a jelenlegi dokumentumhoz köti a listát. A dokumentum és a hozzá kötött JSON együtt kerüljön közzétételre. Hiányzó, hibás vagy más szöveghez tartozó összefoglalónál az értesítő továbbra is megjelenik, de csak a teljes dokumentum hivatkozásával. Az összefoglaló módosítása önmagában nem számít új dokumentumváltozatnak. A böngésző a dokumentum teljes szövegét már nem tárolja, a korábbi szövegmásolatot az értesítő bezárásakor eltávolítja.

A **teljes webes térképszerkesztő** a Fiókom oldalról érhető el (`/szerkeszto.html`, az `ADMIN_EMAILS`-ben szereplő fiókokkal). Itt készül a térkép, a carousel, a rendkívüli sztori és a Reels-videó. A mentés automatikus, a szerkesztői képekkel együtt. Korábbi JSON-mentést a fejlécből tölthetsz be. A **Közzététel → Weboldal** panel gombja teszi láthatóvá a megállókat vagy frissíti az élő térképet. A szerkesztői képek és a félkész megállók a munkapéldányban maradnak.

A **Kiadások kezelése** felületen (`/kiadas.html`) elrejthető egy közzétett térkép, és továbbra is elérhető az egyszerű megállószerkesztés:

1. Az **Új hónap** gombbal válaszd ki az évet és a hónapot. A felület létrehozza az adott kiadás kezdő vonalait.
2. **+ Új megálló**: nap, rövid név, vonal (kettő = átszállás), 1–2 mondat, forrás. A térképet az oldal magától rendezi el (a vonalak oszlopok, a megállók időrendben).
3. **Közzététel**: ettől látszik az oldalon. Ha ez a legújabb hónap, másnap reggel értesítőt kapnak a feliratkozók. A **Visszavonás** elrejti.

**Egy gombbal a Hírjárat-szerkesztőből:** a **Küldés a weboldalra** gomb a hónap vonalait és megállóit tömörített, képeket nem tartalmazó linkkel viszi át. Az átvételi oldal megjegyzi a térképet belépés előtt is, majd a `/kiadas.html` felületen mutatja a hónapot és a megállókat. Ellenőrzés után a **Közzététel** gombbal élesítheted, vagy piszkozatként mentheted. Ha a böngésző nem nyit új lapot, a szerkesztőből kimásolt link a „Link beillesztése” gombbal adható meg.

A Hírjárat-szerkesztő „Biztonsági mentés” fájlja is betölthető ugyanott (a „Mentés betöltése” résznél); ilyenkor a saját elrendezése megmarad, amíg nem módosítasz rajta megállót.

A szerkesztő a hónapokat az adatbázisban tárolja. A `public/adatok/terkep.json` (most üres) csak tartalék: ami a szerkesztőben is megvan ugyanarra a hónapra, az nyer, és a szerkesztőben a tárolóból jött hónap el is rejthető.

## Fiókok beállítása

A fiókokhoz ezeket kell egyszer beállítani a Cloudflare-en, a `hirjarat` Worker → Settings → Variables and Secrets alatt (mind **Secret** típusú):

| Név | Mi kerül bele |
|---|---|
| `RESEND_API_KEY` | A Resend API-kulcsa (resend.com, ingyenes: napi 100, havi 3000 levél). A Resendben a `hirjarat.hu` domaint hitelesíteni kell; a megadott DNS-rekordokat a Cloudflare DNS-be kell felvenni. Enélkül nem megy ki a belépő link. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google Cloud Console → APIs & Services → Credentials → OAuth client ID (Web application). Átirányítási címek: `https://hirjarat.hu/api/auth/google/callback`, `https://www.hirjarat.hu/api/auth/google/callback`. Enélkül a Google-gomb hibaüzenetet ad, az e-mailes belépés működik. |
| `ADMIN_EMAILS` | A szerkesztő e-mail-címe (vesszővel több is). Ő látja a Moderálás oldalt, és bármely hozzászólást törölhet. |

Az adatbázist (D1, `hirjarat`) a Cloudflare az első deploykor magától létrehozza. Ha a build mégis D1-hibával áll meg: Storage & Databases → D1 → Create, név `hirjarat`, majd a kapott `database_id`-t írd be a `wrangler.jsonc`-be.

**Hírértesítő.** Az új havi térképek leveleihez a Fiókom oldalon külön jelölőnégyzet és Feliratkozás gomb szükséges. A `newsletter_consent` táblát a Worker automatikusan létrehozza; csak az ebben szereplő aktív hozzájárulások alapján küld a napi feladat. A korábbi `users.notify` érték önmagában nem jogosít küldésre, ezért a meglévő fiókoknak is újra fel kell iratkozniuk. A hozzájárulás időpontját és szövegverzióját rögzítjük; leiratkozáskor vagy fióktörléskor az aktív rekord törlődik. A belépési, inaktivitási és adatkezelési levelek ettől függetlenek.

**Levelek.** A leveleket a Cloudflare küldi (`EMAIL` kötés a `wrangler.jsonc`-ben; Workers Paid csomag és a Compute → Email Service → Email Sending alatt beállított `hirjarat.hu` kell hozzá). Ha az nem megy, a Resend küldi őket. Minden nap 8:00-kor (UTC) indul a napi kör: előbb a jóváhagyott adatvédelmi levél, aztán az inaktív fiókok figyelmeztetése, végül az értesítő a legújabb közzétett hónapról. Naponta legfeljebb 900 levél megy (`MAIL_DAILY_MAX`, a Cloudflare napi 1000-es keretéből 100 marad a belépő linkekre), ebből Resenden legfeljebb 80 (`NOTIFY_DAILY_MAX`). Aki aznap nem fért bele, másnap kapja meg.

Helyi kipróbálás: `npx wrangler dev --var ADMIN_EMAILS:te@pelda.hu`. A levelek ilyenkor nem mennek ki, hanem a `.wrangler/tmp/email/` mappába íródnak, onnan kimásolható a belépő link.

## Hozzászólás-szűrő

A `src/szuro.js` figyeli a durva és gyűlöletkeltő szavakat (magyarul és angolul), a linkeket, az e-mail-címeket, a telefonszámokat és a csupa nagybetűs szöveget. A fennakadt hozzászólás rejtve mentődik, és a Moderálás oldal tetején jelenik meg: **Megjelenhet** vagy **Törlés**. A sértő vagy a szerkesztőségnek fenntartott megjelenő nevet (Hírjárat, admin, moderátor, szerkesztő…) az oldal elutasítja; a szerkesztőre (`ADMIN_EMAILS`) ez nem vonatkozik. A szólisták a fájl elején bővíthetők.

## Az adatkezelési tájékoztató módosítása

A weboldal a `tajekoztato.js` segítségével az adatkezelési tájékoztató és a felhasználási feltételek `<main>` szövegének változását automatikusan felismeri. Az első látogatáskor bemutatja a dokumentumokat, később csak a megváltozottakat jelzi egy bezárható ablakban. A bezárás a böngésző helyi tárolójában jegyzi meg a látott változatot; ez értesítés, nem jogi hozzájárulás. Másik böngészőben, törölt vagy tiltott helyi tárolóval az ablak újra megjelenhet. A dokumentumok saját oldalain nincs felugró ablak. Újabb tájékoztató a `tajekoztato.js` dokumentumlistájában adható hozzá. Az e-mailes értesítés alábbi folyamata ettől függetlenül működik.

1. Írd át a `public/adatvedelem.html`-t, és benne a „Hatályos:” dátumot.
2. A `public/adatok/adatvedelem-valtozas.json`-ban írd át a `verzio`-t (pl. a mai dátumra), a `hatalyos` dátumot, és a `valtozasok` listába írd be röviden, mi változik.

3. Élesítés után a Moderálás oldal tetején megjelenik a változás és a címzettek száma. A **Jóváhagyom, mehet a levél** gombbal indítod a kiküldést.

A jóváhagyás utáni reggel 8-kor (UTC) az oldal minden fióknak levelet küld a változásról, a napi keretből (lásd fent), a tájékoztató linkjével. Ha egymás után több változás is jóváhagyás nélkül maradt, egy levélben mennek ki. A „Nem kell levél” gomb levél nélkül lezárja a változást (például elírás javításakor). Akik a változás után regisztráltak, nem kapnak levelet. Ha a változás új adatkezelési célt vagy új adatfeldolgozót hoz, érdemes legalább pár nappal a hatálybalépés előtt kiküldeni.

## Teendők

- [x] Kapcsolat rész kitöltése a `public/rolunk.html`-ben (support@hirjarat.hu).
- [x] A kitalált minta kivéve a tartalék fájlból.
- [x] A hirjarat.hu a Cloudflare-en van (névszerverek átírva).
- [x] A `hirjarat` Worker-hez saját domainként: `hirjarat.hu` és `www.hirjarat.hu`.
- [x] Cloudflare Email Routing: `support@` és `info@hirjarat.hu` → Gmail.
- [x] Resend: fiók, a `hirjarat.hu` domain hitelesítése, `RESEND_API_KEY` secret.
- [x] Google belépés: OAuth kliens, `GOOGLE_CLIENT_ID` és `GOOGLE_CLIENT_SECRET` secret.
- [x] `ADMIN_EMAILS` secret a szerkesztő e-mail-címével.
- [ ] Apple-belépés (később; évi 99 dolláros Apple fejlesztői fiók kell hozzá).
