export const UFC = { organization: "ufc", discipline: "mma" } as const;
export const RAF = { organization: "raf", discipline: "freestyle_wrestling" } as const;

export type Organization = { organization: string; discipline: string };
