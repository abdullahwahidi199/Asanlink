# AsanLink homepage

This is the production homepage adapted from [asanlink-landing-pages at 6f4fa56](https://github.com/MasoomAmin/asanlink-landing-pages/tree/6f4fa5696168d52286336bda280d41793b5096e5/asanlink). Runtime media and third-party notices live in `frontend/public/landing/`. The original repository holds the Blender sources and review library.

`src/AppRoutes.jsx` loads the homepage at `/` and the workspace at all other paths. Each route mounts its own CSS using Vite’s `?inline` imports. Include new public styles in `landing.css` so they leave the document when the page unmounts.

## Content

- The homepage, product menus and footer use the fixed list in `products.js`. Edit that file and rebuild the frontend to change the products. Dashboard edits and the public API have no effect on this list.
- AsanSchool and Pakhlai share the animated screenshot layout. AsanSchool links to the inquiry form. Pakhlai links to `https://pakhlai.com/`.
- Pakhlai's source screenshots are in `src/assets/pakhlai/`. When replacing them, export the WebP sizes listed in `products.js` to `public/landing/products/pakhlai/`. Both themes use the same screenshots.
- Edit `contactInfo.js` to update email and phone. The WhatsApp link uses the same number.
- The form submits to `POST /api/public/v1/inquiries/`. Django stores each inquiry. Staff with `website.view` and `website.contact.manage` can read them at `/website/inquiries`.
- The theme switch shares the workspace preference.

Before deploying the form, run `python manage.py migrate` from `backend/` and restart Django. Build the frontend with `VITE_API_URL` pointing to the production API (for example, `/api` for a same-origin deployment).

From `frontend/`, run `node --test src/features/publicSite/products.test.js` to check catalog behavior and `npm run build` to build the complete frontend.
