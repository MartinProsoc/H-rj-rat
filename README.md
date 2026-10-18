# Hírjárat weboldal

Egyszerű, statikus oldal a hirjarat.hu-ra. A nyitóoldal a hónap metrótérképe, alatta a megállók (hírek) forrással. Nincs benne szerver, adatbázis vagy fizetős szolgáltatás.

## Fájlok

| Fájl | Mire való |
|---|---|
| `index.html` | Nyitóoldal: térkép, jelmagyarázat, megállók, Instagram-gomb |
| `terkep.js` | Kirajzolja a térképet a `public/adatok/terkep.json`-ból |
| `public/adatok/terkep.json` | A tartalom: a Hírjárat-szerkesztő biztonsági mentése. Most a kitalált októberi minta van benne. |
| `rolunk.html` | Rólunk és kapcsolat |
| `style.css`, `favicon.svg`, `404.html`, `_headers` | Megjelenés, ikon, hibaoldal, Cloudflare-beállítás |

## Közzététel

A Cloudflare ebből a GitHub-tárolóból építi az oldalt: minden `main`-re kerülő változás után pár percen belül élesben van.

Első beállítás a Cloudflare-en: Create an app → Continue with GitHub → ez a tároló. Build parancs nincs, a deploy parancs `npx wrangler deploy` (a beállítás a `wrangler.jsonc`-ben van). Amikor a hirjarat.hu bejegyzése végleges, a projektben add hozzá saját domainként; a Cloudflare megmutatja, milyen névszervereket kell beállítani.

## Havi frissítés

1. A Hírjárat-szerkesztőben: **Biztonsági mentés** (letölt egy `hirjarat-mentes-ÉÉÉÉ-HH-NN.json` fájlt).
2. Nevezd át `terkep.json`-ra, és cseréld le vele a `public/adatok/terkep.json`-t (GitHubon: `public/adatok` mappa → Add file → Upload files), vagy dobd be a Hírjárat projektbe, és Claude feltölti.

Az oldal mindig a legújabb hónapot mutatja, a korábbiak a „Korábbi térképek” listából érhetők el.

Amit a weboldal kihagy: a szerkesztőben piszkozatnak jelölt megállókat, és minden szöveget, amelyben még `[szögletes zárójeles]` helyőrző van (például `[MÉDIUM]`). Az Instagram-gomb akkor jelenik meg, ha a szerkesztőben a fióknév ki van töltve.

Figyelem: a biztonsági mentésbe a feltöltött képek is belekerülnek, ezért nagy lehet. A Cloudflare egy fájlnál legfeljebb 25 MB-ot enged.

## Élesítés előtt

- Töltsd ki a `rolunk.html` Kapcsolat részét (`[NÉV vagy BECENÉV]`, `[E-MAIL]`). Nonprofit oldalként székhelyet nem kell megadni; ha később hirdetés vagy támogatás jön, ezt újra kell nézni.
- Cseréld le a mintát a valódi havi mentésre, mert a mostani megállók kitaláltak.

## Teendők

- [ ] Kapcsolat rész kitöltése a `public/rolunk.html`-ben (név vagy becenév, e-mail).
- [ ] A minta lecserélése az első valódi havi mentésre.
- [ ] Amikor a hirjarat.hu bejegyzése végleges: a domain hozzáadása a Cloudflare-hez (névszerverek átírása a regisztrátornál), majd a Worker-hez saját domainként.
- [ ] Ugyanekkor: Cloudflare Email Routing, `support@hirjarat.hu` → Gmail továbbítás.
