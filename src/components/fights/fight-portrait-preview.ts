import type { Fight, Fighter } from '@/types/mma';

interface FightPortraitPreview {
  title: string;
  fight: Fight;
  red: Fighter;
  blue: Fighter;
}

let latest: FightPortraitPreview | undefined;

// Keep the known matchup visible while the canonical detail request resolves.
export function setFightPortraitPreview(preview: FightPortraitPreview) {
  latest = preview;
}

export function getFightPortraitPreview(id: string | undefined) {
  return latest?.fight.id === id ? latest : undefined;
}
