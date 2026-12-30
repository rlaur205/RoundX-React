// Keep the fence beyond the lifetime of any Firebase token issued before deletion.
export const ACCOUNT_DELETION_FENCE_MS = 2 * 60 * 60 * 1000;
