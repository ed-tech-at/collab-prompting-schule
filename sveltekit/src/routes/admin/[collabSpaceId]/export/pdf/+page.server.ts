import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import prisma from '$lib/server/db';
import { requireAdminExportSession } from '$lib/server/admin-export';
import { renderMarkdown } from '$lib/markdown';
import { msg } from '$lib/i18n';
import { parseApiType } from '$lib/api-type';

const RATING_VALUES = ['1', '2', '3', '4', '5'];

const toRating = (value: string | null) => {
	const rating = Number(value);
	return Number.isInteger(rating) && rating >= 1 && rating <= 5 ? rating : null;
};

const isOn = (value: string | null) => value === '1' || value === 'on' || value === 'true';

export const load: PageServerLoad = async ({ locals, params, cookies, url }) => {
	const { collabSpaceId, password } = await requireAdminExportSession(
		locals.lang,
		params.collabSpaceId,
		cookies
	);

	const options = {
		onlyTeacherRated: isOn(url.searchParams.get('rated')),
		onlyStudentRated: isOn(url.searchParams.get('student_rated')),
		task: isOn(url.searchParams.get('task')),
		systemPrompt: isOn(url.searchParams.get('system')),
		ratings: isOn(url.searchParams.get('ratings')),
		// Off by default: display names are only exported when explicitly asked for.
		names: isOn(url.searchParams.get('names'))
	};

	const collabSpace = await prisma.collabSpace.findFirst({
		where: { id: collabSpaceId, password, toDelete: null },
		select: {
			id: true,
			title: true,
			model: true,
			api_type: true,
			mathRender: true,
			question: true,
			system_prompt: true,
			createdAt: true,
			collabChats: {
				// Hidden chats and chats marked for deletion never go into the PDF.
				where: {
					hidden: false,
					toDelete: null,
					...(options.onlyTeacherRated ? { teacher_rating: { in: RATING_VALUES } } : {}),
					...(options.onlyStudentRated ? { student_rating: { in: RATING_VALUES } } : {})
				},
				orderBy: { createdAt: 'asc' },
				select: {
					id: true,
					username: true,
					teacher_rating: true,
					student_rating: true,
					teacher_comment: true,
					student_comment: true,
					createdAt: true,
					ChatEntries: {
						where: { role: { in: ['user', 'assistant'] } },
						orderBy: { createdAt: 'asc' },
						select: {
							id: true,
							role: true,
							message: true,
							createdAt: true,
							images: { orderBy: { id: 'asc' }, select: { id: true, dataUrl: true } }
						}
					}
				}
			}
		}
	});
	if (!collabSpace) {
		throw error(403, msg(locals.lang).invalidAdminSession);
	}

	const mathRender = collabSpace.mathRender;
	const chats = collabSpace.collabChats.map((chat) => ({
		id: chat.id,
		username: options.names ? chat.username : null,
		createdAt: chat.createdAt,
		teacherRating: toRating(chat.teacher_rating),
		studentRating: toRating(chat.student_rating),
		teacherComment: options.ratings ? chat.teacher_comment : null,
		studentComment: options.ratings ? chat.student_comment : null,
		entries: chat.ChatEntries.map((entry) => ({
			id: entry.id,
			role: entry.role as 'user' | 'assistant',
			createdAt: entry.createdAt,
			// Participants' text is shown as plain text, the AI's answer as rendered (sanitized) markdown.
			text: entry.role === 'user' ? (entry.message ?? '') : '',
			html: entry.role === 'assistant' ? renderMarkdown(entry.message ?? '', { mathRender }) : '',
			images: entry.images
		}))
	}));

	const average = (ratings: (number | null)[]) => {
		const given = ratings.filter((rating): rating is number => rating !== null);
		return given.length > 0 ? given.reduce((sum, rating) => sum + rating, 0) / given.length : null;
	};

	return {
		bare: true,
		options,
		space: {
			id: collabSpace.id,
			title: collabSpace.title?.trim() || null,
			createdAt: collabSpace.createdAt,
			model: options.systemPrompt ? collabSpace.model : null,
			apiType: options.systemPrompt ? parseApiType(collabSpace.api_type) : null,
			systemPrompt: options.systemPrompt ? collabSpace.system_prompt : null,
			taskHtml:
				options.task && collabSpace.question
					? renderMarkdown(collabSpace.question, { mathRender })
					: null
		},
		stats: {
			chats: chats.length,
			messages: chats.reduce((sum, chat) => sum + chat.entries.length, 0),
			images: chats.reduce(
				(sum, chat) => sum + chat.entries.reduce((n, entry) => n + entry.images.length, 0),
				0
			),
			averageTeacherRating: average(chats.map((chat) => chat.teacherRating)),
			averageStudentRating: average(chats.map((chat) => chat.studentRating))
		},
		chats,
		exportedAt: new Date()
	};
};
