const ufcStyle = /^https:\/\/(?:www\.)?ufc(?:espanol)?\.com\/images(\/styles\/[a-z0-9_-]+\/s3\/[^?#\\\s]+)(?:[?#].*)?$/i;
const imageCdn = 'https://dmxg5wxfqgb4u.cloudfront.net';

export function ufcPortraitCdn(source: string): string | undefined {
  const path = ufcStyle.exec(source)?.[1];
  // The CDN stores the same resized asset without Drupal's token or /images prefix.
  return path ? imageCdn + path : undefined;
}
