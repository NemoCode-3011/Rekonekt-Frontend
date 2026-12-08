# REKÒ Frontend

REKÒ is a digital museum of Nigerian history. Visitors explore exhibitions, stories, people, places, events and artifacts, and follow the connections between them. The first exhibition covers the Benin Empire.

REKÒ is one product split across two repositories:

- **Frontend** (this repo): the React app visitors and admins use.
- **[Backend](https://github.com/NemoCode-3011/Rekonekt-Backend):** the Express API, PostgreSQL database, Redis and media storage behind it.

**Live site:** https://reko-tan.vercel.app/

## Features

**For visitors**

- Browse exhibitions, stories, people, places, events, artifacts and "hidden wonders", and follow the links between them.
- Exhibition chapters with sources, and a read-aloud player that narrates each section.
- A 3D object viewer with annotated story markers, and a 3D museum hall scene.
- Places and wonders on an interactive map.
- Search that works with or without accents (for example "Ọba" or "Oba").
- Accounts with email verification or Google sign-in, plus bookmarks, notes and learning progress.

**For the museum team**

- A protected admin area for exhibitions, stories, people, places, events, artifacts and wonders.
- A rich-text editor, a map-based location picker, picture uploads and source links.
- Team management with admin and super-admin roles, invites and a warning before leaving unsaved changes.

## Tech stack

- React 19, TypeScript and Vite
- React Router and Axios
- Tailwind CSS 4
- Three.js, React Three Fiber and Drei for the 3D viewer
- Framer Motion and Lenis for motion and smooth scrolling
- Leaflet for maps, Quill for rich text and DOMPurify for sanitising it
- Vitest and React Testing Library
- GitHub Actions runs the build, lint and tests on every push

## Requirements

- Node.js `^20.19.0` or `>=22.12.0`
- npm
- The companion backend for API-backed features

## Getting started

Install dependencies:

```bash
npm install
```

Create a `.env.local` file in the project root and configure the backend API URL:

```dotenv
VITE_API_URL=https://your-backend-origin
```

For Vercel, set `VITE_API_URL` under **Project Settings → Environment Variables** to the deployed backend's HTTPS origin (without an API path), then redeploy. Vite embeds this value at build time; if it is missing, API requests use the frontend's origin.

Google sign-in is optional. To enable its button, also set the Google OAuth client ID:

```dotenv
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

All `VITE_` variables are included in the browser build; do not put secrets in them.

Start the development server:

```bash
npm run dev
```

## Authentication and backend

The frontend uses the companion [REKÒ Backend](https://github.com/NemoCode-3011/Rekonekt-Backend). Sign-in is based on a server session and an HttpOnly cookie; browser API requests include credentials, and the app checks `/auth/me` to resolve the current user. The frontend does not store a JWT for authentication.

Follow the backend README for its environment variables, database setup, and API documentation. Configure the backend's allowed client origin to match the frontend's exact origin. Cross-site session cookies require HTTPS and the appropriate backend cookie settings. Safari may still block cookies when the frontend and API are on separate sites; custom frontend and API domains under the same site are the most reliable deployment. After deployment, verify login and a page refresh on iPhone Safari and Android browsers, since desktop browser checks do not confirm mobile third-party-cookie behavior.

## Development scripts

```bash
npm run dev      # Start the Vite development server
npm run build    # Type-check and create a production build in dist/
npm run preview  # Preview the production build locally
npm run lint     # Run ESLint
npm test         # Run the Vitest test suite
```


## Project structure

- `src/pages/`: route-level pages
- `src/features/`: feature modules such as auth, admin, exhibitions, the 3D object viewer, search and bookmarks
- `src/components/`: shared UI and navigation
- `src/layouts/`: shared page layouts
- `src/lib/`: small shared helpers (dates, rich text, search text, YouTube links)
- `src/services/api/`: API client configuration

## 3D models

The 3D models in `public/models/` are third-party models used under public licences. The object viewer shows each model's credit next to it, and new objects are added in `src/features/object-viewer/objects.ts`.


## Related project

The [REKÒ Backend](https://github.com/NemoCode-3011/Rekonekt-Backend) provides the API, database and media services this app uses.
