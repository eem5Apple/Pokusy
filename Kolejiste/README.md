# Kolejiště za odměnu

Prohlížečová hra pro děti, které mají rády vlaky: simulátor modelové železnice ve velikosti H0 s českými vlaky. Hraje se na počítači, tabletu a telefonu (na šířku), nic se neinstaluje.

Stav k 23. 12. 2026: hra je kompletní a hratelná.

## Spuštění

**Na Macu:** dvojklik na `Spustit hru.command`. Otevře se okno Terminálu a hra naskočí v prohlížeči na adrese http://localhost:8124. Okno nech při hraní otevřené, jeho zavřením hru ukončíš.

Soubor `index.html` nejde otevřít přímo dvojklikem, prohlížeč by nenačetl části hry. Při spuštění je potřeba internet, protože se z něj načítá 3D knihovna Three.js.

**Přes GitHub Pages:** po nahrání běží hra celá na GitHubu, počítač zapnutý být nemusí.

1. Založ veřejný repozitář.
2. Nahraj do něj `index.html`, `styl.css` a celou složku `js` (případně i tento `README.md`).
3. V **Settings → Pages** vyber větev `main` a složku `/ (root)`.
4. Za pár minut hra poběží na `https://JMENO.github.io/REPOZITAR/`.

## Co hra umí

### Dva režimy
- **Strojvedoucí:** hotové kolejiště, jednodušší ovládání, ostatní vlaky jezdí samy.
- **Modelář:** stavba a úpravy vlastních kolejišť, výhybky a návěstidla v rukou hráče.

### Kolejiště
| Název | Deska | Výhybky | Nejvíc vlaků |
|---|---|---|---|
| Malý okruh | 200 × 100 cm | 3 | 3 |
| Stanice s osmi výhybkami | 300 × 150 cm | 8 | 5 |
| Dvě patra | 300 × 150 cm | 3 | 3 |

Vlastní kolejiště jde postavit i na desce ve tvaru L (300 × 200 cm).

### Vlaky
- **Lokomotivy a motoráky:** 754 Brejlovec, 749 Bardotka, 362 Eso, 150 Banán, 380 Emil Zátopek, 383 nákladní, 810 Orchestrion, 847 RegioFox
- **Vagony:** osobní, přívěsný, cisterna, uhelný, krytý, s kládami, s kontejnery, s automobily
- Každé vozidlo má dva nátěry, vlak může mít nejvýš 6 vagonů (RegioFox jezdí bez vagonů).
- Modely jsou vlastní, bez log dopravců.

### Ovládací pult
- Otočný ovladač rychlosti, směr, světla, zvuk motoru, houkačka, hlášení a rychlobrzda
- Plán kolejí, který se kreslí sám podle stavby
- Klepnutí na výhybku otevře okno Rovně / Odbočka, klepnutí na návěstidlo Stůj / Volno
- **Cesta:** klepni na začátek a cíl, výhybky se přestaví samy
- **Automat:** vybraný vlak jede sám
- **Automatický provoz:** zapne nebo vypne samostatnou jízdu ostatních vlaků. Po vypnutí dojedou do stanice.
- Jiný vlak začneš řídit klepnutím na něj

### Jízda
- Návěstidla vlaky automaticky hlídají (v režimu Modelář to jde vypnout)
- Při lehké nehodě se vlak jen zastaví a hra nabídne „Začni znovu“
- Pohledy na celé kolejiště, u vlaku a z kabiny, den a noc

### Stavebnice
- Rovné koleje, oblouky, výhybky, křížení, zarážedlo, mosty, tunely a stoupání podle rozměrů modelových kolejí
- „Spojit volné konce“ dopočítá plynulé zakončení okruhu
- Nádraží, nástupiště, domy, kostel, les, pole, rybník, kopec a další
- Krok zpět, pojmenování, uložení a přenos kolejiště přes soubor

## Soubory

| Soubor | K čemu je | Na GitHub |
|---|---|---|
| `index.html` | hlavní stránka hry | ano |
| `styl.css` | vzhled pultu a oken | ano |
| `js/` | celá hra (12 souborů) | ano |
| `README.md` | tento popis | může být |
| `Spustit hru.command` | spouštěč pro Mac | není nutné |
| `zkusebni-scena.html` | záloha první zkušební scény | není nutné |
| `brejlovec.jpg` | obrázek modelu Brejlovce | není nutné |

Ve složce `js`: `main.js` (řízení hry a pult), `scene.js` (obraz, světla, kamera, kabina), `world.js` (krajina a koleje ve 3D), `models.js` (budovy), `vehicles.js` (vlaky), `track.js` (geometrie kolejí), `layouts.js` (hotová kolejiště), `sim.js` (jízda a zabezpečení), `plan.js` (plán kolejí), `editor.js` (stavebnice), `audio.js` (zvuky a hlášení), `base.js` (společné funkce).

## Co je vyzkoušené

- 20 minut simulovaného provozu na každém kolejišti s nejvyšším počtem vlaků: žádná srážka ani zablokování, nejdelší čekání 77 sekund
- 39 pokusů s vypnutím automatického provozu v různých chvílích: žádná srážka, hráč mohl vždy jezdit dál
- Stavba od prázdné desky po jízdu, uložení, přenos přes soubor, výměna vlaků a nehoda
- Rozložení obrazovky ve velikosti tabletu a telefonu (napodobené na Macu)

## Co ještě ověřit

- Hotovou hru na skutečném tabletu a telefonu
- Zvuky a české hlášení poslechem (hlášení používá hlas zařízení)
- Plynulost. Když hra nestíhá, sama sníží kvalitu obrazu, ručně se mění v Nastavení.

## Dobré vědět

- Uložená kolejiště zůstávají v tom prohlížeči a zařízení, kde vznikla. Jinam je přeneseš přes „Uložit do souboru“ a „Načíst ze souboru“.
- Aby koleje mohly vést nad sebou, je potřeba asi 8 dlouhých rovných dílů do kopce.
- Možné pokračování: křižovatková výhybka a točna.
