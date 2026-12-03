# Adatkezelési tevékenységek nyilvántartása – GDPR 30. cikk

**Állapot:** 2026. december 3., ellenőrzésre előkészített nyilvántartás. Az adatkezelőnek kell jóváhagynia és naprakészen tartania. Nem tartalmaz olvasói személyes adatokat.

**Adatkezelő:** Szabó Martin (Hírjárat.hu), support@hirjarat.hu. Az adatkezelő elérhetőségét az érvényes nyilvános tájékoztató tartalmazza. Esetleges közös adatkezelő, képviselő vagy adatvédelmi tisztviselő alkalmazhatósága ellenőrizendő. A nyilvántartás nem állítja, hogy ilyen tisztségviselő kijelölése kötelező vagy megtörtént.

| Tevékenység, cél | Érintettek és adatkategóriák | Címzettek / hozzáférés | Tervezett törlés vagy megőrzési szempont |
|---|---|---|---|
| Weboldal kiszolgálása, biztonsága és látogatottságmérése | Látogatók: IP-cím, kérés technikai adatai, böngésző/eszköz és összesített statisztika | Cloudflare, üzemeltető | Worker-napló a beállítás szerint, a tájékoztatóban legfeljebb 7 nap; analitika szolgáltatói megőrzés szerint |
| Fiók, hitelesítés, jogosultság | Regisztrált olvasók és munkatársak: fiókazonosító, e-mail, név, Google-azonosító, munkamenet, szerepkör, belépési és aktivitási adatok | Cloudflare; választott Google-belépés; szükség szerint levélküldő; adminisztrátor | Fióktörlés, 365 nap inaktivitás előzetes figyelmeztetéssel; munkamenet legfeljebb 90 nap, belépési link 15 perc |
| Hozzászólás, mentés, jelentés, moderálás | Olvasók: azonosító, nyilvános név és hozzászólás, mentés, jelentés, korlátozás, műveleti napló | Cloudflare; nyilvános hozzászólás és név; jogosult moderátor/admin | Fiók-/tartalomtörlés, hibajelzés és szerepkörnapló legfeljebb 90 nap |
| Önkéntes hírértesítő | Feliratkozók: e-mail, fiókazonosító, hozzájárulás időpontja/verziója, leiratkozási azonosító, kiküldési állapot | Cloudflare, Resend tartalékként, üzemeltető | Aktív hozzájárulás visszavonáskor vagy fióktörléskor; kiküldési lista a következő kiadásig vagy fióktörlésig |
| Szolgáltatási és jogi tájékoztatások | Fiókkal rendelkezők: e-mail, fiókazonosító, küldési nyilvántartás | Cloudflare, Resend tartalékként, admin | Fióktörlés; kézi kampány címzettenkénti nyilvántartása a befejezéskor is törlődik |
| Kapcsolat, hibajelzés és közösségi üzenetek | Megkeresők: név, e-mail, Instagram-felhasználónév, üzenet, csatolmány | Üzemeltető, Cloudflare Email Routing, Gmail; Instagram/Meta saját adatkezelése | Ügy lezárásától legfeljebb 1 év, jogszabályi vagy igazolási szükséglet külön mérlegelendő |
| Képfelhasználás jogszerűségének igazolása | Jogosultak, szerzők, kapcsolattartók: név, forrásjelölés, engedély/kapcsolat adatai és szükséges igazoló dokumentum | Jogosult szerkesztők/admin, Cloudflare; szükség esetén jogszerű címzett | A felhasználás és esetleges jogi igény igazolásához szükséges ideig, rendszeres felülvizsgálat |
| Adatvédelmi incidens dokumentálása és kezelése | Érintettek, bejelentők, közreműködők: az incidens tényei, érintetti/adatkategóriák és szükséges személyes adatok, következmények és intézkedések | Adminisztrátor, Cloudflare; szükség szerint NAIH, érintettek és egyéb jogszerű címzett | A GDPR 33. cikk (5) szerinti igazolási és jogi igényhez szükséges ideig, legalább éves szükségességi felülvizsgálat |

| Fiókbiztonság és második faktor | Olvasók és munkatársak: titkosított TOTP-kulcs, helyreállítási kódok lenyomata, hitelesítési állapot, belépés ideje, általános eszközmegnevezés, próbálkozási számláló | Cloudflare, biztonsági szolgáltatási leveleknél Cloudflare/Resend; a saját munkameneteket a felhasználó látja | Kulcs és kódlenyomat fióktörlésig/cseréig/kikapcsolásig, egyszer használt kód azonnal törlődik; munkamenet törlése kijelentkezéskor/lejáratkor, számlálók és ideiglenes adatok napi takarítással |

## Adattovábbítás, technikai és szervezési intézkedések

- Lehetséges EGT-n kívüli továbbítás a Cloudflare, Resend és a Google szolgáltatásain keresztül. Ellenőrizni kell az adott szerződő felet, feldolgozási szerződést, megfelelőségi határozat vagy általános szerződési feltételek alkalmazhatóságát, alfeldolgozókat, tényleges tárolási helyet és a továbbítási kockázatot. Ezek éles szerződései és konfigurációi nem voltak hozzáférhetők a dokumentum összeállításakor.
- A kódban: HTTPS-re beállított HttpOnly/SameSite sütik, belépési azonosítók lenyomata, egyszer használatos belépő link, szerepkör szerinti hozzáférés, módosító API-k eredetellenőrzése, korlátozott feltöltés, adminisztrátori incidenselőzmény, bizalmas igazolás külön védett API-n, paraméterezett SQL.
- Üzemeltetői ellenőrzés: többtényezős hitelesítés, hozzáférések felülvizsgálata, mentés-visszaállítás próbája, mentések és szolgáltatók adatmegőrzése, naplózás, incidenskezelés, bizalmas exportok és dokumentumok megfelelő tárolása. Ezek végrehajtását külön igazolni kell; ez a fájl nem bizonyítja automatikusan megtörténtüket.

**Felülvizsgálat:** minden érdemi adatkezelési változás előtt, egyébként a 90 napos ellenőrzési folyamat részeként. Az aktuális nyilvántartást a hatóság kérésére rendelkezésre kell tudni bocsátani. A pontos éles beállításokat, jogi minősítést és adattovábbítási garanciákat az adatkezelőnek kell véglegesítenie.

Hivatkozások: [GDPR](https://eur-lex.europa.eu/legal-content/HU/TXT/?uri=CELEX%3A32016R0679), különösen 30., 32–34. cikk; [NAIH incidensbejelentő](https://www.naih.hu/adatvedelmi-incidensbejelento-rendszer).
