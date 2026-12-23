const ufcStyle = /^https:\/\/(?:www\.)?ufc(?:espanol)?\.com\/images(\/styles\/[a-z0-9_-]+\/s3\/[^?#\\\s]+)(?:[?#].*)?$/i;
const imageCdn = 'https://dmxg5wxfqgb4u.cloudfront.net';

export const portraitInsets = { top: 7, left: 4, right: 4 } as const;

export function standingPortraitUrl(source?: string | null): string | undefined {
  if (!source) return undefined;
  return /\/styles\/(event_fight_card_upper_body_of_standing_athlete|athlete_bio_full_body)\//.test(source.split(/[?#]/, 1)[0])
    ? source : undefined;
}

export function isHeadshotPortrait(source?: string): boolean {
  return source?.split(/[?#]/, 1)[0].includes('/styles/event_results_athlete_headshot/') ?? false;
}

export function preferredStandingPortrait(fighter?: { photoUrl?: string; standingPhotoUrl?: string }) {
  return standingPortraitUrl(fighter?.photoUrl) ? undefined : fighter?.standingPhotoUrl;
}

export function bustAspectRatio(source?: string, ratio?: number): number {
  return ratio !== undefined && (ratio >= 1.2 || isHeadshotPortrait(source)) ? ratio : 0;
}

export function pairedPortraitHeight(standardHeight: number, columnWidth: number, bustRatio: number): number {
  const imageWidth = columnWidth - portraitInsets.left - portraitInsets.right;
  if (bustRatio <= 0 || imageWidth <= 0) return standardHeight;
  return Math.min(standardHeight, portraitInsets.top + imageWidth / bustRatio);
}

export function ufcPortraitCdn(source: string): string | undefined {
  const path = ufcStyle.exec(source)?.[1];
  // The CDN stores the same resized asset without Drupal's token or /images prefix.
  return path ? imageCdn + path : undefined;
}
