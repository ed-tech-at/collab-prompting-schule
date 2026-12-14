import { error, type Cookies } from '@sveltejs/kit';
import { getJwtCookie } from '$lib/server/jwt';
import { msg, type Lang } from '$lib/i18n';

/**
 * Checks the admin session for an export route and returns the space ID and the
 * admin password from the cookie. The caller must still match that password
 * against the CollabSpace in its own query.
 */
export const requireAdminExportSession = async (
	lang: Lang,
	rawCollabSpaceId: string | undefined,
	cookies: Cookies
) => {
	const collabSpaceId = Number(rawCollabSpaceId);
	if (!Number.isInteger(collabSpaceId) || collabSpaceId <= 0) {
		throw error(400, msg(lang).invalidSpaceId);
	}

	const cookiePayload = await getJwtCookie<{ password?: string }>(
		cookies,
		`collabSpacePw${collabSpaceId}`
	);
	if (!cookiePayload?.password) {
		throw error(403, msg(lang).invalidAdminSession);
	}

	return { collabSpaceId, password: cookiePayload.password };
};

export const exportDate = (date: Date) => date.toISOString().slice(0, 10);
