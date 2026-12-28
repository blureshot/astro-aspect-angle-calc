# astro-aspect-angle-calc

[![Open in StackBlitz](https://developer.stackblitz.com/img/open_in_stackblitz.svg)](https://stackblitz.com/github/blureshot/astro-aspect-angle-calc)

Homebrew (macOS, Linux): `brew install blureshot/tap/astro-aspect-angle-calc`

Angle arithmetic for ecliptic longitudes, as a browser page and a Node CLI with no dependencies:

- **Converter** between decimal degrees, degrees minutes seconds and zodiac notation. Reads `123.456`, `123°27'18"`, `123 27 18`, `15°27' Leo`, `Leo 15°27'`, `15 Leo 27` and the short form `15Le27`. Rounds to whole seconds with the carry applied, including across sign boundaries.
- **Aspects** between two points: conjunction 0°, sextile 60°, square 90°, trine 120° and opposition 180°, optional semisextile 30° and quincunx 150°, each with an editable orb. The separation is the shorter arc. With daily speeds it tells applying from separating.
- **Aspect grid** for a list of points, sorted by the tightest orb, with a simple SVG wheel on the page.

It does not compute planet positions. Enter longitudes from an ephemeris or chart software.

**Web page:** https://blureshot.github.io/astro-aspect-angle-calc/ (runs offline, the page blocks network requests)

## CLI

Node 18 or newer.

```sh
git clone https://github.com/blureshot/astro-aspect-angle-calc
cd astro-aspect-angle-calc
node bin/aspect-calc.js convert "15 Leo 27" 280.5
node bin/aspect-calc.js pair "10 Aries" "8 Leo" --speeds 1,0.1
node bin/aspect-calc.js grid examples/points.txt --orb square=6 --minor
```

```
$ node bin/aspect-calc.js pair "10 Aries" "8 Leo" --speeds 1,0.1
A   10.0000  10°00'00"     10°00'00" Aries
B  128.0000  128°00'00"    8°00'00" Leo
Separation 118°00'00" (118.0000)  Midpoint 9°00'00" Gemini
Aspect: trine 120°, off by 2°00' of 7° orb, separating
```

The grid file has one point per line, `Name longitude`, `Name: longitude` or `Name=longitude`. Lines starting with `#` are comments. Add `--json` for machine-readable output.

## Library

```js
const A = require('./src/astro.js');
A.parseLongitude("15°27' Leo");          // 135.45
A.toZodiac(280.5).text;                  // 10°30'00" Capricorn
A.separation(350, 10);                   // 20
A.findAspect(0, 96, { orbs: { square: 6 } }).aspect; // 'square'
A.aspectGrid([{ name: 'Sun', lon: 280.5 }, { name: 'Jupiter', lon: 100.75 }]);
```

## Default orbs

| Aspect | Angle | Default orb |
|---|---|---|
| conjunction | 0° | 8° |
| sextile | 60° | 4° |
| square | 90° | 7° |
| trine | 120° | 7° |
| opposition | 180° | 8° |
| semisextile | 30° | 2° (off by default) |
| quincunx | 150° | 3° (off by default) |

Orbs differ between traditions, so treat these as a starting point and change them with `--orb name=degrees` or on the page.

## Docker

Public image (`node:20-alpine`, runs as a non-root user):

```
docker run --rm ghcr.io/blureshot/astro-aspect-angle-calc convert 123.456
docker run --rm ghcr.io/blureshot/astro-aspect-angle-calc pair "15°27' Leo" 312.8 --minor
docker run --rm -i ghcr.io/blureshot/astro-aspect-angle-calc grid - < points.txt
```

## Tests

```sh
node --test test/*.test.js
```

## Related

For a full birth chart with planet positions computed from a birth date, time and place, see [NatalChat](https://natalchat.com/?utm_source=github&utm_campaign=aspect-angle-calc).

## License

MIT
