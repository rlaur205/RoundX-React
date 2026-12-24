import type { Fight, MmaEvent } from '@/types/mma';

type EventTitle = Pick<MmaEvent, 'name' | 'shortName' | 'subtitle'> & { promotion: string };
export type EventCardData = EventTitle & Pick<MmaEvent, 'dateIso' | 'eventTimeZone' | 'status' | 'venue' | 'city'> & {
  fights: Pick<Fight, 'isMainEvent' | 'redFighterId' | 'blueFighterId' | 'result'>[];
};

export function eventSeriesTitle(event: EventTitle) {
  const separator = event.name.indexOf(':');
  return separator > 0 ? event.name.slice(0, separator).trim() : event.shortName || event.promotion;
}

export function eventHeadline(event: EventTitle) {
  const series = eventSeriesTitle(event);
  const remainder = event.name.startsWith(series) ? event.name.slice(series.length).replace(/^[:\s–-]+/, '') : event.name;
  return (remainder || event.subtitle || '').replace(/\s+vs\.?\s+/gi, ' / ');
}
