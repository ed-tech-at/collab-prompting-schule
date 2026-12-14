import type OpenAI from 'openai';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';
import type { ResponseInputItem } from 'openai/resources/responses/responses';
import type { ApiType } from '$lib/api-type';

/** One stored message of the conversation, independent of the API flavour. */
export type ChatTurn = {
	role: 'user' | 'assistant';
	text: string;
	imageDataUrls: string[];
};

type StreamOptions = {
	client: OpenAI;
	model: string;
	apiType: ApiType;
	systemPrompt: string;
	/** Full conversation including the new user message as last turn. */
	turns: ChatTurn[];
};

const toChatCompletionMessage = (turn: ChatTurn): ChatCompletionMessageParam => {
	if (turn.role === 'assistant') return { role: 'assistant', content: turn.text };
	if (turn.imageDataUrls.length === 0) return { role: 'user', content: turn.text };
	return {
		role: 'user',
		content: [
			...(turn.text.length > 0 ? [{ type: 'text' as const, text: turn.text }] : []),
			...turn.imageDataUrls.map((url) => ({ type: 'image_url' as const, image_url: { url } }))
		]
	};
};

const toResponseInput = (turn: ChatTurn): ResponseInputItem => {
	if (turn.role === 'assistant') return { role: 'assistant', content: turn.text };
	if (turn.imageDataUrls.length === 0) return { role: 'user', content: turn.text };
	return {
		role: 'user',
		content: [
			...(turn.text.length > 0 ? [{ type: 'input_text' as const, text: turn.text }] : []),
			...turn.imageDataUrls.map((url) => ({
				type: 'input_image' as const,
				image_url: url,
				detail: 'auto' as const
			}))
		]
	};
};

const streamChatCompletions = async ({ client, model, systemPrompt, turns }: StreamOptions) => {
	const stream = await client.chat.completions.create({
		model,
		messages: [{ role: 'system', content: systemPrompt }, ...turns.map(toChatCompletionMessage)],
		stream: true
	});
	return (async function* () {
		for await (const chunk of stream) {
			const delta = chunk.choices?.[0]?.delta?.content;
			if (typeof delta === 'string' && delta.length > 0) yield delta;
		}
	})();
};

const streamResponses = async ({ client, model, systemPrompt, turns }: StreamOptions) => {
	const stream = await client.responses.create({
		model,
		instructions: systemPrompt,
		input: turns.map(toResponseInput),
		stream: true,
		// Conversations stay in our DB; the provider should not keep a copy.
		store: false
	});
	return (async function* () {
		for await (const event of stream) {
			if (event.type === 'response.output_text.delta') {
				if (event.delta.length > 0) yield event.delta;
			} else if (event.type === 'error') {
				throw new Error(`Responses API error: ${event.message}`);
			} else if (event.type === 'response.failed') {
				throw new Error(`Responses API failed: ${event.response.error?.message ?? 'unknown error'}`);
			}
		}
	})();
};

/**
 * Opens the request (errors here reject, so callers can still answer with a JSON error)
 * and resolves to the assistant's answer as text deltas.
 */
export const streamCompletion = (options: StreamOptions): Promise<AsyncIterable<string>> =>
	options.apiType === 'responses' ? streamResponses(options) : streamChatCompletions(options);
