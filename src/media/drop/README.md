# Drop folder

Put a file here with the right name and it appears on the site. No code changes.

| File name | Where it shows |
| --- | --- |
| `<product-slug>-1.jpg`, `-2` … | Added to that product's gallery, e.g. `core-logo-tee-1.jpg` |
| `<lookbook-id>-1.jpg`, `-2` … | Added to that lookbook, e.g. `l005-1.jpg` |
| `basement.mp4` | Silent loop behind the Basement section |

JPG, PNG, WebP, AVIF, MP4 and WebM work. Aim for 2000px on the long edge and under 600 KB per image.
Product slugs are in `src/data/products.ts`; lookbook ids are in `src/data/lookbooks.ts`.
