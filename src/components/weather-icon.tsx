import { SvgXml } from 'react-native-svg';

import { WeatherKind } from '@/lib/weather';

const ICONS: Record<WeatherKind | 'frost', string> = {
  sun: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="#f5b82e"/><g stroke="#f5b82e" stroke-width="2" stroke-linecap="round"><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></g></svg>`,
  part: `<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="4" fill="#f5b82e"/><path d="M8 20h9.5a3.6 3.6 0 0 0 .5-7.2A5.4 5.4 0 0 0 7.6 12 3.9 3.9 0 0 0 8 20z" fill="#b8c7d3"/></svg>`,
  cloud: `<svg viewBox="0 0 24 24"><path d="M7 19h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 10.5 4.3 4.3 0 0 0 7 19z" fill="#9fb3c4"/></svg>`,
  fog: `<svg viewBox="0 0 24 24"><path d="M7 13h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 4.5 4.3 4.3 0 0 0 7 13z" fill="#b8c7d3"/><g stroke="#9fb3c4" stroke-width="2" stroke-linecap="round"><path d="M4 17h16M6 21h12"/></g></svg>`,
  rain: `<svg viewBox="0 0 24 24"><path d="M7 15h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 6.5 4.3 4.3 0 0 0 7 15z" fill="#8ea3b6"/><g stroke="#2f80c9" stroke-width="2" stroke-linecap="round"><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/></g></svg>`,
  snow: `<svg viewBox="0 0 24 24"><path d="M7 15h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 6.5 4.3 4.3 0 0 0 7 15z" fill="#a9bccb"/><g fill="#5aa7e0"><circle cx="8" cy="19" r="1.4"/><circle cx="12" cy="21" r="1.4"/><circle cx="16" cy="19" r="1.4"/></g></svg>`,
  storm: `<svg viewBox="0 0 24 24"><path d="M7 14h10a4 4 0 0 0 .6-8A6 6 0 0 0 6 5.5 4.3 4.3 0 0 0 7 14z" fill="#7d93a8"/><path d="M13 14l-3 5h3l-2 4 5-6h-3l2-3z" fill="#f5b82e"/></svg>`,
  frost: `<svg viewBox="0 0 24 24" fill="none" stroke="#5aa7e0" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2"/></svg>`,
};

export function WeatherIcon({ kind, size }: { kind: WeatherKind | 'frost'; size: number }) {
  return <SvgXml xml={ICONS[kind]} width={size} height={size} />;
}
