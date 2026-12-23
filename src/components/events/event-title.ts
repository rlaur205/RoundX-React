import type { MmaEvent } from '@/types/mma';

export function eventSeriesTitle(event: MmaEvent) {
  const separator = event.name.indexOf(':');
  return separator > 0 ? event.name.slice(0, separator).trim() : event.shortName || event.promotion;
}

export function eventHeadline(event: MmaEvent) {
  const series = eventSeriesTitle(event);
  const remainder = event.name.startsWith(series) ? event.name.slice(series.length).replace(/^[:\s–-]+/, '') : event.name;
  return (remainder || event.subtitle || '').replace(/\s+vs\.?\s+/gi, ' / ');
}
