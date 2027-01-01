# AsanLink homepage

This is the production homepage adapted from [asanlink-landing-pages at 6f4fa56](https://github.com/MasoomAmin/asanlink-landing-pages/tree/6f4fa5696168d52286336bda280d41793b5096e5/asanlink). Runtime media and third-party notices live in `frontend/public/landing/`. The original repository holds the Blender sources and review library.

`src/AppRoutes.jsx` loads the homepage at `/` and the workspace at all other paths. Each route mounts its own CSS using Vite’s `?inline` imports. Include new public styles in `landing.css` so they leave the document when the page unmounts.

## Content

- Publish products under `/website/products`. The navigation, product section and footer share the response from `/api/public/v1/products/`. Featured products appear first.
- The slugs `school-management-system`, `asanschool` and `asan-school` use the illustrated AsanSchool showcase. Other products use their published name, description, logo and cover when available. Without a destination URL, the product action links to the inquiry form.
- Edit `contactInfo.js` to update email and phone. The WhatsApp link uses the same number. The form opens a draft in the visitor’s email app.
- The theme switch shares the workspace preference.

From `frontend/`, run `node --test src/features/publicSite/products.test.js` to check catalog behavior and `npm run build` to build the complete frontend.
