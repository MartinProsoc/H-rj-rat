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

A főoldalon a **Vezess végig a hónapon** gomb egyesével mutatja a híreket, az Explorer hírpaneljének Előző/Következő gombjaival és az aktuális megállót kiemelő térképpel. Indításkor a fókusz a panelen belül marad; az utolsó hírnél a Következő helyett használható Befejezés gomb jelenik meg. A befejezés, a panel bezárása vagy a témaszűrő választása kilép a vezetett nézetből. Explorer nélkül az eredeti önálló olvasási vezérlők működnek.

A **Megosztókártya** minden hírnél letölthető 1080×1350-es PNG-t készít címmel, dátummal, rövid összefoglalóval, forrással és térképrészlettel. Hosszú szöveget a képen három pont rövidít. A megálló közvetlen linkje másolható, és támogatott böngészőben a kép a rendszer megosztómenüjével is továbbítható. A funkciók a `public/olvasas.js` és `public/olvasas.css` fájlokban vannak; a meglévő olvasói eszközöket az `olvaso.js` tartalmazza. Böngészős ellenőrzés Windowson, telepített Chrome-mal: `node tests/olvasas.test.cjs` (helyi mintaadatokkal).

Az **Explorer** a kiválasztott, eredeti hírkártyát asztali oldalsó panelbe, legfeljebb 1000 px szélességen alsó panelbe helyezi. A kártya eseménykezelői, mentései, hozzászólásai és hibajelzése változatlanul működnek. A bezárás visszateszi a kártyát az időrendi listába. A témaszűrő minden útvonalat és megállót megtart, a többi témát csak halványítja; a szerkesztő továbbra is ugyanazt a térképrajzolót használja. A kiemelt belépési pont a `star`/`breaking` jelölést, ennek hiányában az időrend utolsó hírét használja. A vezetett utazást a meglévő `HJJourney` vezérli.

Asztali nézetben a hírpanel a normál oldalgörgetést használja, nincs külön belső görgetősáv vagy a teljes kártyát körülvevő anchor-keret. A térkép az oszlopa szélességéhez illeszkedik, a panel nyitásakor és bezárásakor újraméreteződik. A másolás, megosztókártya és mentés egy közös eszközsorban található. A forráslinkek a webhely nevét mutatják; a teljes eredeti URL a link célja és címe marad.

Mobilon a hónap és a téma egyetlen választósorban jelenik meg; asztali nézetben a témagombok maradnak. A témaválasztók ugyanazt a szűrőt használják. A teljes térkép a kezdőnézetben vágás nélkül elfér, a részletek a + gombbal nagyíthatók. A szűrés önmagában nem nyit hírpanelt, ha még nem választott az olvasó megállót.

A mobilos hírpanel a tetején lévő fogantyúnál vagy fejlécnél húzható: felfelé pöccintve kitölti a böngésző látható képernyőjét, nagyobb lefelé húzással vagy gyors lefelé pöccintéssel bezárul. A lassú, részleges, megállított lehúzás visszapattan az eredeti méretre. A hír legtetejéről indított lefelé húzás a tartalmon is ugyanezt teszi; a szöveg közepén vagy felfelé húzva megmarad a normál tartalomgörgetés. Gombok, linkek és beviteli mezők nem indítanak panelhúzást. Kis, oldalirányú vagy megszakított mozdulat nem vált nézetet. A fogantyúra koppintva a két méret között lehet váltani; fókuszban a fel nyíl nagyít, a le nyíl vagy Escape bezár. Teljes méretben a háttéroldal zárolt, a fókusz a panelen marad, a meglévő jelentési és megosztási ablakok megnyithatók. Bezáráskor, hónapváltáskor és asztali nézetre váltáskor a zárolás megszűnik.

Explorer böngészős ellenőrzés (Node 22+, Windows és Chrome): `node tests/explorer.test.cjs`. Vizsgálja az eredeti kártya megőrzését, az útvonalgeometriát, átszállásokat, szűrést, billentyűzetet, érintéses kiválasztást, nagyítást, mélylinket, önálló cikklinket, az asztali hírpanelt, a mobilos választósort és teljes kezdőtérképet, valamint kilenc szélességet 320–1648 px között, világos/sötét módban. Helyben szimulált belépett olvasóval ellenőrzi a mentést és visszavonását is. A `HJ_MAP_DATA` környezeti változóval helyi, nyilvános API-formátumú JSON is megadható; az adatfájlt nem módosítja. A képek a munkapéldány melletti `output/explorer-check` mappába kerülnek. A teszt nem jelentkezik be éles fiókba és nem küld éles hozzászólást vagy hibajelzést.

Olvasói funkciók: mobilon a teljes képernyős nagyító 200%-ról indul; a jelmagyarázat gombjai együtt szűrik a térképet és a hírkártyákat. A kártyák közvetlen, hónapot is tartalmazó linkje másolható. Az „Új” jelzés az adott böngészőben, a hónap előző megnyitása óta hozzáadott azonosítókat mutatja; első látogatáskor nincs jelölés. Tárolótörléskor ez az előzmény elvész.

A belépett olvasók hibajelzéseket küldhetnek (legfeljebb 1000 karakter, óránként 10). A Moderálás oldalon a szerkesztő látja és megoldottnak jelölheti őket; a napi feladat 90 nap után törli, a fióktörlés azonnal eltávolítja őket. Az adatbázistábla automatikusan létrejön.

