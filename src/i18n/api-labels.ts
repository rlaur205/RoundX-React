import type { Translations } from './translations';

type ApiLabel = keyof Translations['api'];

const apiLabels: Record<string, ApiLabel> = {
  orthodox: 'orthodox',
  southpaw: 'southpaw',
  switch: 'switch',
  'open stance': 'open',
  sideways: 'sideways',
  'catch weight': 'catchweight',
  catchweight: 'catchweight',
  punch: 'punch',
  punches: 'punches',
  elbows: 'elbows',
  'head kick': 'headKick',
  kick: 'kick',
  'triangle choke': 'triangleChoke',
  kimura: 'kimura',
  'rear naked choke': 'rearNakedChoke',
  'technical decision': 'technicalDecision',
  'technical submission': 'technicalSubmission',
  disqualification: 'dq',
  dq: 'dq',
};

export function translateApiLabel(value: string | undefined | null, t: Translations) {
  const key = value?.trim().toLowerCase().replace(/[-_]/g, ' ');
  return key && Object.hasOwn(apiLabels, key) ? t.api[apiLabels[key]] : value;
}
