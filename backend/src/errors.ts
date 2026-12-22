export const failures = {
	not_found: [404, "Recurso no encontrado."],
	invalid_request: [400, "Parámetros inválidos."],
	method_not_allowed: [405, "Método no permitido."],
	rate_limited: [429, "Demasiadas solicitudes."],
	quota_limited: [503, "Actualización temporalmente limitada."],
	upstream_unavailable: [503, "Fuente de datos temporalmente no disponible."],
	coverage_unavailable: [503, "Datos fuera de la cobertura disponible."],
	invalid_upstream_data: [502, "Respuesta inválida de la fuente de datos."],
	internal_error: [500, "Error interno."],
} as const;

export interface Failure {
	code: keyof typeof failures;
	retryAt?: number;
}

export class ApiError extends Error {
	constructor(readonly failure: Failure) {
		super(failure.code);
	}
}
