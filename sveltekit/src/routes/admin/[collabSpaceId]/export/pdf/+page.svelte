<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { asset } from '$app/paths';
	import { tr } from '$lib/i18n';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const t = $derived(tr(data.lang));
	const locale = $derived(data.lang === 'en' ? 'en-GB' : 'de-AT');
	const spaceName = $derived(
		data.space.title ?? `${t('CollabSpace', 'CollabSpace')} ${data.space.id}`
	);
	const showRatings = $derived(data.options.ratings);
	const brandName = $derived(`collab.prompting.${data.lang === 'en' ? 'school' : 'schule'}`);
	const filterNote = $derived(
		data.options.onlyStudentRated && data.options.onlyTeacherRated
			? t('Enthält nur Chats, die von Lernenden und Lehrenden bewertet wurden.', 'Contains only chats rated by both learners and teachers.')
			: data.options.onlyStudentRated
				? t('Enthält nur von Lernenden bewertete Chats.', 'Contains only chats rated by learners.')
				: data.options.onlyTeacherRated
					? t('Enthält nur von Lehrenden bewertete Chats.', 'Contains only chats rated by teachers.')
					: null
	);

	const formatDate = (value: Date | string) =>
		new Date(value).toLocaleDateString(locale, { day: '2-digit', month: 'long', year: 'numeric' });
	const formatDateTime = (value: Date | string) =>
		new Date(value).toLocaleString(locale, {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	const formatTime = (value: Date | string) =>
		new Date(value).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
	const showNames = $derived(data.options.names);
	const ownerLabel = (username: string | null) =>
		username?.trim() || t('ohne Anzeigename', 'no display name');
	// Without names, participants appear only by role.
	const learnerLabel = (username: string | null) =>
		showNames ? ownerLabel(username) : t('Lernende:r', 'Learner');
	const apiTypeLabel = (apiType: string | null) =>
		apiType === 'responses' ? 'Responses API' : 'Chat Completions API';

	const isoDate = $derived(new Date(data.exportedAt).toISOString().slice(0, 10));
	// Browsers use the document title as the default PDF file name.
	const documentTitle = $derived(
		`${spaceName} – ${t('Dokumentation', 'Documentation')} ${isoDate}`
	);

	const formatRating = (rating: number) =>
		rating.toLocaleString(locale, { maximumFractionDigits: 1 });

	const printNow = () => window.print();

	onMount(async () => {
		if (page.url.searchParams.get('print') !== '1') return;
		// Wait for webfonts and images, otherwise the first print preview can miss them.
		await document.fonts?.ready;
		await Promise.all(
			Array.from(document.images)
				.filter((img) => !img.complete)
				.map((img) => new Promise((done) => img.addEventListener('load', done, { once: true })))
		);
		printNow();
	});
</script>

<svelte:head>
	<title>{documentTitle}</title>
</svelte:head>

{#snippet stars(rating: number)}
	<span class="stars" aria-label={`${rating} / 5`}>
		{#each [1, 2, 3, 4, 5] as star}
			<i class={`fa-star ${star <= Math.round(rating) ? 'fas on' : 'far'}`}></i>
		{/each}
	</span>
{/snippet}

<header class="toolbar">
	<div class="toolbar-inner">
		<span class="toolbar-brand">
			<img src={asset('/favicon/favicon.svg')} alt="Logo" />
			<span>{brandName}</span>
		</span>
		<span class="toolbar-crumb"><span aria-hidden="true">/</span> {t('PDF-Dokumentation', 'PDF documentation')}</span>
		<span class="toolbar-actions">
			<button type="button" class="btn btn-ghost" onclick={() => window.close()}>{t('Schließen', 'Close')}</button>
			<button type="button" class="btn btn-primary" onclick={printNow}>{t('Als PDF speichern', 'Save as PDF')}</button>
		</span>
	</div>
	<p class="toolbar-hint">
		{t('Im Druckdialog „Als PDF speichern“ wählen und „Hintergrundgrafiken“ aktivieren.', 'Choose “Save as PDF” in the print dialog and enable “Background graphics”.')}
	</p>
</header>

<article class="doc">
	<section class="sheet cover">
		<div class="cover-header">
			<span class="cover-brand">
				<img src={asset('/favicon/favicon.svg')} alt="Logo" />
				<span>{brandName}</span>
			</span>
			<img class="cover-tu" src={asset('/powered-by-tu.svg')} alt="TU Graz" />
		</div>

		<div class="cover-body">
			<p class="cover-kind">{t('Dokumentation', 'Documentation')} · {t('CollabSpace-ID', 'CollabSpace ID')} {data.space.id}</p>
			<h1>{spaceName}</h1>

			<table class="facts">
				<tbody>
					<tr><th>{t('Erstellt am', 'Created on')}</th><td>{formatDate(data.space.createdAt)}</td></tr>
					<tr><th>{t('Exportiert am', 'Exported on')}</th><td>{formatDate(data.exportedAt)}</td></tr>
					<tr>
						<th>{t('Umfang', 'Scope')}</th>
						<td>
							{data.stats.chats} {data.stats.chats === 1 ? 'Chat' : 'Chats'},
							{data.stats.messages} {t('Nachrichten', 'messages')}{#if data.stats.images > 0}, {data.stats.images} {data.stats.images === 1 ? t('Bild', 'image') : t('Bilder', 'images')}{/if}
						</td>
					</tr>
					{#if filterNote}
						<tr><th>{t('Auswahl', 'Selection')}</th><td>{filterNote}</td></tr>
					{/if}
					{#if showRatings && data.stats.averageStudentRating !== null}
						<tr>
							<th>{t('Ø Bewertung Lernende', 'Avg. learner rating')}</th>
							<td>{@render stars(data.stats.averageStudentRating)} {formatRating(data.stats.averageStudentRating)} / 5</td>
						</tr>
					{/if}
					{#if showRatings && data.stats.averageTeacherRating !== null}
						<tr>
							<th>{t('Ø Bewertung Lehrende', 'Avg. teacher rating')}</th>
							<td>{@render stars(data.stats.averageTeacherRating)} {formatRating(data.stats.averageTeacherRating)} / 5</td>
						</tr>
					{/if}
					{#if data.options.systemPrompt}
						{#if data.space.model}
							<tr><th>{t('Modell', 'Model')}</th><td>{data.space.model}</td></tr>
						{/if}
						<tr><th>{t('Schnittstelle', 'Interface')}</th><td>{apiTypeLabel(data.space.apiType)}</td></tr>
					{/if}
				</tbody>
			</table>

			{#if data.space.taskHtml}
				<div class="block">
					<h2>{t('Aufgabe', 'Task')}</h2>
					<div class="rich">{@html data.space.taskHtml}</div>
				</div>
			{/if}

			{#if data.options.systemPrompt && data.space.systemPrompt}
				<div class="block">
					<h2>{t('Systemprompt', 'System prompt')}</h2>
					<pre class="system-prompt">{data.space.systemPrompt}</pre>
				</div>
			{/if}
		</div>
	</section>

	{#if data.chats.length === 0}
		<section class="sheet">
			<p>{t('Keine passenden Chats gefunden.', 'No matching chats found.')}</p>
			{#if filterNote}
				<p class="muted">{filterNote} {t('Versteckte Chats sind nie enthalten.', 'Hidden chats are never included.')}</p>
			{/if}
		</section>
	{:else}
		<section class="sheet toc">
			<h2>{t('Inhalt', 'Contents')}</h2>
			<ol>
				{#each data.chats as chat, index}
					<li>
						<a href={`#chat-${chat.id}`}>
							<span class="toc-label">{index + 1}. Chat #{chat.id}{#if showNames} – {ownerLabel(chat.username)}{/if}</span>
							<span class="toc-leader"></span>
							<span class="toc-count">{chat.entries.length} {t('Nachrichten', 'messages')}</span>
						</a>
					</li>
				{/each}
			</ol>
		</section>

		{#each data.chats as chat, index}
			<section class="sheet chat-section" id={`chat-${chat.id}`}>
				<h2 class="chat-title">{index + 1}. Chat #{chat.id}</h2>
				<p class="chat-meta">
					{#if showNames}{ownerLabel(chat.username)} · {/if}{formatDateTime(chat.createdAt)} · {chat.entries.length} {t('Nachrichten', 'messages')}
				</p>

				{#if showRatings && (chat.studentRating || chat.teacherRating || chat.studentComment || chat.teacherComment)}
					<table class="ratings">
						<tbody>
							{#if chat.studentRating || chat.studentComment}
								<tr>
									<th>{t('Lernende:r', 'Learner')}</th>
									<td class="ratings-stars">{#if chat.studentRating}{@render stars(chat.studentRating)}{/if}</td>
									<td>{#if chat.studentComment}„{chat.studentComment}“{/if}</td>
								</tr>
							{/if}
							{#if chat.teacherRating || chat.teacherComment}
								<tr>
									<th>{t('Lehrende:r', 'Teacher')}</th>
									<td class="ratings-stars">{#if chat.teacherRating}{@render stars(chat.teacherRating)}{/if}</td>
									<td>{#if chat.teacherComment}„{chat.teacherComment}“{/if}</td>
								</tr>
							{/if}
						</tbody>
					</table>
				{/if}

				<div class="transcript">
					{#each chat.entries as entry (entry.id)}
						<div class={`turn ${entry.role}`}>
							<div class="turn-who">
								<span class="turn-name">{entry.role === 'user' ? learnerLabel(chat.username) : t('KI', 'AI')}</span>
								<span class="turn-time">{formatTime(entry.createdAt)}</span>
							</div>
							<div class="turn-text">
								{#if entry.images.length > 0}
									<div class="turn-images">
										{#each entry.images as image (image.id)}
											<img src={image.dataUrl} alt={t('Hochgeladenes Bild', 'Uploaded image')} />
										{/each}
									</div>
								{/if}
								{#if entry.role === 'user'}
									{#if entry.text}<p class="plain">{entry.text}</p>{/if}
								{:else}
									<div class="rich">{@html entry.html}</div>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</section>
		{/each}
	{/if}
</article>

<style>
	@page {
		size: A4;
		margin: 18mm 18mm 20mm;

		@bottom-left {
			content: 'collab.prompting.schule';
			font-family: 'Jost', sans-serif;
			font-size: 8pt;
			color: #7a8a90;
		}

		@bottom-right {
			content: counter(page) ' / ' counter(pages);
			font-family: 'Jost', sans-serif;
			font-size: 8pt;
			color: #7a8a90;
		}
	}

	@page :first {
		margin: 0;

		@bottom-left {
			content: none;
		}

		@bottom-right {
			content: none;
		}
	}

	:global(html),
	:global(body) {
		background: #e8eff0;
		print-color-adjust: exact;
		-webkit-print-color-adjust: exact;
	}

	/* ---------- screen toolbar (like the platform header) ---------- */
	.toolbar {
		position: sticky;
		top: 0;
		z-index: 10;
		background: rgba(255, 255, 255, 0.9);
		backdrop-filter: blur(10px);
		border-bottom: 2px solid rgb(138, 172, 176);
	}

	.toolbar-inner {
		max-width: 1100px;
		margin: 0 auto;
		padding: 0.75rem 1rem;
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem 1rem;
		align-items: center;
	}

	.toolbar-brand {
		display: flex;
		align-items: center;
		gap: 0.6em;
		font-weight: 700;
		color: var(--primary);
	}

	.toolbar-brand img {
		height: 2em;
	}

	.toolbar-crumb {
		flex: 1;
		font-size: 0.9em;
		color: var(--muted);
	}

	.toolbar-crumb span {
		margin-right: 0.3em;
		color: rgb(138, 172, 176);
	}

	.toolbar-actions {
		display: flex;
		gap: 8px;
	}

	.toolbar-hint {
		max-width: 1100px;
		margin: 0 auto;
		padding: 0 1rem 0.6rem;
		font-size: 13px;
		color: var(--muted);
	}

	/* ---------- document ---------- */
	.doc {
		max-width: 210mm;
		margin: 24px auto 64px;
		color: #222;
		font-size: 10.5pt;
		line-height: 1.55;
	}

	.sheet {
		background: #fff;
		padding: 18mm;
		margin: 0 0 18px;
		border: none;
		border-radius: 0;
		box-shadow: 0 2px 10px rgba(18, 38, 48, 0.08);
	}

	.muted {
		color: #666;
	}

	h1,
	h2 {
		font-weight: 600;
		color: #1b2b31;
	}

	h2 {
		font-size: 13pt;
		margin: 0 0 3mm;
	}

	/* ---------- cover ---------- */
	.sheet.cover {
		padding: 0;
		min-height: 270mm;
	}

	.cover-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 7mm 18mm 6mm;
		border-bottom: 2px solid rgb(138, 172, 176);
	}

	.cover-brand {
		display: flex;
		align-items: center;
		gap: 3mm;
		font-weight: 700;
		font-size: 12pt;
		color: var(--primary);
	}

	.cover-brand img,
	.cover-tu {
		height: 9mm;
	}

	.cover-body {
		padding: 30mm 18mm 16mm;
	}

	.cover-kind {
		margin: 0 0 2mm;
		color: #666;
	}

	.cover h1 {
		margin: 0 0 12mm;
		font-size: 26pt;
		line-height: 1.15;
	}

	.facts {
		width: 100%;
		border-collapse: collapse;
		margin-bottom: 12mm;
		border-top: 1px solid #d5dfe1;
	}

	.facts th,
	.facts td {
		text-align: left;
		vertical-align: top;
		padding: 2mm 0;
		border-bottom: 1px solid #d5dfe1;
		background: none;
		font-weight: 400;
	}

	.facts th {
		width: 52mm;
		color: #666;
	}

	.block {
		margin-bottom: 9mm;
		break-inside: avoid;
	}

	.system-prompt {
		margin: 0;
		padding: 3mm 4mm;
		background: #f5f7f7;
		white-space: pre-wrap;
		word-break: break-word;
		font-family: 'JetBrains Mono', ui-monospace, monospace;
		font-size: 8.5pt;
		line-height: 1.5;
	}

	/* ---------- contents ---------- */
	.toc ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.toc a {
		display: flex;
		align-items: baseline;
		gap: 2mm;
		padding: 1.2mm 0;
		color: inherit;
		text-decoration: none;
	}

	.toc-leader {
		flex: 1;
		border-bottom: 1px dotted #b5c2c5;
	}

	.toc-count {
		color: #666;
		font-size: 9.5pt;
	}

	/* ---------- chats ---------- */
	.chat-title {
		font-size: 15pt;
		margin: 0;
	}

	.chat-meta {
		margin: 1mm 0 5mm;
		padding-bottom: 3mm;
		color: #666;
		border-bottom: 1px solid #d5dfe1;
	}

	.ratings {
		width: 100%;
		border-collapse: collapse;
		margin-bottom: 6mm;
		font-size: 9.5pt;
		break-inside: avoid;
	}

	.ratings th,
	.ratings td {
		text-align: left;
		vertical-align: top;
		padding: 1.2mm 3mm 1.2mm 0;
		border-bottom: 1px solid #edf1f2;
		background: none;
		font-weight: 400;
	}

	.ratings th {
		width: 28mm;
		color: #666;
	}

	.ratings-stars {
		width: 24mm;
		white-space: nowrap;
	}

	.stars {
		display: inline-flex;
		gap: 1px;
		font-size: 8.5pt;
		color: #cfd8da;
		vertical-align: baseline;
		margin-right: 0.3em;
	}

	.stars .on {
		color: var(--accent);
	}

	.transcript {
		display: grid;
	}

	.turn {
		display: grid;
		grid-template-columns: 30mm 1fr;
		gap: 4mm;
		padding: 3mm 0;
		border-bottom: 1px solid #edf1f2;
		break-inside: avoid-page;
	}

	.turn:last-child {
		border-bottom: none;
	}

	.turn-who {
		display: grid;
		align-content: start;
		font-size: 9pt;
		line-height: 1.35;
	}

	.turn-name {
		font-weight: 600;
		word-break: break-word;
	}

	.turn.assistant .turn-name {
		color: var(--primary);
	}

	.turn-time {
		color: #888;
	}

	.turn-text {
		min-width: 0;
		word-break: break-word;
	}

	.plain {
		margin: 0;
		white-space: pre-wrap;
	}

	.turn-images {
		display: flex;
		flex-wrap: wrap;
		gap: 2mm;
		margin-bottom: 2mm;
	}

	.turn-images img {
		max-width: 60%;
		max-height: 70mm;
		border: 1px solid #dde4e6;
		break-inside: avoid;
	}

	.rich :global(> :first-child) {
		margin-top: 0;
	}

	.rich :global(> :last-child) {
		margin-bottom: 0;
	}

	.rich :global(p) {
		margin: 0 0 2mm;
	}

	.rich :global(h1),
	.rich :global(h2),
	.rich :global(h3),
	.rich :global(h4) {
		margin: 3mm 0 1.5mm;
		font-size: 10.5pt;
		color: #1b2b31;
		break-after: avoid;
	}

	.rich :global(ul),
	.rich :global(ol) {
		margin: 0 0 2mm;
		padding-left: 5mm;
	}

	.rich :global(pre) {
		background: #f5f7f7;
		padding: 2.5mm 3mm;
		white-space: pre-wrap;
		word-break: break-word;
		font-size: 8.5pt;
	}

	.rich :global(code) {
		font-family: 'JetBrains Mono', ui-monospace, monospace;
		font-size: 0.88em;
	}

	.rich :global(table) {
		border-collapse: collapse;
		margin: 0 0 2mm;
		font-size: 9pt;
	}

	.rich :global(th),
	.rich :global(td) {
		border: 1px solid #dde4e6;
		padding: 1mm 2mm;
	}

	.rich :global(blockquote) {
		margin: 0 0 2mm;
		padding-left: 3mm;
		border-left: 2px solid #cfd8da;
		color: #555;
	}

	.rich :global(.katex-display) {
		overflow: visible;
		margin: 2mm 0;
	}

	.rich :global(img) {
		max-width: 100%;
	}

	/* ---------- print ---------- */
	@media print {
		:global(html),
		:global(body) {
			background: #fff !important;
		}

		.toolbar {
			display: none;
		}

		.doc {
			max-width: none;
			margin: 0;
			font-size: 10pt;
		}

		.sheet {
			box-shadow: none;
			padding: 0;
			margin: 0;
			break-before: page;
		}

		/* The first page has no page margin, so the header line runs edge to edge. */
		.sheet.cover {
			break-before: auto;
			min-height: 290mm;
		}
	}
</style>
