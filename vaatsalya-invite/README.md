# Vaatsalya's First Birthday — invitation

## Fill in later (one file)
`src/event.config.js` → `mapsUrl` (Google Maps share link) and `rsvpWhatsAppNumber` (with country code, e.g. `+91 98xxx xxxxx`).
Empty = button hidden. Then run `npm run build` again.

## Preview
```
npm install
npm run dev        # http://localhost:5173
npm run build && npm run preview   # production build at http://localhost:4173
```

## Photos
Originals live untouched in `photos-source/`. Choices, crops and positions are in `src/event.config.js`.
After changing a crop: `npm run photos`. Rebuild the share card: `npm run share-image`.

## Host & share
Upload the `dist/` folder to Netlify Drop (https://app.netlify.com/drop), copy the link, paste it into WhatsApp with
`Vaatsalya_First_Birthday_Invite.jpg`.
