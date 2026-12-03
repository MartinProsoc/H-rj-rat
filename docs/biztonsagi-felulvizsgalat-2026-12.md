# Biztonsági felülvizsgálat — 2026. december 3.

Az NSA december 2-i közleménye gyorsított posztkvantum-átállást kér. Ez nem igazolt Hírjárat- vagy Cloudflare-adatvédelmi incidens.
Forrás: https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/

## Kriptográfiai leltár
- Böngésző–Cloudflare: a TLS kulcscserét és tanúsítványokat a szolgáltató kezeli. Ellenőrizni kell a TLS 1.3-at és a hibrid ML-KEM kulcscserét; utóbbi nem azonos a posztkvantum-aláírással. https://developers.cloudflare.com/ssl/post-quantum-cryptography/
- Worker: SHA-256 tokenlenyomatok, kriptográfiai véletlen tokenek, AES-256-GCM MFA-titkosítás és RFC 6238 TOTP. Ne cseréljük le saját fejlesztésű algoritmusra; az MFA-kulcs cseréjéhez külön migráció és visszaállítási terv szükséges.
- Külső függőségek: Google OAuth, Cloudflare D1 és e-mail, opcionális Resend. A kimenő TLS és a szolgáltatói tárolás PQC-állapotát a szolgáltatókkal kell ellenőrizni.

## Éles konfiguráció — még ellenőrizendő, nem elvégzett változtatások
- SSL/TLS: TLS 1.3 bekapcsolva, minimum TLS 1.2 (TLS 1.3-only csak kompatibilitási próba után); Always Use HTTPS. Külső origin esetén Full (strict), hibrid kulcscsere ellenőrzése. Worker custom domain esetén nincs külön saját origin.
- DNSSEC: a regisztrátori DS rekordot és validációt is ellenőrizni kell. HSTS includeSubDomains/preload csak az összes aldomain felmérése után.
- Workers: nyilvános workers.dev útvonal letiltása, ha a custom domain már igazoltan működik; előnézet Cloudflare Access mögött, éles D1/secret nélkül.
- WAF és rate limiting: az elérhető managed szabályok és belépési végpontok védelme; ne blokkolja a hírolvasást, Google callbacket és Googlebotot. Élesítés előtt próbálandó.
- Admin: Cloudflare és GitHub erős MFA/passkey, minimális API-token jogosultság, felesleges tokenek visszavonása, fiók- és telepítési naplók áttekintése.
- D1: Time Travel és visszaállítási próba elkülönített adatbázison, titkosított és hozzáférés-korlátozott export. Meglévő kulcsok/titkok nyers értékét ne naplózzuk vagy másoljuk GitHubra.
- Cache Rules: /api/*, fiók- és szerkesztői oldalak, valamint személyes adatot beágyazó főoldal ne kerüljön közös cache-be.
- Éles próba: HTTPS/TLS, Google- és e-mail-belépés, MFA, jogosultságok, cikkek, sitemap és szerkesztő; ellenőrizni a Cache-Control és a biztonsági fejléceket.

## Kiadás
A PR tesztjeinek lefutása és a felülvizsgálat után merge/deploy. A már megkezdett Google OAuth-belépést a váltás után újra kell indítani. A meglévő fiókmunkameneteket a módosítás nem törli. Hibánál az előző Worker-verzió visszaállítható. A dokumentum nem igazolja az éles konfiguráció vagy a szolgáltatói infrastruktúra biztonságát.
