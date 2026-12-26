# Instagram post rules

Rules for making a Straatwijsheid post, written so a script or an assistant can follow them without further design decisions.
Colours and fonts come from `tokens.json`; the profile itself is in `social/profile.md`.

**The idea:** every post is a street sign standing under its street. The map shows which street; the blue sign says what it is named after.

## 1. Fixed layout

Canvas 1080 x 1350 (4:5), sRGB, JPEG quality 95. The profile grid crops the sides to 1012 wide, so nothing important goes outside x 72..1008.

| Area | Position (px) | Content |
|---|---|---|
| Map or photo (section 7) | y 0..760 | Paper background, all other streets grey, the post's street thick in its category colour, centred |
| Map credit | bottom right of the map | `Map data © OpenStreetMap contributors` (always) |
| Sign | y 760..1350 | Brand blue, white border 7 px, inset 24 px, corner radius 28 |
| Category chip | x 72, y 820, 72 high | One of the chips below |
| Street name | baseline y 1000 | Overpass ExtraBold, 112 px, white |
| Buurt · gemeente | baseline y 1058 | Overpass SemiBold, 34 px, white |
| Text | baselines y 1132, 1184, 1236 | Overpass Regular, 38 px, white, at most 3 lines |
| Footer | baseline y 1296 | `straatwijsheid.nl` left; arrow mark and `Straatwijsheid` right |

Nothing moves between posts. No other colours, fonts, stickers, emoji or effects on the image.

## 2. Post types and chips

| Type | Chip text | Chip fill / text | Street on the map |
|---|---|---|---|
| Person | Person | `category.person.base` / white | same as chip |
| Place | Place | `category.place.base` / white | same as chip |
| Thing | Thing | `color.light.accent` / `accent-ink` | `category.thing.base` |
| Help wanted | Who knows? | white / `color.light.ink` | `color.light.ink` |

Chips have a 5 px white border and 14 px corners.

## 3. Input for one post

```yaml
type: person                     # person | place | thing | help
street: "'s Gravesandestraat"    # exactly as in the map data
buurt: Limbeek-Noord
gemeente: Eindhoven
text: Named after Willem 's Gravesande, a Dutch physicist.
source: https://www.wikidata.org/wiki/Q1384858   # required unless type is help
evidence_tier: 1
```

## 4. Fitting rules

- Street name: shrink from 112 px in steps of 4 until it fits 936 px. Below 72 px, break onto two lines at a space; a single long word keeps shrinking. Never abbreviate or truncate it.
- Text: at most 120 characters and 3 lines. If it does not fit, rewrite it shorter; never shrink the font. Rewrite too if the last line is a single short word.
- Map: a window around the whole street, at least 600 m wide, with 15% padding. Fit it to the longest connected group of the street's pieces (pieces within 100 m belong together), so a stray fragment does not shrink the view.
- Grey streets: 7 px at windows up to 900 m wide, thinner in proportion beyond that, never under 2 px.

## 5. Facts

- A statement about what a street is named after needs **evidence tier 1** (external evidence) and a source link. Tiers 2 to 5 may only appear as a help-wanted post.
- Say only what the source and the map data say. No invented anecdotes, dates or motives.
- A buurt theme may be mentioned as context ("a neighbourhood themed on Dutch scientists"), never as proof for one street.
- Streets named after living people, victims of crime or war, or anything sensitive: a person reviews the post first.

## 6. Voice

- Text on the image: **English**, short, plain, curious. One fact per post.
- Person, place, thing: start with "Named after" or "Named for" where it reads naturally.
- Help wanted: say what is unknown and ask. "We don't know yet why it's called this. Do you?"
- No exclamation marks, no clickbait.

## 7. Photos

Any post may show a supplied photo instead of the large map: a street name sign, the namesake, the thing, the place.
The sign below does not change. Supplying a photo is the only choice to make; without one, the post uses the map.

```yaml
photo:
  file: photos/gravesande.jpg   # JPEG, PNG or HEIC exported to one of those
  credit: "Your name"           # who made it
  licence: own                  # own | public domain | CC0 | CC BY 4.0 | CC BY-SA 4.0
  source: ""                    # link; required unless the licence is own
  focus: [0.5, 0.35]            # the point to keep, as fractions of width and height; default [0.5, 0.5]
  fit: cover                    # cover | contain
  alt: a painted portrait of Willem 's Gravesande
```

| Rule | Value |
|---|---|
| Area | x 0..1080, y 0..760, the same as the map |
| `cover` (default) | Fill the area and crop around `focus`. For street signs and views |
| `contain` | Show the whole photo, centred on `color.light.ink`. For tall portraits and paintings that a crop would spoil |
| Size | At least 1080 px wide for `cover`, 760 px high for `contain`; never enlarge a smaller photo |
| Locator | A 240 x 240 map of the street, top right (x 768..1008, y 48..288), white border 7 px, corners 16 px |
| Credit | Bottom right of the photo area: `Photo: <credit>, <licence> · Map © OpenStreetMap` (leave the licence out when it is your own) |

- Do not recolour, filter or put text over the photo.
- Turn the photo upright and strip its metadata (location, camera) before publishing.
- Only public domain, CC0, CC BY, CC BY-SA or your own. Never a stock or generated picture of a person.
- No private individuals, number plates or house numbers. A photo of a living namesake needs a person's review.
- A street sign photo must show the street named on the post.

## 8. Caption and alt text

```text
<Street> · <Buurt>, <Gemeente>

NL: <the same fact in Dutch, one or two sentences>

Weet jij meer? straatwijsheid.nl/meedoen
Bron / source: <source>
Foto / photo: <credit>, <licence>, <photo source>

#straatnaam #straatwijsheid #<gemeente, lower case, letters only> #geschiedenis
```

Alt text: `Map with <street> highlighted in <Gemeente>, above a blue street sign reading: <street>. <text>`
With a photo: `Photo of <photo.alt>, above a blue street sign reading: <street>. <text>`

## 9. Before publishing

1. The street highlighted is the one named on the sign.
2. The fact matches the source.
3. The map credit (and photo credit) is there.
4. Nothing is cut off in the 3:4 grid crop.
5. A person has looked at it. Posts are generated automatically, not published automatically.
