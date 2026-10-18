# Hírjárat weboldal

Oldal a hirjarat.hu-ra. A nyitóoldal a hónap metrótérképe, alatta a megállók (hírek) forrással. Az olvasók fiókot nyithatnak (e-mail vagy Google), hozzászólhatnak a megállókhoz, elmenthetik őket, és kérhetnek értesítőt az új térképről. Minden ingyenes szolgáltatáson fut (Cloudflare, Resend).

## Fájlok

| Fájl | Mire való |
|---|---|
| `public/index.html` | Nyitóoldal: térkép, jelmagyarázat, megállók, Instagram-gomb |
| `public/terkep-rajz.js`, `public/szerkeszto.html` (+ `szerkeszto-oldal.js`) | A térkép rajzolása; a térképszerkesztő |
| `public/terkep.js` | Kirajzolja a térképet a `public/adatok/terkep.json`-ból, a megállók alá a Mentés gombot és a hozzászólásokat |
| `public/belepes.html`, `fiok.html`, `moderacio.html` (+ `*-oldal.js`, `fiok.js`) | Belépés, Fiókom, hozzászólások moderálása |
| `src/index.js` | A szerver (Cloudflare Worker): belépés, hozzászólások, mentések, értesítő. Az adatbázis (D1) tábláit magától létrehozza. |
| `public/adatvedelem.html` | Adatkezelési tájékoztató |
| `public/archivum.html` | Az összes közzétett hónap listája, kereséssel a hírek között (a törölt hónapok nem látszanak). |
| `public/adatok/terkep.json` | Tartalék tartalom, ha a szerver nem válaszol. Most üres, a hónapok a szerkesztőből jönnek. |
| `public/rolunk.html` | Rólunk, hozzászólási szabályok, kapcsolat |
| `public/style.css`, `favicon.svg`, `404.html`, `_headers` | Megjelenés, ikon, hibaoldal, Cloudflare-beállítás |

## Közzététel

A Cloudflare ebből a GitHub-tárolóból építi az oldalt: minden `main`-re kerülő változás után pár percen belül élesben van.

Első beállítás a Cloudflare-en: Create an app → Continue with GitHub → ez a tároló. Build parancs nincs, a deploy parancs `npx wrangler deploy` (a beállítás a `wrangler.jsonc`-ben van). Amikor a hirjarat.hu bejegyzése végleges, a projektben add hozzá saját domainként; a Cloudflare megmutatja, milyen névszervereket kell beállítani.

## Havi frissítés

A legegyszerűbb a **Térképszerkesztő** a weboldalon (`/szerkeszto.html`, a Fiókom oldalról is elérhető; csak az `ADMIN_EMAILS`-ben szereplő címekkel):

1. **+ Új hónap**: év és hónap, a négy vonal (Politika, Gazdaság, Tudomány, Kultúra) magától létrejön.
2. **+ Új megálló**: nap, rövid név, vonal (kettő = átszállás), 1–2 mondat, forrás. A térképet az oldal magától rendezi el (a vonalak oszlopok, a megállók időrendben).
3. **Közzététel**: ettől látszik az oldalon. Ha ez a legújabb hónap, másnap reggel értesítőt kapnak a feliratkozók. A **Visszavonás** elrejti.

**Egy gombbal a claude.ai-os Hírjárat-szerkesztőből:** ott a Közzététel fülön (vagy a „Kiadás és mentések” résznél) a **Küldés a weboldalra** gomb megnyitja ezt az oldalt, a hónap térképével a linkben (`#kuldes=…`, tömörítve, képek nélkül). Az oldal tetején megjelenik, mi érkezett, és a **Közzététel** gombbal élesíted (vagy piszkozatként mented). Ha a böngésző nem nyit új lapot, a szerkesztőből kimásolt link a „Link beillesztése” gombbal is megadható. Belépés nélkül az oldal megjegyzi a küldött hónapot, és belépés után felajánlja.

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

Az értesítő minden nap 8:00-kor (UTC) megnézi, van-e új hónap a `terkep.json`-ban, és ha igen, naponta legfeljebb 80 feliratkozónak küld levelet (a többieknek a következő napokon megy). A mintáról nem küld. A napi adag a `NOTIFY_DAILY_MAX` változóval állítható.

Helyi kipróbálás: `npx wrangler dev --var DEV_LOGIN_LINKS:1 --var ADMIN_EMAILS:te@pelda.hu`. Ha nincs Resend-kulcs, a belépő link a belépés oldalon jelenik meg.

## Hozzászólás-szűrő

A `src/szuro.js` figyeli a durva és gyűlöletkeltő szavakat (magyarul és angolul), a linkeket, az e-mail-címeket, a telefonszámokat és a csupa nagybetűs szöveget. A fennakadt hozzászólás rejtve mentődik, és a Moderálás oldal tetején jelenik meg: **Megjelenhet** vagy **Törlés**. A sértő vagy a szerkesztőségnek fenntartott megjelenő nevet (Hírjárat, admin, moderátor, szerkesztő…) az oldal elutasítja; a szerkesztőre (`ADMIN_EMAILS`) ez nem vonatkozik. A szólisták a fájl elején bővíthetők.

## Az adatkezelési tájékoztató módosítása

1. Írd át a `public/adatvedelem.html`-t, és benne a „Hatályos:” dátumot.
2. A `public/adatok/adatvedelem-valtozas.json`-ban írd át a `verzio`-t (pl. a mai dátumra), a `hatalyos` dátumot, és a `valtozasok` listába írd be röviden, mi változik.

3. Élesítés után a Moderálás oldal tetején megjelenik a változás és a címzettek száma. A **Jóváhagyom, mehet a levél** gombbal indítod a kiküldést.

A jóváhagyás utáni reggel 8-kor (UTC) az oldal minden fióknak levelet küld a változásról, a napi keretből (lásd fent), a tájékoztató linkjével. Akik a változás után regisztráltak, nem kapnak levelet. Ha a változás új adatkezelési célt vagy új adatfeldolgozót hoz, érdemes legalább pár nappal a hatálybalépés előtt kiküldeni.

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
