# Hírjárat weboldal

Oldal a hirjarat.hu-ra. A nyitóoldal a hónap metrótérképe, alatta a megállók (hírek) forrással. Az olvasók fiókot nyithatnak (e-mail vagy Google), hozzászólhatnak a megállókhoz, elmenthetik őket, és kérhetnek értesítőt az új térképről. Minden ingyenes szolgáltatáson fut (Cloudflare, Resend).

## Fájlok

| Fájl | Mire való |
|---|---|
| `public/index.html` | Nyitóoldal: térkép, jelmagyarázat, megállók, Instagram-gomb |
| `public/terkep.js` | Kirajzolja a térképet a `public/adatok/terkep.json`-ból, a megállók alá a Mentés gombot és a hozzászólásokat |
| `public/belepes.html`, `fiok.html`, `moderacio.html` (+ `*-oldal.js`, `fiok.js`) | Belépés, Fiókom, hozzászólások moderálása |
| `src/index.js` | A szerver (Cloudflare Worker): belépés, hozzászólások, mentések, értesítő. Az adatbázis (D1) tábláit magától létrehozza. |
| `public/adatvedelem.html` | Adatkezelési tájékoztató |
| `public/adatok/terkep.json` | A tartalom: a Hírjárat-szerkesztő biztonsági mentése. Most a kitalált októberi minta van benne. |
| `public/rolunk.html` | Rólunk, hozzászólási szabályok, kapcsolat |
| `public/style.css`, `favicon.svg`, `404.html`, `_headers` | Megjelenés, ikon, hibaoldal, Cloudflare-beállítás |

## Közzététel

A Cloudflare ebből a GitHub-tárolóból építi az oldalt: minden `main`-re kerülő változás után pár percen belül élesben van.

Első beállítás a Cloudflare-en: Create an app → Continue with GitHub → ez a tároló. Build parancs nincs, a deploy parancs `npx wrangler deploy` (a beállítás a `wrangler.jsonc`-ben van). Amikor a hirjarat.hu bejegyzése végleges, a projektben add hozzá saját domainként; a Cloudflare megmutatja, milyen névszervereket kell beállítani.

## Havi frissítés

1. A Hírjárat-szerkesztőben: **Biztonsági mentés** (letölt egy `hirjarat-mentes-ÉÉÉÉ-HH-NN.json` fájlt).
2. Nevezd át `terkep.json`-ra, és cseréld le vele a `public/adatok/terkep.json`-t (GitHubon: `public/adatok` mappa → Add file → Upload files), vagy dobd be a Hírjárat projektbe, és Claude feltölti.

Az oldal mindig a legújabb hónapot mutatja, a korábbiak a „Korábbi térképek” listából érhetők el.

Amit a weboldal kihagy: a szerkesztőben piszkozatnak jelölt megállókat, és minden szöveget, amelyben még `[szögletes zárójeles]` helyőrző van (például `[MÉDIUM]`). Az Instagram-gomb akkor jelenik meg, ha a szerkesztőben a fióknév ki van töltve.

Figyelem: a biztonsági mentésbe a feltöltött képek is belekerülnek, ezért nagy lehet. A Cloudflare egy fájlnál legfeljebb 25 MB-ot enged.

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

## Az adatkezelési tájékoztató módosítása

1. Írd át a `public/adatvedelem.html`-t, és benne a „Hatályos:” dátumot.
2. A `public/adatok/adatvedelem-valtozas.json`-ban írd át a `verzio`-t (pl. a mai dátumra), a `hatalyos` dátumot, és a `valtozasok` listába írd be röviden, mi változik.

3. Élesítés után a Moderálás oldal tetején megjelenik a változás és a címzettek száma. A **Jóváhagyom, mehet a levél** gombbal indítod a kiküldést.

A jóváhagyás utáni reggel 8-kor (UTC) az oldal minden fióknak levelet küld a változásról, a napi keretből (lásd fent), a tájékoztató linkjével. Akik a változás után regisztráltak, nem kapnak levelet. Ha a változás új adatkezelési célt vagy új adatfeldolgozót hoz, érdemes legalább pár nappal a hatálybalépés előtt kiküldeni.

## Teendők

- [x] Kapcsolat rész kitöltése a `public/rolunk.html`-ben (support@hirjarat.hu).
- [ ] A minta lecserélése az első valódi havi mentésre.
- [x] A hirjarat.hu a Cloudflare-en van (névszerverek átírva).
- [x] A `hirjarat` Worker-hez saját domainként: `hirjarat.hu` és `www.hirjarat.hu`.
- [x] Cloudflare Email Routing: `support@` és `info@hirjarat.hu` → Gmail.
- [x] Resend: fiók, a `hirjarat.hu` domain hitelesítése, `RESEND_API_KEY` secret.
- [x] Google belépés: OAuth kliens, `GOOGLE_CLIENT_ID` és `GOOGLE_CLIENT_SECRET` secret.
- [x] `ADMIN_EMAILS` secret a szerkesztő e-mail-címével.
- [ ] Apple-belépés (később; évi 99 dolláros Apple fejlesztői fiók kell hozzá).
