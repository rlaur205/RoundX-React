import type { FightSnapshot } from "../../../src/features/live-activities/contract";

export type Platform = "apns" | "fcm";
export type PushUpdate = { snapshot: FightSnapshot; timestamp: number; end: boolean; important: boolean };
export type Delivery = "accepted" | "invalid" | "throttled" | "unavailable" | "rejected";
export type DeliveryResult = Delivery | { status: "throttled" | "unavailable"; retryAt: number };

export interface ActivityTransport {
	send(token: string, update: PushUpdate, eventId: string, bootstrap: boolean): Promise<DeliveryResult>;
}

export const encode = (value: string) => new TextEncoder().encode(value);
export const base64url = (value: Uint8Array) => btoa(String.fromCharCode(...value))
	.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");

export function pkcs8(pem: string): Uint8Array<ArrayBuffer> {
	return Uint8Array.from(atob(pem.replaceAll("\\n", "\n").replace(/-----[^-]+-----|\s/g, "")),
		(char) => char.charCodeAt(0));
}
