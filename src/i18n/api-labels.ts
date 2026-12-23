import type { Translations } from './translations';

type ApiLabel = keyof Translations['api'];
type Method = keyof Translations['methods'];

const apiLabels: Record<string, ApiLabel> = {
  orthodox: 'orthodox',
  southpaw: 'southpaw',
  switch: 'switch',
  'open stance': 'open',
  open: 'open',
  sideways: 'sideways',
  'catch weight': 'catchweight',
  catchweight: 'catchweight',
  punch: 'punch',
  punches: 'punches',
  elbows: 'elbows',
  elbow: 'elbows',
  'head kick': 'headKick',
  kick: 'kick',
  'triangle choke': 'triangleChoke',
  armbar: 'armbar',
  'arm bar': 'armbar',
  kimura: 'kimura',
  'rear naked choke': 'rearNakedChoke',
  'technical decision': 'technicalDecision',
  'technical submission': 'technicalSubmission',
  disqualification: 'dq',
  dq: 'dq',
};

const methods: Record<string, Method> = {
  'ko/tko': 'KO/TKO',
  'ko / tko': 'KO/TKO',
  submission: 'SUB',
  sub: 'SUB',
  'decision unanimous': 'U-DEC',
  'unanimous decision': 'U-DEC',
  'u dec': 'U-DEC',
  'decision split': 'S-DEC',
  'split decision': 'S-DEC',
  's dec': 'S-DEC',
  'decision majority': 'M-DEC',
  'majority decision': 'M-DEC',
  'm dec': 'M-DEC',
  draw: 'DRAW',
  'decision draw': 'DRAW',
  'no contest': 'NC',
  nc: 'NC',
};

export function translateApiLabel(value: string | undefined | null, t: Translations) {
  const key = value?.trim().toLowerCase().replace(/[-_\s]+/g, ' ');
  if (key && Object.hasOwn(methods, key)) return t.methods[methods[key]];
  return key && Object.hasOwn(apiLabels, key) ? t.api[apiLabels[key]] : value;
}
