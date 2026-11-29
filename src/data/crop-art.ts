// Drawn crop pictures (flat style, 120x120 SVG). Crops without a drawing fall
// back to their emoji. Drawn for Grow eat, so there is no licence to track.

const shadow = '<ellipse cx="60" cy="108" rx="30" ry="5" fill="#0b2a18" opacity=".10"/>';

export const CROP_ART: Record<string, string> = {
apple: `<svg viewBox="0 0 120 120">${shadow}
 <path d="M60 104c-8 3-20 2-28-8-9-11-10-30-1-42 8-10 20-11 29-6 9-5 21-4 29 6 9 12 8 31-1 42-8 10-20 11-28 8z" fill="#e5483b"/>
 <path d="M60 104c-8 3-20 2-28-8-4-5-7-12-7-19 6 12 20 22 37 22 13 0 24-6 30-15-1 5-3 9-6 12-8 10-18 11-26 8z" fill="#c4352c"/>
 <ellipse cx="42" cy="62" rx="7" ry="11" transform="rotate(25 42 62)" fill="#fff" opacity=".28"/>
 <path d="M60 48c0-8 2-14 6-19" stroke="#6b4423" stroke-width="4" stroke-linecap="round" fill="none"/>
 <path d="M65 34c6-10 18-12 26-8-4 9-15 13-26 8z" fill="#5daa4a"/><path d="M65 34c8-3 16-5 26-8" stroke="#3f8a35" stroke-width="1.5" fill="none"/>
</svg>`,
aubergine: `<svg viewBox="0 0 120 120">${shadow}
 <path d="M44 40c14-6 30 2 38 20 9 20 6 40-8 46-15 6-28-6-34-24-6-17-7-36 4-42z" fill="#5c2d72"/>
 <path d="M82 60c9 20 6 40-8 46-10 4-19 0-26-8 12 4 26 0 31-12 4-9 4-19 3-26z" fill="#47205a"/>
 <ellipse cx="52" cy="62" rx="5" ry="14" transform="rotate(-20 52 62)" fill="#fff" opacity=".22"/>
 <path d="M38 44c6-10 22-14 32-6-6 2-8 8-14 8-5 0-6 6-12 6-3 0-6-3-6-8z" fill="#5fa548"/>
 <path d="M44 46c-4 6-4 12-1 16M58 46c2 6 6 9 11 10" stroke="#5fa548" stroke-width="5" stroke-linecap="round" fill="none"/>
 <path d="M50 38c-2-8-6-14-12-18" stroke="#4d8a3b" stroke-width="5" stroke-linecap="round" fill="none"/>
</svg>`,
basil: `<svg viewBox="0 0 120 120">${shadow}
 <path d="M60 106V30" stroke="#4a8f3c" stroke-width="4" stroke-linecap="round"/>
 <g fill="#4fae4a">
  <path d="M60 92c-10-12-28-12-34-4 8 10 24 12 34 4z"/><path d="M60 92c10-12 28-12 34-4-8 10-24 12-34 4z"/>
  <path d="M60 68c-9-11-25-12-31-4 7 9 22 11 31 4z"/><path d="M60 68c9-11 25-12 31-4-7 9-22 11-31 4z"/>
 </g>
 <g fill="#66c45a"><path d="M60 46c-7-9-20-10-25-3 6 7 18 9 25 3z"/><path d="M60 46c7-9 20-10 25-3-6 7-18 9-25 3z"/>
  <path d="M60 32c-3-8 0-15 0-15s3 7 0 15z"/><path d="M60 34c-6-4-8-11-8-11s7 2 8 11zM60 34c6-4 8-11 8-11s-7 2-8 11z"/></g>
 <g stroke="#2f7a2c" stroke-width="1.3" fill="none" opacity=".7"><path d="M60 92c-10-4-20-5-30-4M60 92c10-4 20-5 30-4M60 68c-9-4-18-5-27-4M60 68c9-4 18-5 27-4M60 46c-7-3-14-4-21-3M60 46c7-3 14-4 21-3"/></g>
</svg>`,
beetroot: `<svg viewBox="0 0 120 120">${shadow}
 <path d="M54 52c-6-14-16-22-26-24 0 12 10 22 26 24z" fill="#4c9a43"/><path d="M66 52c6-14 16-22 26-24 0 12-10 22-26 24z" fill="#4c9a43"/>
 <path d="M60 52c-4-16-2-30 4-38 6 10 4 26-4 38z" fill="#5fae52"/>
 <path d="M54 52c-8-6-16-14-24-22M66 52c8-6 16-14 24-22M60 52c0-12 2-24 4-36" stroke="#b02a55" stroke-width="2.4" stroke-linecap="round" fill="none"/>
 <path d="M60 100c-16 0-28-10-28-24s12-26 28-26 28 12 28 26-12 24-28 24z" fill="#a3214f"/>
 <path d="M88 76c0 14-12 24-28 24-12 0-22-6-26-15 7 6 16 9 26 9 14 0 25-7 28-18z" fill="#82183f"/>
 <ellipse cx="48" cy="68" rx="7" ry="9" fill="#fff" opacity=".22"/>
 <path d="M60 100c0 4 1 6 3 10" stroke="#82183f" stroke-width="2.5" stroke-linecap="round" fill="none"/>
</svg>`,
tomato: `<svg viewBox="0 0 120 120">${shadow}
 <path d="M40 18c10 6 26 6 36 14 8 6 10 14 12 22" stroke="#4d8f3c" stroke-width="4" stroke-linecap="round" fill="none"/>
 <path d="M58 26c0 8-6 16-10 22M84 40c0 6 0 10-2 12" stroke="#4d8f3c" stroke-width="3" stroke-linecap="round" fill="none"/>
 <circle cx="46" cy="76" r="27" fill="#e5483b"/>
 <path d="M73 76a27 27 0 0 1-48 17c18 6 38-2 45-24 2 2 3 4 3 7z" fill="#c4352c"/>
 <circle cx="82" cy="68" r="17" fill="#f0643d"/>
 <path d="M99 68a17 17 0 0 1-30 11c12 3 24-3 28-16 1 2 2 3 2 5z" fill="#d24e2f"/>
 <ellipse cx="36" cy="66" rx="6" ry="9" transform="rotate(30 36 66)" fill="#fff" opacity=".3"/>
 <ellipse cx="76" cy="61" rx="4" ry="6" transform="rotate(30 76 61)" fill="#fff" opacity=".3"/>
 <path d="M46 50l4 -6 2 7 7-1-5 5 5 5-7-1-2 6-4-5-5 4 1-6-7-2 7-3z" fill="#4d8f3c"/>
 <path d="M82 51l3-5 2 5 5 0-4 4 3 4-5-1-1 5-3-4-4 3 1-5-5-2 5-2z" fill="#4d8f3c"/>
</svg>`,
carrot: `<svg viewBox="0 0 120 120">${shadow}
 <path d="M60 42c-6-10-16-18-24-20 2 10 12 18 24 20z" fill="#4fa645"/><path d="M60 42c6-10 16-18 24-20-2 10-12 18-24 20z" fill="#4fa645"/>
 <path d="M60 42c-3-12-1-24 4-32 5 9 3 22-4 32z" fill="#64b955"/>
 <path d="M44 44c10-6 22-6 32 0l-14 62c-1 4-3 4-4 0z" fill="#f28a2e"/>
 <path d="M76 44l-14 62c-1 4-3 4-4 0l-2-10c6-14 12-34 14-54 2 0 4 1 6 2z" fill="#d9701c"/>
 <g stroke="#c8641a" stroke-width="2" stroke-linecap="round"><path d="M50 56h8M62 66h7M52 76h6M60 86h5"/></g>
 <ellipse cx="52" cy="58" rx="3" ry="10" fill="#fff" opacity=".25"/>
</svg>`,
garlic: `<svg viewBox="0 0 120 120">${shadow}
 <path d="M55 20c0 10-2 18 5 24 7-6 5-14 5-24z" fill="#cdbfa5"/>
 <path d="M60 40c4 8 28 16 28 40 0 18-14 26-28 26s-28-8-28-26c0-24 24-32 28-40z" fill="#fbf8f2" stroke="#c9b99c" stroke-width="2"/>
 <path d="M88 80c0 18-14 26-28 26-10 0-20-4-25-13 8 6 16 8 25 8 14 0 26-8 28-21z" fill="#e9dfcc"/>
 <g stroke="#cbbb9f" stroke-width="2" fill="none" stroke-linecap="round"><path d="M60 46c-6 14-8 34-4 58M60 46c6 14 8 34 4 58M58 48c-14 10-20 28-14 52M62 48c14 10 20 28 14 52"/></g>
 <path d="M44 64c-4 10-4 22 2 32" stroke="#c9a2c4" stroke-width="4" stroke-linecap="round" opacity=".55" fill="none"/>
 <path d="M76 64c4 10 4 22-2 32" stroke="#c9a2c4" stroke-width="4" stroke-linecap="round" opacity=".55" fill="none"/>
 <g stroke="#c9bda6" stroke-width="1.6" stroke-linecap="round"><path d="M54 106l-3 5M60 106v6M66 106l3 5"/></g>
</svg>`,
strawberry: `<svg viewBox="0 0 120 120">${shadow}
 <path d="M60 106C40 96 30 76 33 60c3-13 15-17 27-13 12-4 24 0 27 13 3 16-7 36-27 46z" fill="#e63946"/>
 <path d="M87 60c3 16-7 36-27 46-8-4-14-10-19-17 12 8 30 6 40-8 4-6 6-14 6-21z" fill="#c42a37"/>
 <g fill="#ffd166"><ellipse cx="48" cy="64" rx="1.6" ry="2.6"/><ellipse cx="60" cy="60" rx="1.6" ry="2.6"/><ellipse cx="72" cy="64" rx="1.6" ry="2.6"/><ellipse cx="44" cy="78" rx="1.6" ry="2.6"/><ellipse cx="56" cy="74" rx="1.6" ry="2.6"/><ellipse cx="68" cy="76" rx="1.6" ry="2.6"/><ellipse cx="78" cy="76" rx="1.6" ry="2.6"/><ellipse cx="52" cy="88" rx="1.6" ry="2.6"/><ellipse cx="64" cy="88" rx="1.6" ry="2.6"/><ellipse cx="58" cy="98" rx="1.6" ry="2.6"/></g>
 <ellipse cx="45" cy="70" rx="4" ry="8" transform="rotate(20 45 70)" fill="#fff" opacity=".22"/>
 <path d="M60 50c-8-2-16 0-22 4 6 2 14 2 22-4zM60 50c8-2 16 0 22 4-6 2-14 2-22-4zM60 50c-4-6-10-8-16-8 2 5 8 8 16 8zM60 50c4-6 10-8 16-8-2 5-8 8-16 8z" fill="#4fa645"/>
 <path d="M60 50c0-8 2-14 6-18" stroke="#3f8a35" stroke-width="3" stroke-linecap="round" fill="none"/>
</svg>`,
};

/** Soft tile colour behind each crop picture. */
export const CROP_TINT: Record<string, string> = {
  apple: '#fde3dc',
  aubergine: '#ece3f2',
  basil: '#dff0e3',
  beetroot: '#f3dceb',
  tomato: '#fde3dc',
  carrot: '#fde7d2',
  garlic: '#e5eedc',
  strawberry: '#fde0e3',
};

const FALLBACK_TINTS = ['#e2f1d8', '#e7efe2', '#f1ecd9', '#dcefe7'];

export function cropTint(id: string): string {
  return CROP_TINT[id] ?? FALLBACK_TINTS[id.length % FALLBACK_TINTS.length];
}
