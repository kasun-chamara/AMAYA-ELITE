# Amaya Elite parcel label

Parcel label maker: fill in the form, check the preview, then download an A4 landscape PDF or photo, or print it.
Next.js (App Router), TypeScript and Tailwind CSS v4. There is no backend; details stay in the browser's `localStorage`.

## Run

Needs Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. For production: `npm run build`, then `npm start`.

## Deploy

Push to GitHub and import the repository in Vercel. No settings or environment variables are needed.

## Where to change things

| What | File |
| --- | --- |
| Business name, thank-you text, sizes, colours | `src/lib/label-data.ts` |
| Label layout | `src/lib/draw-label.ts` |
| PDF, photo and print | `src/lib/export-label.ts` |
| Form | `src/components/LabelForm.tsx` |
| Preview page | `src/components/LabelPreview.tsx` |
| Page colours and fonts | `src/app/globals.css` |
| Logo on the label (square image, cropped to a circle) | `public/logo.png` |
| Browser tab icon | `src/app/icon.png` |

The preview, PDF, photo and print all use `drawLabel()`, so a change there shows up in all four.
