const ufcStyle = /^https:\/\/(?:www\.)?ufc(?:espanol)?\.com\/images(\/styles\/[a-z0-9_-]+\/s3\/[^?#\\\s]+)(?:[?#].*)?$/i;
const imageCdn = 'https://dmxg5wxfqgb4u.cloudfront.net';

export function standingPortraitUrl(source?: string | null): string | undefined {
  if (!source) return undefined;
  return /\/styles\/(event_fight_card_upper_body_of_standing_athlete|athlete_bio_full_body)\//.test(source.split(/[?#]/, 1)[0])
    ? source : undefined;
}

export function isHeadshotPortrait(source?: string): boolean {
  return source?.split(/[?#]/, 1)[0].includes('/styles/event_results_athlete_headshot/') ?? false;
}

export function ufcPortraitCdn(source: string): string | undefined {
  const path = ufcStyle.exec(source)?.[1];
  // The CDN stores the same resized asset without Drupal's token or /images prefix.
  return path ? imageCdn + path : undefined;
}
