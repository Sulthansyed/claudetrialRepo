// "Est. 1760?" (Creed) — the single timeline. 84 BPM. film.js, tools/export.mjs and mix.py (out/timeline.json) read it.
export const BPM = 84, BEAT = 60 / BPM, DUR = 62.5;
export const W = 1080, H = 1920;

// narration: start times (s). Durations and word timings come from voice/out at export time.
export const VOICE = [
  { id: 'l1', t: 0.45 },
  { id: 'l2', t: 5.25 },
  { id: 'l3', t: 7.75 },
  { id: 'l4', t: 12.85 },
  { id: 'l5', t: 15.55 },
  { id: 'l6', t: 18.85 },
  { id: 'l7', t: 25.75 },
  { id: 'l8', t: 34.6 },
  { id: 'l9', t: 39.05 },
  { id: 'l10', t: 46.1 },
  { id: 'l11', t: 54.35 },
];

// caption chunks per line (what is shown; digits, not words). Each chunk starts on the word given by `at`
// (index into Whisper's word list for that line), so captions follow the real speech.
export const CAPS = {
  l1: [['1760.', 0], ['A pair of scented gloves', 1], ['for King George III.', 6]],
  l2: [["That's how Creed tells", 0], ['its own origin story.', 4]],
  l3: [['Then a royal warrant', 0], ['from Queen Victoria.', 4], ['An empress in Paris.', 7]],
  l4: [['So we went to the archive.', 0]],
  l5: [['The Creed name is real.', 0], ['Henry Creed was a tailor.', 5]],
  l6: [['This is his invoice from 1902.', 0], ['25, rue de la Paix, Paris.', 6], ["It's for clothes.", 11]],
  l7: [["What researchers say", 0], ["they haven't found:", 3], ['any Creed perfume', 6], ['from before about 1970.', 9], ['No bottle.', 13], ['No receipt.', 15], ['No label.', 17]],
  l8: [['The first Creed perfume trademark?', 0], ['France, 1979.', 5]],
  l9: [['Then, in 2010: Aventus.', 0], ['Launched for a 250th birthday.', 4], ["It became the house's bestseller.", 9]],
  l10: [['In 2023, Creed was bought', 0], ['by Kering, the owner of Gucci.', 5], ['The reported price:', 11], ['about €3.5 billion.', 14]],
  l11: [['A 260-year-old legend…', 0], ['or a 50-year-old success story?', 5], ['Tell us in the comments.', 12]],
};

// key actions (s). Some are tied to words at export time (see WORDHITS); these are the defaults.
export const HIT = {
  liftG: 4.5,         // loupe lifts off George III
  dropV: 8.95,        // loupe lands on Victoria ("Queen")
  liftV: 10.35,
  dropE: 10.75,       // loupe lands on Eugénie ("empress")
  liftE: 12.1,
  pullTop: 12.2,      // pull back over the three portraits
  sourceTags: 12.7,   // "SOURCE: THE BRAND" tags land
  hush: 14.7,         // silence before the archive
  dropH: 15.3,        // loupe clack on Henry Creed's glass negative (first sound after the hush)
  develop: 15.45,     // negative → positive under the loupe
  tailor: 17.9,       // "tailor" reading
  liftH: 19.0,
  dropI: 19.95,       // loupe lands on the invoice
  year1902: 20.2,
  address: 21.55,     // address line lights up
  clothes: 24.3,
  liftI: 25.85,
  slots: 27.2,        // the three empty catalogue slots draw in
  c1970: 29.6,
  noBottle: 31.4, noReceipt: 32.4, noLabel: 33.4,
  ruler: 34.9,        // the timeline ruler starts drawing from 1970
  y1979: 38.0,
  y2010: 39.5,
  aventus: 40.3,
  anniv: 42.6,        // 1760 + 250 = 2010
  y2023: 46.9,
  bn: 53.2,           // glass accent on €3.5 bn
  price: 50.4,        // the reported price line appears
  pullAll: 54.2,      // pull back over the whole table
  index: 54.7,        // index rows fly in
  comments: 57.7,
  lightsOff: 59.8,
};

// hits snapped to a word: [hit, line, word index, 'start'|'end']
export const WORDHITS = [
  ['dropV', 'l3', 5, 'start'], ['dropE', 'l3', 8, 'start'], ['tailor', 'l5', 9, 'start'],
  ['year1902', 'l6', 5, 'start'], ['address', 'l6', 7, 'start'], ['clothes', 'l6', 11, 'start'],
  ['c1970', 'l7', 12, 'start'], ['noBottle', 'l7', 13, 'start'], ['noReceipt', 'l7', 15, 'start'], ['noLabel', 'l7', 17, 'start'],
  ['y1979', 'l8', 6, 'start'], ['y2010', 'l9', 2, 'start'], ['aventus', 'l9', 3, 'start'], ['anniv', 'l9', 7, 'start'], ['y2023', 'l10', 1, 'start'],
  ['bn', 'l10', 19, 'start'], ['price', 'l10', 11, 'start'], ['comments', 'l11', 12, 'start'],
];
