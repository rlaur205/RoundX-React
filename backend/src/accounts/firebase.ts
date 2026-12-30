import { createRemoteJWKSet, customFetch, decodeProtectedHeader, jwtVerify, type JWTPayload } from "jose";

import { firebaseProjectId, type RoundXAccount } from "../../../src/types/account";

const keys = createRemoteJWKSet(
	new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
	{ [customFetch]: (...args) => fetch(...args) },
);

export type AccountErrorCode = "invalid_session" | "reauth_required" | "email_conflict" | "deletion_pending" | "accounts_unavailable";

export class AccountError extends Error {
	constructor(readonly code: AccountErrorCode) {
		super(code);
	}
}

interface Identity {
	token: string;
	uid: string;
	authTime: number;
}

export async function verifyFirebaseSession(authorization: string | null, projectId = firebaseProjectId): Promise<Identity> {
	const token = authorization?.match(/^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/i)?.[1];
	if (!token || token.length > 8192) throw new AccountError("invalid_session");

	const now = Math.floor(Date.now() / 1000);
	let payload: JWTPayload;
	try {
		const { kid } = decodeProtectedHeader(token);
		if (typeof kid !== "string" || !kid) throw new AccountError("invalid_session");
		({ payload } = await jwtVerify(token, keys, {
			algorithms: ["RS256"],
			issuer: `https://securetoken.google.com/${projectId}`,
			audience: projectId,
			requiredClaims: ["sub", "exp", "iat", "auth_time"],
		}));
	} catch (error) {
		if (error instanceof AccountError) throw error;
		const code = (error as { code?: string })?.code;
		if (code && [
			"ERR_JWS_INVALID", "ERR_JWT_INVALID", "ERR_JWT_EXPIRED", "ERR_JWT_CLAIM_VALIDATION_FAILED",
			"ERR_JOSE_ALG_NOT_ALLOWED", "ERR_JWS_SIGNATURE_VERIFICATION_FAILED", "ERR_JWKS_NO_MATCHING_KEY",
		].includes(code)) throw new AccountError("invalid_session");
		throw new AccountError("accounts_unavailable");
	}
	const { sub, iat, auth_time: authTime, firebase } = payload;
	const tenant = typeof firebase === "object" && firebase !== null && "tenant" in firebase;
	if (payload.aud !== projectId || !sub || sub.length > 128 ||
		typeof iat !== "number" || !Number.isSafeInteger(iat) || iat > now ||
		typeof authTime !== "number" || !Number.isSafeInteger(authTime) || authTime <= 0 || authTime > iat || tenant) {
		throw new AccountError("invalid_session");
	}
	return { token, uid: sub, authTime };
}

interface FirebaseUser {
	localId: string;
	email?: string;
	emailVerified?: boolean;
	displayName?: string;
	photoUrl?: string;
	disabled?: boolean;
	validSince?: string;
}

async function callFirebase(action: "lookup" | "delete", apiKey: string, token: string) {
	const url = new URL(`https://identitytoolkit.googleapis.com/v1/accounts:${action}`);
	url.searchParams.set("key", apiKey);
	try {
		const response = await fetch(url, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ idToken: token }),
			redirect: "manual",
			signal: AbortSignal.timeout(8000),
		});
		const data = await response.json() as { kind?: string; error?: { message?: string }; users?: FirebaseUser[] };
		if (response.ok) {
			if (!data || data.error || (action === "lookup" && !Array.isArray(data.users)
				&& (data.users !== undefined || data.kind !== "identitytoolkit#GetAccountInfoResponse"))) {
				throw new AccountError("accounts_unavailable");
			}
			return data;
		}
		const code = data.error?.message;
		if (code === "USER_NOT_FOUND" || code === "EMAIL_NOT_FOUND") return null;
		if (code === "CREDENTIAL_TOO_OLD_LOGIN_AGAIN") throw new AccountError("reauth_required");
		if (code && ["INVALID_ID_TOKEN", "TOKEN_EXPIRED", "USER_DISABLED"].includes(code)) {
			throw new AccountError("invalid_session");
		}
	} catch (error) {
		if (error instanceof AccountError) throw error;
	}
	throw new AccountError("accounts_unavailable");
}

export async function activeFirebaseUser(apiKey: string, identity: Identity) {
	const user = (await callFirebase("lookup", apiKey, identity.token))?.users?.[0];
	if (user && (user.localId !== identity.uid || user.disabled || identity.authTime < Number(user.validSince ?? 0))) {
		throw new AccountError("invalid_session");
	}
	return user;
}

export function firebaseProfile(user: FirebaseUser): Omit<RoundXAccount, "id"> & { emailKey: string | null } {
	const email = user.email?.trim() || null;
	return {
		email,
		emailKey: user.emailVerified === true && email ? email.toLowerCase() : null,
		name: user.displayName?.trim() || null,
		photoUrl: user.photoUrl?.startsWith("https://") ? user.photoUrl : null,
	};
}

export async function deleteFirebaseUser(apiKey: string, identity: Identity) {
	await callFirebase("delete", apiKey, identity.token);
}