A jogi dokumentumok verziózásáról lásd a `docs/adatkezeles-belso.md` dokumentumot. A `revizio` minden törzsszöveg-módosításkor változik; a `verzio` csak érdemi módosításkor. A dokumentumlenyomat kizárólag az összefoglaló integritását ellenőrzi.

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

A `tajekoztato.js` kizárólag a manifestben szereplő érdemi értesítési verziót figyeli, nem a szöveg lenyomatát. Első látogatáskor tájékoztat, később csak új értesítési verzió esetén. A bezárás helyi megjegyzés, nem hozzájárulás. A korábbi szövegek a `/jogi-elozmenyek` oldalon érhetők el.

1. Vizsgáld meg, hogy a fejlesztés változtat-e az adatkezelésen. Ha nem, ne módosítsd a jogi dokumentumot.
2. Ha szükséges a szövegjavítás, módosítsd a megfelelő HTML-t, majd futtasd a `scripts/policy-summary.py` parancsot a választott kategóriával, új revízióval és rövid indokkal (példák a belső útmutatóban). A JSON-t ne írd át kézzel. A script archiválja a HEAD-ben szereplő előző változatot.
3. Érdemi változásnál új értesítési verzió jön létre. A Moderálás oldalon az adminisztrátor ellenőrzi a címzetteket, a hatálybalépést és a levél szövegét, majd szükség esetén jóváhagyja a kiküldést. A kisebb javítások nem hoznak létre új levelet vagy felugró értesítést.
4. A felülvizsgálati állapotot az adminisztrátor a Moderálás oldalon rögzítheti; 90 nap után újabb felülvizsgálat esedékes. Ez nem késleltetheti az érdemi változások időben történő közlését.

A jóváhagyás után a napi, 08:00 UTC-kor futó feladat a keret függvényében küldi az adatkezelési értesítést. Az új adatkezelési célról az érintetteket az új célú adatkezelés megkezdése előtt tájékoztatni kell. Az ütemezés és jóváhagyás nem helyettesíti a megfelelő időzítés emberi ellenőrzését.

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

## Szerkesztőségi megfelelés

A `/megfeleles.html` oldal a hírszerkesztőből és a moderációs központból elérhető. A szerkesztői jogosultságú fiókok az önálló hírek mentett munkapéldányainak és élő változatainak képjogait ellenőrizhetik, igazolásokat tölthetnek fel (PDF, EML, PNG, JPEG, legfeljebb 1 MB) és tölthetnek le. A fájlok nem nyilvánosak; a mentett hivatkozással rendelkező fájl nem törölhető. A jogi bizonyíték szükségességét törlés előtt ellenőrizni kell.

Az incidensnyilvántartást csak adminisztrátor érheti el. Incidens rögzítése, módosítása, története, JSON-exportja és a 72 órás viszonyítási időpont elérhető; külső bejelentést nem küld automatikusan. Éles adatmegőrzés és a kézi törlési eljárás: `docs/adatkezeles-belso.md`. A GDPR 30. cikk szerinti nyilvántartás előkészített változata: `docs/adatkezelesi-nyilvantartas.md`. A nyilvános szerkesztőségi alapelvek: `/szerkesztosegi-alapelvek`.

Célzott regressziós teszt: `node --test tests/compliance.test.mjs`. Az éles D1 és a hozzáférések deploy után ellenőrizendők.

## Fiókbiztonság / 2FA – kötelező élesítési lépés

**Merge előtt** hozz létre az éles Cloudflare Workerben egy Secret típusú `MFA_ENCRYPTION_KEY` változót. A saját gépeden, Pythonban generálj véletlen 32 bájtos kulcsot: `python -c "import secrets; print(secrets.token_hex(32))"`. A 64 hexadecimális karaktert kizárólag a Worker Secret mezőjébe illeszd. Biztonságos, külön helyen őrizd a kulcsot; ne commitold, ne küldd el e-mailben/chatben. A meglévő MFA-kulcsok miatt ne forgasd át adatmigráció nélkül. Ha hiányzik a kulcs, a munkatársi fiókok a második lépésnél nem tudnak belépni.

A Hírjárat a következő belépésnél az adminisztrátoroktól, szerkesztőktől, moderátoroktól TOTP beállítást vagy ellenőrzést kér. Olvasók: Fiókom → Biztonsági beállítások. Menteni kell a tíz egyszer használható helyreállítási kódot. Új telefon: friss teljes belépés (helyreállítási kód is használható) → Hitelesítő alkalmazás cseréje. Az adminisztrátori munkamenetek 12 órásak, az olvasóiak legfeljebb 90 naposak; az eszközök távolról kijelentkeztethetők. A biztonsági értesítések a szolgáltatási e-mail-küldésen keresztül, korlátozott gyakorisággal érkeznek.

Tesztelés: `node --test tests/account-security.test.mjs tests/account-access.test.mjs tests/incident-report.test.mjs` (Node 22+). Az előnézeti Workerben nincs éles D1. Élesítés után külön ellenőrizd az e-mailes és Google-belépést, QR-olvasást, helyreállítást, a munkatársi hozzáférések megtagadását második faktor nélkül, a munkamenet-lezárást és a biztonsági levelek kézbesítését.
