import type { RafResources } from '../../backend/src/providers/cito-raf';

export type RafEvent = RafResources['upcoming'][number];
export type RafCard = RafResources['event'];
export type RafBout = RafResources['bout'];
export type RafAthlete = RafResources['athlete'];
export type RafAthleteRef = Pick<RafAthlete, 'id' | 'name'>;
export type RafHeadshot = NonNullable<RafAthlete['headshot']>;
export type RafDivisionDetail = RafResources['division'];
export type RafDivision = RafResources['divisions'][number];
export type RafTitle = RafResources['champions'][number];
export type RafSearch = RafResources['search'][number];
export type RafLiveEvent = RafResources['live'];

export interface RafLive {
  state: 'tracking' | 'outside_event_window';
  recommendedPollSeconds: number | null;
  events: RafLiveEvent[];
}
