# Motion system

One idea: **the whole app is a dark studio with one light.** The light moves, changes colour and finds things. Nothing else decorates.

## Rules

1. Everything is lit, not faded in. Words and pictures come up from the floor, the way he does in the opening.
2. The light belongs to the subject. Each piece brings its own lamp (`src/lib/light.ts`); five lamps, all taken from the brand's pictures.
3. The visitor is the crew: the pointer moves the light, dragging turns the clothes, scrolling moves the camera.
4. One big thing on screen at a time.
5. Tape stays for what it means in the real world: sold out, measuring, sealing the bag, closing the page.

## Scenes

| Scene | What the visitor does | What happens |
| --- | --- | --- |
| Opening | Waits, drags, picks a colour, scrolls | He lights up, then three more of him step out from behind, one per real colourway. Dragging turns the line-up and the room takes the front man's light. Scrolling moves in on the stitching |
| Pieces in the dark | Drags, or the ring buttons | The piece's name stands behind it as a poster. Garments fan out as you arrive; the front one is lit and the room takes its lamp |
| The polo, sewn | Scrolls, moves the pointer | Opens on bare cloth. Scroll speed drives the machine: needle and thread sew in the rider, the crest and the line, out of the real 4000 px photograph. The pointer is a torch across the thread |
| Fitting room | Swipes the clothes themselves, or shuffles | Three rails, one look. Neighbours wait in the dark; reels stop top to bottom; what is in stock goes to the bag |
| Emblem | Drags to spin, scrolls | The official logo as solid chrome. It turns to face you and the camera goes through the gap |
| The years | Scrolls | Flight past dated posters and pictures, 2023 to 2026; the lamp changes with each year |
| Lookbook doors | Scrolls, points at a door | Five slits of light, one per set, widen into doors and open in turn. Each leads to its set |
| Basement | Scrolls | Lift doors with the name across them part onto the party. Lamps and picture move on the beat; then the crowd, the line, the film and the posters |
| Spray wall | Holds and drags, picks a colour, peels | A stencil of the official logo is taped to a dark wall. Paint builds up, shines and runs; peeling the sheet leaves the visitor's own mark, which can be saved as a picture |
| Shop | Hovers | The room turns that piece's colour, the others dim, the shirt turns to its back |
| Product | Drags, scrolls | Full-screen stage with the name behind the piece. Then the camera goes round it, one published fact at a time, and ends on the next piece |
| Lookbook page | Scrolls | A corridor of prints that lean with speed; the light changes with each set |
| Lookbook viewer | Drags, arrow keys | A line of light crosses and the next picture is behind it |
| Forever | Scrolls | A pinned screen changes picture and light with each date |
| Cut between pages | Any link | The line of light climbs the screen, 0.6s in, 0.85s out |
| Add to bag | Presses the button | The piece is taped into a parcel and pulled into the bag |

## Phones

All phone layout lives in `src/styles/mobile.css`, loaded last.

- One bar at the bottom (`Dock.tsx`): Shop, Fitting, Menu, Bag, with the sound button beside it. The page you are on is lit by the lamp colour.
- Every scene keeps `--dock` free at the bottom, so no control sits under the bar. New scenes must do the same.
- On a product page the buying bar takes the bar's place while you read down, and steps up when you scroll back.
- Quick look and the bag come up from the bottom. Pull the top edge down to close them.
- Menu: tap a line, or run a finger down the list and let go.

Native scrolling, no torch or pointer label. Timeline pictures sit above the words, lookbooks are swipe strips, the wordmark sits above his head.

## Reduced motion

Follows the system setting, with a Motion switch in the menu and footer. No opening, no cuts, no drifting light, no smooth scroll. Colours, turning and scrolling scenes still work because they are content.

## Performance

- The studio light is drawn at 40% size, every other frame, and stops while the opening covers it.
- Garments are cut from their white backgrounds in a background thread and cached.
- The opening, the stitching and the emblem run only while on screen and lower their own resolution when frames run slow (`src/lib/adapt.ts`).
- All sound is synthesised. Nothing plays until asked.
- Films and lookbook textures load on request.
- Shared script is about 180 KB gzipped. Not yet measured on a physical phone.

## Sound

Off until the visitor presses the button in the corner, which is always there. All of it is synthesised in `src/lib/sound.ts`; there are no audio files.

| Sound | When |
| --- | --- |
| Lamp: relay click and hum, pitched by colour | The room changes light on scroll |
| Cut: air drawn in, then a low landing | Between pages |
| Cloth passing | Turning, swiping, each stop of the product tour |
| Wooden knock | A control lands |
| Sewing machine | One stroke per stitch, speed follows the scroll |
| Struck metal, long pass overhead | Emblem touched, emblem passed through |
| Tape | Add to bag |
| The party, muffled until the lift doors open | Basement; fades out before the film |
| Room tone | Quietly under everything; steps back while a film plays |
| Spray hiss, and the ball in the can | Spraying, changing colour |
