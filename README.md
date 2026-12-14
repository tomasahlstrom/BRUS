# BRUS 06.06 - The Basement & Signal Locator

Fristående grafik och spelbart bildprov för den privata BRUS-versionen. Integrationen i huvudspelet återstår. Utgångspunkt för jämförelsen var v28, 8cdb87443b4e006bc2c4ed9f22812d09f9c0aff0,.

## Bildprovet

Öppna BRUS-06.06.html lokalt. Klicka på golvet, använd A och D eller gå med piltangenterna. Välj Stairs, Racks eller Signal Locator för att hoppa direkt. Dra runt rattarna eller använd reglagen. Värdena finns kvar när panelen stängs och öppnas under samma session. Ladda om sidan för att börja om.

Bildprovet är tyst. Det innehåller en förenklad John, ett avgränsat utsnitt av källaren och lokala testvärden för mottagningen. Det läser inga spardata. Det innehåller varken verkstaden eller resten av berättelsen.

## Integration i det befintliga spelet

Utgå från aktuell kod i den privata testversionen. Jämför först koordinaterna i basement.js och signal-locator.js med ritmodulerna. Använd spelets faktiska väggar, mått, mottagarpositioner och träffytor när de skiljer sig. Behåll den befintliga kameran, John, ljuden, dialogen, pussellogiken, affischen, dörren och övergångarna. Allt i den fristående HTML-filens testkod hör till bildprovet.

- basement-art.js innehåller ritfunktioner för Canvas 2D. Lägg de fasta delarna i en separat bildyta en gång. Anropa BasementArt.background(ctx) och BasementArt.chassis(ctx) i den ordningen. Bildprovet använder 664 × 147 spelpixlar. Origo ligger i trappans övre vänstra hörn. Anpassa övergången till väggen vid affischen i spelets koordinatsystem.
- Rita den sparade bakgrunden och sedan BasementArt.live(ctx, sekunder, låst) före spelets John. Undvik dubbelritning av befintliga maskiner. Lager för affisch, dörr och interaktionsmarkeringar stannar i spelet.
- locator-art.js använder ritfunktionerna i basement-art.js. Rita LocatorArt.ground(ctx) en gång på en 360 × 186 pixlar stor yta och kopiera ytan till kartan varje bildruta. LocatorArt.display(ctx, sekunder, vinklar, styrkor, låst) ritar pejllinjer och status ovanpå. Vinklarna anges i grader med norr som noll och styrkorna i intervallet 0 till 1. Använd produktionskodens låsning och koordinater. Båda filerna kan laddas som vanliga skript i angiven ordning. Vid modulimport behöver konstanterna exporteras och importeras.
- locator-06-06.css läggs efter style.css. Den använder v28-panelens element, de befintliga reglagen och --bearing. Kontrollera vid 1280 × 720, i mobilens båda riktningar och med Johns replik synlig.

## Verifierat i bildprovet

Ett lokalt Canvas-test med simulerade kontroller har kontrollerat rörelse, klick på konsolen, båda sätten att ändra vinkel, återöppning, mätarvärden, låsning och två sekunders fördröjning. Kör test.cjs från paketets rot med Node och @napi-rs/canvas tillgängligt. Testet kontrollerar inte webbläsarens CSS-layout eller huvudspelets funktioner.
