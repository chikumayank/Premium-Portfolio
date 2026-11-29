// ─────────────────────────────────────────────────────────────
//  Vaatsalya's first-birthday invitation — the ONE file to edit.
// ─────────────────────────────────────────────────────────────

export const event = {
  child: 'Vaatsalya',
  occasion: 'First birthday',
  hosts: 'Mayank & Shivangi',
  dateLabel: 'Wednesday, 25 November 2026',
  timeLabel: '7:00 PM onwards',
  timeZone: 'India Standard Time',
  venue: 'Terrace Clubhouse, Iconic Tower',
  address: 'Cloud Nine Apartments, Ghaziabad',

  // ── Fill these two in later. Leave as '' to keep the buttons hidden. ──
  // Paste the Google Maps share link for the exact pin, e.g. 'https://maps.app.goo.gl/…'
  mapsUrl: '',
  // WhatsApp number with country code, digits only or with + and spaces, e.g. '+91 98xxx xxxxx'
  rsvpWhatsAppNumber: '',

  rsvpMessage: "Hi Mayank and Shivangi! I'm replying to Vaatsalya's first birthday invitation.",

  // Optional: put an audio file in /public (e.g. 'music.mp3') to play softly after the first tap.
  musicFile: '',
};

// ─────────────────────────────────────────────────────────────
//  Photos. `source` is a file in /photos-source (originals are never modified).
//  `crop` = [left, top, width, height] in source pixels (removes phone/screenshot bars and other people).
//  `position` = CSS object-position used when the web copy is shown in its frame.
//  After changing a crop, run:  npm run photos
// ─────────────────────────────────────────────────────────────
export const photos = {
  portrait: { source: 'f4205745-image.jpg', crop: [0, 430, 520, 650], position: '50% 30%', alt: 'Vaatsalya smiling in a yellow shirt' },

  // A recognisably earlier baby photo for the small oval beside the big "1". Set to null to show the numeral alone.
  earlier: null,

  album: [
    { source: 'ed2786d1-image.jpg', crop: [0, 300, 560, 700], position: '45% 35%', alt: 'Vaatsalya laughing in pink sunglasses' },
    { source: '36092a86-image.jpg', crop: [485, 880, 310, 388], position: '50% 30%', alt: 'Vaatsalya giggling in a green polo' },
    { source: '0772485a-image.jpg', crop: [210, 1000, 360, 450], position: '50% 35%', alt: 'Vaatsalya laughing in a checked shirt' },
    { source: '2.jpg', crop: [0, 0, 458, 572], position: '50% 50%', alt: 'Vaatsalya with a yellow smiley balloon' },
    { source: '3.jpg', crop: [690, 455, 345, 431], position: '50% 30%', alt: 'Vaatsalya in a striped cap' },
    { source: '4.jpg', crop: [430, 20, 400, 500], position: '50% 40%', alt: 'Vaatsalya sitting on a big white bed' },
    { source: '1.png', crop: null, position: '50% 40%', alt: 'Vaatsalya with a flower behind his ear' },
  ],

  // Closing print of the album, shown with "With love, Mayank & Shivangi" underneath.
  family: { source: '44e23c5c-image.jpg', crop: [0, 470, 1080, 1435], position: '50% 40%', alt: 'Vaatsalya laughing with Mumma' },
};
