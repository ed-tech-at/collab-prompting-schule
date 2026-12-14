/** Which OpenAI-compatible endpoint a CollabSpace talks to. */
export const API_TYPES = ['chat_completions', 'responses'] as const;

export type ApiType = (typeof API_TYPES)[number];

export const DEFAULT_API_TYPE: ApiType = 'chat_completions';

export const parseApiType = (value: unknown): ApiType =>
	typeof value === 'string' && (API_TYPES as readonly string[]).includes(value)
		? (value as ApiType)
		: DEFAULT_API_TYPE;

export const API_TYPE_DOCS: Record<ApiType, string> = {
	chat_completions: 'https://platform.openai.com/docs/api-reference/chat',
	responses: 'https://platform.openai.com/docs/api-reference/responses'
};
