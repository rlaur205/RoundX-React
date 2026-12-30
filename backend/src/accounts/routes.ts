import { AccountError, activeFirebaseUser, deleteFirebaseUser, firebaseProfile, verifyFirebaseSession, type AccountErrorCode } from "./firebase";
import { completeAccountDeletion, removeAccount, saveAccount } from "./store";

const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

const statuses = {
	invalid_session: 401,
	reauth_required: 403,
	email_conflict: 409,
	deletion_pending: 409,
	accounts_unavailable: 503,
} satisfies Record<AccountErrorCode, number>;

function failure(code: string, status: number, extra?: Record<string, string>) {
	return Response.json({ error: { code } }, { status, headers: { ...headers, ...extra } });
}

export async function accountRoute(request: Request, url: URL, env: Pick<Env, "ACCOUNTS_DB" | "FIREBASE_AUTH_API_KEY">): Promise<Response> {
	if (request.method !== "PUT" && request.method !== "DELETE") {
		return failure("method_not_allowed", 405, { Allow: "PUT, DELETE" });
	}
	if (url.search) return failure("invalid_request", 400);
	if (!env.ACCOUNTS_DB || !env.FIREBASE_AUTH_API_KEY) return failure("accounts_unavailable", 503);

	try {
		const identity = await verifyFirebaseSession(request.headers.get("Authorization"));
		if (request.method === "DELETE") {
			if (Date.now() / 1000 - identity.authTime > 5 * 60) throw new AccountError("reauth_required");
			const user = await activeFirebaseUser(env.FIREBASE_AUTH_API_KEY, identity);
			await removeAccount(env.ACCOUNTS_DB, identity.uid);
			if (user) await deleteFirebaseUser(env.FIREBASE_AUTH_API_KEY, identity);
			await completeAccountDeletion(env.ACCOUNTS_DB, identity.uid).catch(() => {
				console.error("RoundX could not set expiration on an account deletion record");
			});
			return new Response(null, { status: 204, headers });
		}

		const user = await activeFirebaseUser(env.FIREBASE_AUTH_API_KEY, identity);
		if (!user) throw new AccountError("invalid_session");
		const account = await saveAccount(env.ACCOUNTS_DB, identity.uid, firebaseProfile(user));
		return Response.json({ data: account }, { headers });
	} catch (error) {
		if (error instanceof AccountError) return failure(error.code, statuses[error.code]);
		console.error("RoundX account request failed");
		return failure("accounts_unavailable", 503);
	}
}
