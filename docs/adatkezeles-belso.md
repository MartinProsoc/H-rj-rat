# Belső adatkezelési dokumentáció és változáskezelés

Felülvizsgálati alapállapot: 2026. december 3. Ez fejlesztői és üzemeltetési útmutató, nem a nyilvános GDPR-tájékoztató helyettesítője. Nem tartalmazhat jelszavakat, API-kulcsokat, olvasói adatokat vagy mentéseket; a repository hozzáférési szintje szerint látható.

## Döntés minden fejlesztés előtt

- Nincs adatkezelési hatás (dizájn, SEO, működést nem érintő hibajavítás): a jogi dokumentumhoz nem nyúlunk.
- Helyesírási: kizárólag nyelvi/formai javítás, jogok és kötelezettségek változatlanok.
- Pontosítás: a meglévő adatkezelés pontosabb ismertetése, érdemi változás nélkül. Ha a pontosítás az érintett döntését vagy joggyakorlását érdemben befolyásolja, érdeminek kell tekinteni.
- Érdemi: új cél, adatfajta, jogalap, címzett, adattovábbítás, megőrzési idő vagy jelentős jog-/hozzáférés-változás. A nyilvános dokumentumot időben aktualizálni kell; új cél esetén az új célú adatkezelés előtt kell tájékoztatni. A kategóriát ember ellenőrzi, nem szöveghasonlósági algoritmus.

## Technikai nyilvántartás

| Terület | Megvalósítás / megőrzés | Ellenőrzés |
|---|---|---|
| Fiók és hitelesítés | D1 users, sessions, login_tokens; hj_session 90 nap, hj_state 10 perc; link 15 perc; inaktivitás 365 nap és előzetes figyelmeztetés | src/index.js |
| Közösségi funkciók | comments, reports, favorites, news_reports; hibajelzések 90 nap; fióktörléskor kapcsolódó adatok törlése | src/index.js |
| Hozzáférés | account_access, account_access_log; naplók legfeljebb 90 nap és fióktörléskor törlődnek | src/account-access.js |
| Hírértesítő | newsletter_consent: időpont és szövegverzió; aktív rekord törlése leiratkozáskor; notified és leiratkozási azonosító | src/index.js |
| Tájékoztatási levelek | policy_notified, manual_policy_sent; admin-jóváhagyás, napi küldési keret | src/index.js, src/manual-policy-mail.js |
| Helyi böngészőtárolás | látott megállók, visszatérési cím, értesítési verzió; szerkesztőnél munkapéldány/beállítások | public/olvaso.js, public/tajekoztato.js, public/szerkeszto.js |
| Szolgáltatók | Cloudflare, Resend, Google; a tényleges beállításokat, DPA-kat, adattovábbítást, naplózást és mentési megőrzést rendszeresen ellenőrizni kell | Cloudflare és szolgáltatói adminfelületek; nem igazolt éles beállítások |

A nyilvános tájékoztatóban marad az érintettek számára szükséges összes információ: cél, adatkategóriák, jogalap, megőrzés, címzettek, továbbítás, jogok, kapcsolat. A technikai mezőnevek, implementációs változások és belső hibakeresés részletei itt követhetők. Az adminisztrátori felülvizsgálat során az éles konfigurációt is ellenőrizni kell.

## Verziózás

A két manifestben a `revizio` minden törzsszöveg-változásnál új; a `verzio` csak érdemi változáskor új. A `kategoria` és a `megjegyzes` az aktuális revízióhoz, a `hatalyos` és `valtozasok` a legutóbbi érdemi értesítéshez tartozik. A lenyomat ellenőrzi, hogy az összefoglaló a jelenlegi törzsszöveghez tartozik, nem indít értesítést.

A dokumentum HTML-jének módosítása után, tiszta (a korábbi verziót tartalmazó) HEAD-ről:

```sh
python scripts/policy-summary.py adatvedelem --category helyesirasi --revision 2026-12-03.2 --note "Elírás javítása"
python scripts/policy-summary.py adatvedelem --category pontositas --revision 2026-12-03.3 --note "A meglévő folyamat pontosítása"
python scripts/policy-summary.py adatvedelem --category erdemi --revision 2026-12-03.4 --effective "A közzétételtől" --item "Az érintettek számára lényeges változás" --note "Új adatkezelési folyamat"
```

