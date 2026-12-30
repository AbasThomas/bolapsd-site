# bolapsd

Digital flagship for BOLAPSD. Vite, React 19, TypeScript, GSAP, Lenis.

```bash
npm install
npm run dev          # http://localhost:5173
npm run assets:pull  # download the photographs so the site stops relying on remote hosts
npm run build        # type-check, build, write per-route HTML and sitemap into dist/
npm run preview
```

Run `assets:pull` before deploying. Until then photographs load from the brand's Shopify CDN and two press sites, and the Summer 2026 lookbook opens without its WebGL transition because that press site blocks it.

## Adding photographs and video

Drop files into `src/media/drop` with the right name. See the README there.

The opening shot lives in `src/media/hero`: `model.webp` (cut-out), `shirt.webp` (mask of the cloth) and `still.webp` (fallback). Colours and lights are at the top of `src/components/home/Hero.tsx`.

## Editing content

| What | Where |
| --- | --- |
| Products, prices, stock, sizes | `src/data/products.ts` |
| Photographs and their sources | `src/data/assets.ts` |
| Lookbooks and shoppable tags | `src/data/lookbooks.ts` |
| Story, films, press, Instagram link | `src/data/story.ts` |

Prices and stock are a snapshot taken while the store was locked. Update them before launch. See `research/product-research.md`.

## Taking payments

In official mode, checkout uses Paystack when `VITE_PAYSTACK_PUBLIC_KEY` is set (copy `.env.example` to `.env`). Without a key it validates the form, says nothing has been charged, and gives the customer a summary to send.

Before using a live key, add a small server endpoint that:

1. recalculates the total from its own price list, because amounts sent by a browser can be changed;
2. verifies the Paystack reference with the secret key;
3. records the order and reduces stock.

Never put the secret key in this project. Alternatively, connect the bag to the existing Shopify store through its Storefront API and use Shopify checkout.

## Two modes

| | Concept (default) | Official (`VITE_OFFICIAL=true`) |
| --- | --- | --- |
| Marked as an unofficial concept | yes, in the header, footer and link previews | no |
| Checkout | points to bolapsd.xyz, asks for nothing | form, and Paystack if a key is set |
| Search engines | asked to stay away | sitemap, canonical links, product data |

Switch to official only with BOLAPSD's written approval.

## Deploying

1. `npm run assets:pull`, then commit `public/media` and `src/data/local-media.json`.
2. Push. On Vercel, Netlify or Cloudflare Pages the build command is `npm run build` and the output folder is `dist`. Use Node 22.
3. Set `SITE_URL` to the live address if you use your own domain.

Every page is a real file, and unknown addresses get `404.html` with a real 404, so do not add a catch-all rewrite to `index.html`. Headers are in `vercel.json` and `public/_headers`.

## Rights

Photographs, logos and names belong to BOLAPSD and the credited photographers and publications. Get written permission before publishing. GSAP is free under its standard licence, the fonts are OFL.

## The home scenes

In order: opening, pieces, the polo being sewn, fitting room, emblem and years, lookbook doors, Basement, spray wall. Order is set in `src/pages/Home.tsx`.

- Fitting room pieces: the `rails` list at the top of `src/components/Fitting.tsx`. It also has its own page at `/fitting`; add `?body=<product slug>` to open it on a top.
- Years and their pictures: the `things` list in `src/components/home/Years.tsx`.
- Spray wall: paint colours and stencils are at the top of `src/components/home/SprayWall.tsx`; the paint itself is `src/lib/wall.ts`.
- The stitching: positions on the photograph are the `sewn` boxes in `src/lib/sew.ts`; the camera path is the timeline in `src/components/home/CloseUp.tsx`.
- Product page: `src/pages/Product.tsx`; the camera tour is `src/components/Tour.tsx`, built from each product's `details`, `fit` and back photograph. Add details in `src/data/products.ts` and the tour gets longer by itself.
- Sounds: `src/lib/sound.ts`. Buttons and controls: `src/styles/controls.css`.
- Lookbook: doors are the `doors` list in `src/components/home/Reel.tsx`; how prints hang on the lookbook page is the `hang` list in `src/pages/Lookbook.tsx`.
