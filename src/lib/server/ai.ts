import type { Cookies, RequestEvent } from '@sveltejs/kit';
import { freshRecommendations } from '#lib/condition.ts';
import type { AiStatus, Condition, ConditionWithAi } from '#lib/types.ts';
import { ApiError } from './api.ts';
import { conditionPath } from './farm.ts';
import { userApi } from './session.ts';

/**
 * Backend hanya menjawab "diterima" dan tidak menyimpan status AI, jadi waktu permintaan
 * diingat di cookie. Lewat dari batas ini tanpa hasil, permintaan dianggap gagal.
 */
const WAIT_MS = 3 * 60_000;
/** AI menyimpan rekomendasi satu per satu; setelah yang pertama, tunggu sisanya sebentar. */
const SETTLE_MS = 10_000;
const FAILED = 'gagal';

const cookieName = (conditionId: string) => `lt_ai_${conditionId}`;

export async function requestAdvice(
	event: Pick<RequestEvent, 'locals' | 'cookies'>,
	conditionId: string
): Promise<void> {
	let result = String(Date.now());
	try {
		await userApi(event, `${conditionPath(conditionId)}/recommendations/generate`, {
			method: 'POST'
		});
	} catch (err) {
		if (!(err instanceof ApiError)) throw err;
		console.error(`Permintaan AI gagal (${err.status}): ${err.message}`);
		result = FAILED;
	}
	event.cookies.set(cookieName(conditionId), result, { path: '/', sameSite: 'lax', maxAge: 3600 });
}

function status(cookies: Cookies, condition: Condition): AiStatus {
	const requested = cookies.get(cookieName(condition.id));
	const newest = freshRecommendations(condition).at(-1);
	// Pada catatan dari alat, jawaban lama masih ada saat jawaban baru ditunggu.
	const outdated =
		condition.device_node_id && newest && Date.parse(newest.created_at) < Number(requested);
	if (newest && !outdated) return 'ada';
	if (!requested) return 'belum';
	return Date.now() - Number(requested) < WAIT_MS ? 'menunggu' : 'gagal';
}

export function withAiStatus(cookies: Cookies, conditions: Condition[]): ConditionWithAi[] {
	return conditions.map((condition) => ({ ...condition, ai: status(cookies, condition) }));
}

/** Apakah hasil AI masih mungkin bertambah dalam waktu dekat. */
export function expectsMore(conditions: ConditionWithAi[]): boolean {
	return conditions.some(
		({ ai, recommendations }) =>
			ai === 'menunggu' ||
			recommendations.some(({ created_at }) => Date.now() - Date.parse(created_at) < SETTLE_MS)
	);
}