A példák egymást követő, külön revíziókra vonatkoznak; minden esetben a tényleges dátumot, egyedi revíziót és valós indokot kell megadni. A script archiválja a HEAD korábbi dokumentumát, frissíti az archívum jegyzékét és a manifestet. Ezeket a HTML-lel együtt kell commitolni. A felhasználási feltételekhez a név `feltetelek`. A szerzői jogi tájékoztatóhoz jelenleg külön Git-verzióelőzmény tartozik, a két értesítési csatorna nem figyeli.

## Adminisztrátori ellenőrzés

A Moderálás oldalon 90 naponta esedékes felülvizsgálat jelzése és elvégzettként rögzítése érhető el. Ellenőrizni kell a fenti adatkezelések tényleges működését, megőrzést, szolgáltatókat, hozzáférést, hozzájárulásokat, biztonsági mentéseket és érintetti kérelmeket. Ez a rögzítés nem vált ki értesítést. Az érdemi változást nem lehet a következő időszakos ellenőrzésig halasztani.

A felugró ablak az érdemi verziót jegyzi meg, nem jogi hozzájárulást. Az adatvédelmi levél külön admin-jóváhagyással indul; a kézi adatkezelési körlevél továbbra is használható. Ha a napi küldési ciklus vagy a keret miatt nem biztosítható az időben történő tájékoztatás, a változás hatálybalépését vagy más megfelelő értesítési módot külön kell megszervezni.

## Képengedélyek és incidensek

- Képengedélyek: az egyedi hírek draft/live JSON-jában a belső jogosult és igazolás adatai, az `image_rights_proof` táblában a legfeljebb 1 MB-os igazoló dokumentum. Jogosult szerkesztők és adminisztrátorok tölthetik le; nyilvános API a belső adatokat nem adja ki. A bizonyíték csak szükséges személyes adatot tartalmazzon. A mentett draft/live hivatkozás védi a fájlt a törléstől. A nem hivatkozott fájlokat a jogi megőrzési igény ellenőrzése után töröld az adminfelületen. Az adatmegőrzést és a D1 mentésekben való fennmaradást is felül kell vizsgálni.
- Incidensek: `privacy_incidents`, `privacy_incident_history`, kizárólag admin. Tények, kockázat, hatások, intézkedések, döntések, időpontok. Az előzményeket a változtatások bizonyíthatósága érdekében őrizzük; ne rögzíts felesleges személyes adatokat. A 72 órás viszonyítás a tudomásszerzéstől számít, nem az esemény időpontjától; a bejelentés ne várjon a határidő végéig. A hatósági és érintetti tájékoztatást az adatkezelő külön intézi. Legalább évente és az ügy lezárásakor felülvizsgálandó, meddig szükséges a megőrzés; ha már nem szükséges, az aktuális és történeti rekordokat együtt, dokumentált döntéssel kell törölni vagy anonimizálni a D1-ben. A mentési és helyreállítási folyamatban is gondoskodni kell a törlés érvényesítéséről.
- Lásd a `docs/adatkezelesi-nyilvantartas.md` fájlt is. A nyilvántartás az éles szolgáltatói feltételekkel és a tényleges szervezési intézkedésekkel együtt ellenőrizendő.

## NAIH-bejelentés előkészítése és biztonsági felülvizsgálat (2026-12-03)

