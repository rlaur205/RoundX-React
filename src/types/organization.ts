export const organizations = [
  { id: 'ufc', name: 'UFC' },
  { id: 'raf', name: 'Real American Freestyle' },
] as const;

export type OrganizationId = (typeof organizations)[number]['id'];

export function readOrganization(value: unknown): OrganizationId {
  return organizations.find(({ id }) => id === value)?.id ?? 'ufc';
}
