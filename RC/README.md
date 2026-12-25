# RC hraní

Hra pro děti v prohlížeči, která napodobuje modely na dálkové ovládání. Jedním dvoupáčkovým ovladačem se řídí čtyři stroje, mezi kterými se přepíná kanálem. Běží na Macu, telefonu i tabletu.

![Liaz 110 s návěsem na okruhu](obrazky/liaz-okruh.jpg)

## Spuštění

**Na počítači:** dvojklik na `index.html`. Je potřeba připojení k internetu, protože se z něj načítá knihovna Three.js.

**Na telefonu nebo tabletu ve stejné Wi-Fi:** ve složce projektu spusť

```bash
python3 -m http.server 8130
```

a na telefonu otevři `http://<název-počítače>.local:8130`. Server ukončíš klávesami Ctrl+C.

**Přes GitHub Pages:** projekt nepotřebuje sestavení. Po nahrání do repozitáře stačí v *Settings → Pages* vybrat větev a kořenovou složku.

## Stroje

| Kanál | Stroj | Co umí |
| --- | --- | --- |
| 1 | Pásový bagr | kope písek a nakládá ho na Tatru |
| 2 | Tatra 815 6x6 | odveze písek a sklopí ho na stavbě |
| 3 | Liaz 110 s návěsem | návěs se v zatáčkách láme a dá se odpojit i připojit |
| 4 | Tatra 813 8x8 | trial přes klády a kopce, každé kolo pruží zvlášť |

Stroj, který se právě neřídí, zůstane stát na místě.

![Nakládání písku](obrazky/nakladani.jpg)

## Svět

![Křižovatka u pískovny](obrazky/krizovatka.jpg)

- okruh s hlavní silnicí a spojkou, čtyři křižovatky se značkami
- kamenný most přes potok, rybník, benzínka, sklad a 12 domů
- pískovna, stavba a trialový terén se šesti brankami na čas
- mapka s polohou všech strojů

Mimo silnici se jezdí pomaleji. Po nárazu se stroj zastaví, po převrácení ho postaví tlačítko **Na kola**.

![Tatra 813 na trialu](obrazky/tatra813-trial.jpg)

## Ovládání

| Akce | Dotyk | Klávesnice |
| --- | --- | --- |
| Vpřed, brzda, zpět | levá páčka | W, S |
| Zatáčení | pravá páčka | šipky vlevo a vpravo, A, D |
| Korba Tatry 815 | pravá páčka nahoru a dolů | šipky nahoru a dolů |
| Výběr stroje | tlačítka 1–4 | 1–4 |
| Bagr: Jízda / Práce | Jízda / Práce | M |
| Liaz: odpojit / připojit návěs | tlačítko návěsu | M |
| Houkačka | Houkačka | mezerník |
| Světla | Světla | L |
| Pohled (za strojem, z místa obsluhy, z kabiny) | Pohled | C |
| Postavit stroj | Na kola | R |

Bagr v režimu Práce: levá páčka otáčí nástavbu a hýbe násadou, pravá zvedá výložník a nabírá nebo vysypává lžíci. Na klávesnici je to WASD a šipky.

Pohledem se otáčí tažením po obrazu, přibližuje kolečkem nebo dvěma prsty.

V **Nastavení** se dá vypnout pomoc s nakládáním a couváním, mapka a zvuk, změnit kvalita obrazu nebo začít znovu.

## Výsledek

Hotová je celá zamýšlená hra: všechny čtyři stroje, svět, ovladač, zvuky a tři pohledy.

Ověřeno automatickými testy v Chromu na Macu (Apple M1):

- naložení, odvoz a vysypání zhruba 12 tun písku
- jízda Liazu s návěsem po celém okruhu přes most, vjezd do skladu, couvání, odpojení a připojení návěsu
- průjezd všech šesti trialových branek s Tatrou 813
- klávesy, světla, tlačítko Na kola a návrat na začátek
- rozložení ovladače na displejích telefonu i tabletu, na výšku i na šířku
- zhruba 55–65 snímků za vteřinu na celé obrazovce

Zkušební scéna s bagrem a Tatrou 815 běžela dobře i na skutečném iPhonu. Celá hra na telefonu a tabletu na vyzkoušení teprve čeká, stejně jako posouzení zvuků.

## Soubory

| Soubor | Obsah |
| --- | --- |
| `index.html` | stránka, ovladač a načtení hry |
| `styl.css` | vzhled ovladače, rozložení pro telefon a tablet |
| `js/base.js` | společné pomocné funkce a materiály |
| `js/cesty.js` | plán silnic, terénu, domů a branek |
| `js/svet.js` | krajina, písek, stromy a povrchy |
| `js/obec.js` | silnice, most, benzínka, domy, značky a mapka |
| `js/stroje.js` | modely bagru a Tatry 815 |
| `js/auta.js` | modely Liazu, návěsu a Tatry 813 |
| `js/hra.js` | fyzika, kamera a hlavní smyčka |
| `js/jizda.js` | jízda Liazu s návěsem a Tatry 813, branky |
| `js/ovladac.js` | páčky, klávesy, gamepad a displej |
| `js/zvuk.js` | zvuky motorů, houkačky a prostředí |
| `obrazky/` | obrázky pro tento popis |

Po úpravě souborů zvyš v `index.html` číslo za `?v=`, aby si telefony načetly novou verzi.

## Použité knihovny

[Three.js](https://threejs.org) 0.170 (licence MIT), načítá se z jsDelivr. Modely strojů i krajina jsou vytvořené přímo v kódu, bez cizích modelů a log.