Az incidens mentése után a Megfelelés felületen a „NAIH-bejelentés tervezete (.txt)” gomb az aktuálisan mentett adatokból, adminisztrátori jogosultsággal, közvetlen letöltésre készít UTF-8 szöveges dokumentumot. A GDPR 33. cikk (3) szerinti adatokat, kapcsolattartást, a tudomásszerzést, a 72 órás viszonyítási időpontot, a késedelem indokát, részleges bejelentés jelzését, a kockázatot, a következményeket és intézkedéseket tartalmazza. A hiányzó adatokat jelöli, nem találja ki. Nem hivatalos hatósági nyomtatvány, nem küld adatot a NAIH-nak, nem állítja át a bejelentési státuszt. A letöltött fájlt bizalmasan kell kezelni, a benyújtás előtt ellenőrizni és a [NAIH rendszerében](https://dbn-online.naih.hu/) a szükséges adatokat megadni. A hatóság visszaigazolását külön kell rögzíteni. A generálás nem indokolhatja a bejelentés késleltetését.

Forráskód-ellenőrzés: kriptográfiailag véletlen belépési/munkamenet-tokenek és SHA-256 lenyomatok, HttpOnly/Secure/SameSite sütik, szerveroldali szerepkör-ellenőrzés, eredetellenőrzés, paraméterezett SQL, biztonsági fejlécek, nem nyilvános képengedélyek és incidensadatok, fióktörléshez kötött kapcsolódó adatok törlése. A felülvizsgálat során a belépő token felhasználása atomi DELETE RETURNING műveletre változott; a lejárt tokenek, munkamenetek és korlátozási rekordok napi takarítást kaptak; szigorúbb Google-azonosító és megerősített e-mail ellenőrzés, hibás süti kezelése és a munkatársi oldalak biztonsági fejlécének pótlása került be.

Nyitott üzemeltetési ellenőrzések: Cloudflare/GitHub/Google és kapcsolódó postafiókok többtényezős hitelesítése; külön Hírjárat-adminisztrátori második faktor jelenleg nincs kikényszerítve; a munkamenet maximális ideje 90 nap, a kiemelt szerepkörök rövidebb munkamenete javasolt; éles Cloudflare WAF és rate limit, naplómegőrzés és titokkezelés, D1 hozzáférések és mentések, visszaállítási próba, tényleges szerepkörös hozzáférés és fióktörlés tesztelése. A forráskód felülvizsgálata nem penetrációs teszt, nem igazolja az éles konfigurációt vagy a GDPR 32. cikkének teljes körű teljesülését.

## Kétlépcsős azonosítás és munkamenetkezelés

A `src/account-security.js` a TOTP (RFC 6238, SHA-1, 6 számjegy, 30 mp) hitelesítést kezeli. Az adminisztrátorok, szerkesztők és moderátorok kötelezően használják; a többiek választhatják. A teljes jogosultság szerveroldali ellenőrzéshez kötött; a korlátozott munkamenet csak a hitelesítés befejezésére szolgál. Sikeres második faktor után a session token cserélődik, az előző megszűnik. Munkatárs: legfeljebb 12 óra; olvasó: legfeljebb 90 nap; friss elsődleges hitelesítés / függő állapot: 10 perc. Az átállás a régi munkatársi munkameneteket érvényteleníti a jogosultság-ellenőrzésben. A szerepkör megváltoztatása és a felfüggesztés törli a munkameneteket.

D1: `account_mfa` AES-256-GCM-mel védett kulcs és utolsó elfogadott időlépés; `mfa_recovery` 128 bit entrópiájú, egyszer használatos kódok SHA-256 lenyomata; `session_security` eszköz általános címkéje, belépési idő, hitelesítési verzió és rövid életű titkosított beállítási kulcs; `mfa_attempts` fiókszintű, atomi 5 próbálkozás / 5 perc korlát. A lejárt állapotokat napi feladat törli. A QR-kód helyben készül; külső szolgáltatásnak nem küldjük a kulcsot. A biztonsági e-mail szolgáltatási levél, korlátozott gyakorisággal, kulcsot vagy kódot nem tartalmaz. Régi olvasói munkameneteknél a böngészőcímke még nem ismert; az összes többi munkamenet lezárható. A fióktörlés a biztonsági táblákat is törli.

**Élesítés előfeltétele:** az önálló, véletlen 32 bájtos `MFA_ENCRYPTION_KEY` Cloudflare Worker secret legyen beállítva az éles környezetben, 64 hexadecimális karakterként. Sem GitHubra, sem chatbe, sem a nyilvános konfigurációba nem kerülhet. A tulajdonos védett, külön helyen őrizzen biztonsági másolatot a kulcsról. Ne változtasd meg önkényesen: az meglévő TOTP-kulcsokat olvashatatlanná teheti. Előzetesen védd a Cloudflare, Google, GitHub és adminisztrátori postafiókot többtényezős azonosítással. Kulcs hiányában az új munkatársi belépés nem fejezhető be. Ez szándékos, nincs e-mailes MFA-megkerülés. Az eszköz elvesztésekor helyreállítási kóddal lépj be, és friss, teljesen hitelesített munkamenetben cseréld a hitelesítőt; az összes régi kód és többi munkamenet ekkor megszűnik. Ha a kulcs és minden kód elveszett, az üzemeltetői helyreállítás külön, dokumentált személyazonosság-ellenőrzést és D1-ben végzett adminisztratív beavatkozást igényel; ilyen nyilvános reset végpont nincs.
