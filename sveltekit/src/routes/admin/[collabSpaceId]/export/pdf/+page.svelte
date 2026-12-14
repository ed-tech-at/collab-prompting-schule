<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { tr } from '$lib/i18n';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const t = $derived(tr(data.lang));
	const locale = $derived(data.lang === 'en' ? 'en-GB' : 'de-AT');
	const spaceName = $derived(
		data.space.title ?? `${t('CollabSpace', 'CollabSpace')} ${data.space.id}`
	);
	const showRatings = $derived(data.options.ratings);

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
	const ownerLabel = (username: string | null) =>
		username?.trim() || t('ohne Anzeigename', 'no display name');
	const apiTypeLabel = (apiType: string | null) =>
		apiType === 'responses' ? 'Responses API' : 'Chat Completions API';

	const isoDate = $derived(new Date(data.exportedAt).toISOString().slice(0, 10));
	// Browsers use the document title as the default PDF file name.
	const documentTitle = $derived(
		`${spaceName} – ${t('Dokumentation', 'Documentation')} ${isoDate}`
	);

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

{#snippet stars(rating: number | null)}
	<span class="stars" aria-label={rating ? `${rating} / 5` : t('nicht bewertet', 'not rated')}>
		{#each [1, 2, 3, 4, 5] as star}
			<i class={`fa-star ${rating && star <= Math.round(rating) ? 'fas on' : 'far'}`}></i>
		{/each}
	</span>
{/snippet}

<div class="toolbar">
	<div class="toolbar-inner">
		<span class="toolbar-title"><i class="fas fa-file-pdf"></i> {t('PDF-Dokumentation', 'PDF documentation')}</span>
		<span class="toolbar-hint">{t('Im Druckdialog „Als PDF speichern“ wählen. Tipp: Hintergrundgrafiken aktivieren.', 'Choose “Save as PDF” in the print dialog. Tip: enable background graphics.')}</span>
		<button type="button" class="toolbar-btn primary" onclick={printNow}>
			<i class="fas fa-print"></i> {t('Drucken / Als PDF speichern', 'Print / save as PDF')}
		</button>
		<button type="button" class="toolbar-btn" onclick={() => window.close()}>
			{t('Schließen', 'Close')}
		</button>
	</div>
</div>

<article class="doc">
	<!-- Deckblatt -->
	<section class="cover">
		<div class="cover-band">
			<span class="cover-brand">collab.prompting.schule</span>
			<span class="cover-kicker">{t('Dokumentation', 'Documentation')}</span>
		</div>

		<div class="cover-body">
			<p class="cover-id">{t('CollabSpace-ID', 'CollabSpace ID')} {data.space.id}</p>
			<h1>{spaceName}</h1>
			<p class="cover-dates">
				{t('Erstellt am', 'Created on')} {formatDate(data.space.createdAt)}
				<span class="dot">·</span>
				{t('Exportiert am', 'Exported on')} {formatDate(data.exportedAt)}
			</p>

			<div class="stat-row">
				<div class="stat">
					<span class="stat-value">{data.stats.chats}</span>
					<span class="stat-label">{data.stats.chats === 1 ? 'Chat' : 'Chats'}</span>
				</div>
				<div class="stat">
					<span class="stat-value">{data.stats.messages}</span>
					<span class="stat-label">{t('Nachrichten', 'Messages')}</span>
				</div>
				{#if data.stats.images > 0}
					<div class="stat">
						<span class="stat-value">{data.stats.images}</span>
						<span class="stat-label">{t('Bilder', 'Images')}</span>
					</div>
				{/if}
				{#if showRatings && data.stats.averageTeacherRating !== null}
					<div class="stat">
						<span class="stat-value">
							{data.stats.averageTeacherRating.toLocaleString(locale, { maximumFractionDigits: 1 })}
							<span class="stat-stars">{@render stars(data.stats.averageTeacherRating)}</span>
						</span>
						<span class="stat-label">{t('Ø Bewertung Lehrende', 'Avg. teacher rating')}</span>
					</div>
				{/if}
			</div>

			{#if data.options.onlyRated}
				<p class="filter-note"><i class="fas fa-filter"></i> {t('Enthält nur von Lehrenden bewertete Chats.', 'Contains only chats rated by teachers.')}</p>
			{/if}

			{#if data.space.taskHtml}
				<div class="panel task">
					<h2 class="panel-title"><i class="fas fa-clipboard-list"></i> {t('Aufgabe', 'Task')}</h2>
					<div class="rich">{@html data.space.taskHtml}</div>
				</div>
			{/if}

			{#if data.options.systemPrompt}
				<div class="panel system">
					<h2 class="panel-title"><i class="fas fa-robot"></i> {t('KI-Konfiguration', 'AI configuration')}</h2>
					<dl class="meta-list">
						{#if data.space.model}
							<dt>{t('Modell', 'Model')}</dt>
							<dd><code>{data.space.model}</code></dd>
						{/if}
						<dt>{t('Schnittstelle', 'Interface')}</dt>
						<dd>{apiTypeLabel(data.space.apiType)}</dd>
					</dl>
					{#if data.space.systemPrompt}
						<p class="sub-label">{t('Systemprompt', 'System prompt')}</p>
						<pre class="system-prompt">{data.space.systemPrompt}</pre>
					{/if}
				</div>
			{/if}
		</div>
	</section>

	{#if data.chats.length === 0}
		<section class="empty">
			<i class="far fa-comments"></i>
			<p>{t('Keine passenden Chats gefunden.', 'No matching chats found.')}</p>
			{#if data.options.onlyRated}
				<p class="muted">{t('Es werden nur Chats mit Bewertung durch Lehrende exportiert. Versteckte Chats sind nie enthalten.', 'Only chats rated by teachers are exported. Hidden chats are never included.')}</p>
			{/if}
		</section>
	{:else}
		<!-- Inhaltsverzeichnis -->
		<section class="toc">
			<h2 class="section-title">{t('Inhalt', 'Contents')}</h2>
			<ol>
				{#each data.chats as chat, index}
					<li>
						<a href={`#chat-${chat.id}`}>
							<span class="toc-num">{index + 1}</span>
							<span class="toc-name">
								Chat #{chat.id}
								<span class="toc-owner">{t('von', 'by')} {ownerLabel(chat.username)}</span>
							</span>
							<span class="toc-fill"></span>
							{#if showRatings && chat.teacherRating}
								{@render stars(chat.teacherRating)}
							{/if}
							<span class="toc-count">{chat.entries.length} {t('Nachr.', 'msgs')}</span>
						</a>
					</li>
				{/each}
			</ol>
		</section>

		<!-- Chats -->
		{#each data.chats as chat, index}
			<section class="chat-section" id={`chat-${chat.id}`}>
				<header class="chat-head">
					<span class="chat-index">{index + 1}</span>
					<div>
						<h2>Chat #{chat.id}</h2>
						<p class="chat-meta">
							<i class="fas fa-user"></i> {ownerLabel(chat.username)}
							<span class="dot">·</span>
							{formatDateTime(chat.createdAt)}
							<span class="dot">·</span>
							{chat.entries.length} {t('Nachrichten', 'messages')}
						</p>
					</div>
				</header>

				{#if showRatings && (chat.teacherRating || chat.studentRating || chat.teacherComment || chat.studentComment)}
					<div class="rating-cards">
						{#if chat.teacherRating || chat.teacherComment}
							<div class="rating-card teacher">
								<p class="rating-who">{t('Lehrende:r', 'Teacher')}</p>
								{#if chat.teacherRating}{@render stars(chat.teacherRating)}{/if}
								{#if chat.teacherComment}<p class="rating-comment">„{chat.teacherComment}“</p>{/if}
							</div>
						{/if}
						{#if chat.studentRating || chat.studentComment}
							<div class="rating-card student">
								<p class="rating-who">{t('Ersteller:in', 'Creator')}</p>
								{#if chat.studentRating}{@render stars(chat.studentRating)}{/if}
								{#if chat.studentComment}<p class="rating-comment">„{chat.studentComment}“</p>{/if}
							</div>
						{/if}
					</div>
				{/if}

				<div class="thread">
					{#each chat.entries as entry (entry.id)}
						<div class={`msg ${entry.role}`}>
							<p class="msg-label">
								{#if entry.role === 'user'}
									<i class="fas fa-user-graduate"></i> {ownerLabel(chat.username)}
								{:else}
									<i class="fas fa-robot"></i> {t('KI', 'AI')}
								{/if}
								<span class="msg-time">{formatTime(entry.createdAt)}</span>
							</p>
							<div class="msg-bubble">
								{#if entry.images.length > 0}
									<div class="msg-images">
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
		margin: 16mm 15mm 18mm;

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

	/* The cover page carries no footer. */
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

	:global(body) {
		font-family: 'Jost', sans-serif;
	}

	/* ---------- screen toolbar ---------- */
	.toolbar {
		position: sticky;
		top: 0;
		z-index: 10;
		background: #263b48;
		color: #fff;
		box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);
	}

	.toolbar-inner {
		max-width: 210mm;
		margin: 0 auto;
		padding: 10px 16px;
		display: flex;
		flex-wrap: wrap;
		gap: 10px 14px;
		align-items: center;
	}

	.toolbar-title {
		font-weight: 600;
	}

	.toolbar-hint {
		flex: 1;
		font-size: 13px;
		opacity: 0.75;
	}

	.toolbar-btn {
		border: 1px solid rgba(255, 255, 255, 0.35);
		background: transparent;
		color: #fff;
		border-radius: 999px;
		padding: 6px 14px;
		font: inherit;
		font-size: 14px;
		cursor: pointer;
	}

	.toolbar-btn.primary {
		background: var(--accent);
		border-color: var(--accent);
		color: #24343a;
		font-weight: 600;
	}

	.toolbar-btn:hover {
		filter: brightness(1.08);
	}

	/* ---------- document ---------- */
	.doc {
		max-width: 210mm;
		margin: 24px auto 64px;
		color: var(--text);
		font-size: 10.5pt;
		line-height: 1.5;
	}

	.doc > section {
		background: #fff;
		padding: 14mm 15mm;
		margin: 0 0 18px;
		border: none;
		border-radius: 4px;
		overflow: hidden;
		box-shadow: 0 4px 24px rgba(18, 38, 48, 0.1);
	}

	.dot {
		margin: 0 0.35em;
		color: var(--primary-2);
	}

	.muted {
		color: var(--muted);
	}

	/* ---------- cover ---------- */
	.doc > .cover {
		padding: 0;
		min-height: 270mm;
		display: flex;
		flex-direction: column;
	}

	.cover-band {
		background: linear-gradient(120deg, var(--primary) 0%, #2a8a93 55%, var(--primary-2) 100%);
		color: #fff;
		padding: 22mm 15mm 16mm;
		display: flex;
		justify-content: space-between;
		align-items: flex-end;
		position: relative;
		overflow: hidden;
	}

	.cover-band::before,
	.cover-band::after {
		content: '';
		position: absolute;
		border-radius: 50%;
	}

	.cover-band::before {
		right: -28mm;
		top: -42mm;
		width: 92mm;
		height: 92mm;
		background: rgba(255, 255, 255, 0.1);
	}

	.cover-band::after {
		right: 34mm;
		top: 8mm;
		width: 9mm;
		height: 9mm;
		background: var(--accent);
	}

	.cover-brand {
		font-weight: 600;
		letter-spacing: 0.02em;
		position: relative;
		z-index: 1;
	}

	.cover-kicker {
		text-transform: uppercase;
		letter-spacing: 0.18em;
		font-size: 9pt;
		font-weight: 600;
		position: relative;
		z-index: 1;
	}

	.cover-body {
		padding: 16mm 15mm 14mm;
		display: grid;
		gap: 9mm;
		align-content: start;
	}

	.cover-id {
		margin: 0 0 -6mm;
		color: var(--primary);
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.12em;
		font-size: 9pt;
	}

	.cover h1 {
		margin: 0;
		padding-bottom: 4mm;
		border-bottom: 3px solid var(--accent);
		width: fit-content;
		max-width: 100%;
		font-size: 30pt;
		line-height: 1.12;
		font-weight: 600;
		color: #1b2b31;
	}

	.cover-dates {
		margin: -5mm 0 0;
		color: var(--muted);
	}

	.stat-row {
		display: flex;
		flex-wrap: wrap;
		gap: 5mm;
	}

	.stat {
		flex: 1 1 0;
		min-width: 32mm;
		border-radius: 12px;
		background: #eef7f7;
		border-left: 4px solid var(--primary);
		padding: 4mm 5mm;
		display: grid;
		gap: 1mm;
	}

	.stat-value {
		font-size: 22pt;
		font-weight: 600;
		color: var(--primary);
		line-height: 1;
	}

	.stat-label {
		font-size: 9pt;
		color: var(--muted);
	}

	.stat-stars {
		font-size: 10pt;
		margin-left: 0.25em;
		vertical-align: middle;
	}

	.filter-note {
		margin: -4mm 0 0;
		font-size: 9pt;
		color: var(--muted);
	}

	.panel {
		border-radius: 12px;
		padding: 5mm 6mm;
		border: 1px solid var(--border);
		break-inside: avoid;
	}

	.panel.task {
		background: #fff8f1;
		border-color: rgba(244, 162, 97, 0.45);
	}

	.panel.system {
		background: #f6fafa;
	}

	.panel-title {
		margin: 0 0 3mm;
		font-size: 11pt;
		font-weight: 600;
		color: var(--primary);
		display: flex;
		gap: 0.5em;
		align-items: center;
	}

	.panel.task .panel-title {
		color: #b8682a;
	}

	.meta-list {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 1mm 5mm;
		margin: 0 0 3mm;
	}

	.meta-list dt {
		color: var(--muted);
		font-size: 9pt;
	}

	.meta-list dd {
		margin: 0;
	}

	.sub-label {
		margin: 0 0 1.5mm;
		color: var(--muted);
		font-size: 9pt;
	}

	.system-prompt {
		margin: 0;
		padding: 3mm 4mm;
		border-radius: 8px;
		background: #fff;
		border: 1px dashed var(--border);
		white-space: pre-wrap;
		word-break: break-word;
		font-family: 'JetBrains Mono', ui-monospace, monospace;
		font-size: 8.5pt;
		line-height: 1.5;
	}

	/* ---------- table of contents ---------- */
	.section-title {
		margin: 0 0 6mm;
		font-size: 16pt;
		font-weight: 600;
		color: #1b2b31;
	}

	.toc ol {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.toc li a {
		display: flex;
		align-items: center;
		gap: 3mm;
		padding: 2.2mm 0;
		border-bottom: 1px solid #edf2f3;
		color: inherit;
		text-decoration: none;
		break-inside: avoid;
	}

	.toc-num {
		width: 7mm;
		height: 7mm;
		border-radius: 50%;
		background: #eef7f7;
		color: var(--primary);
		font-weight: 600;
		font-size: 9pt;
		display: grid;
		place-items: center;
		flex-shrink: 0;
	}

	.toc-name {
		font-weight: 600;
	}

	.toc-owner {
		font-weight: 400;
		color: var(--muted);
		margin-left: 0.3em;
	}

	.toc-fill {
		flex: 1;
	}

	.toc-count {
		font-size: 9pt;
		color: var(--muted);
		min-width: 16mm;
		text-align: right;
	}

	/* ---------- chats ---------- */
	.chat-head {
		display: flex;
		gap: 4mm;
		align-items: center;
		padding-bottom: 4mm;
		margin-bottom: 5mm;
		border-bottom: 2px solid #eef7f7;
	}

	.chat-index {
		width: 11mm;
		height: 11mm;
		border-radius: 10px;
		background: var(--primary);
		color: #fff;
		font-weight: 600;
		font-size: 13pt;
		display: grid;
		place-items: center;
		flex-shrink: 0;
	}

	.chat-head h2 {
		margin: 0;
		font-size: 15pt;
		font-weight: 600;
		color: #1b2b31;
	}

	.chat-meta {
		margin: 0.5mm 0 0;
		font-size: 9pt;
		color: var(--muted);
	}

	.rating-cards {
		display: flex;
		flex-wrap: wrap;
		gap: 4mm;
		margin-bottom: 6mm;
		break-inside: avoid;
	}

	.rating-card {
		flex: 1 1 60mm;
		border-radius: 10px;
		padding: 3mm 4mm;
		background: #fff8f1;
		border-left: 4px solid var(--accent);
	}

	.rating-card.student {
		background: #f3f9f9;
		border-left-color: var(--primary-2);
	}

	.rating-who {
		margin: 0 0 1mm;
		font-size: 8.5pt;
		text-transform: uppercase;
		letter-spacing: 0.1em;
		font-weight: 600;
		color: var(--muted);
	}

	.rating-comment {
		margin: 1.5mm 0 0;
		font-style: italic;
	}

	.stars {
		display: inline-flex;
		gap: 1px;
		font-size: 9pt;
		color: #c9d3d6;
		white-space: nowrap;
	}

	.stars .on {
		color: var(--accent);
	}

	.thread {
		display: flex;
		flex-direction: column;
		gap: 4.5mm;
	}

	.msg {
		display: flex;
		flex-direction: column;
		gap: 1mm;
		max-width: 86%;
		break-inside: avoid-page;
	}

	.msg.user {
		align-self: flex-end;
		align-items: flex-end;
	}

	.msg.assistant {
		align-self: flex-start;
		align-items: flex-start;
	}

	.msg-label {
		margin: 0;
		font-size: 8pt;
		font-weight: 600;
		color: var(--muted);
		display: flex;
		gap: 0.45em;
		align-items: center;
	}

	.msg.assistant .msg-label {
		color: var(--primary);
	}

	.msg-time {
		font-weight: 400;
		color: #93a3a8;
	}

	.msg-bubble {
		padding: 3mm 4mm;
		border-radius: 12px;
		word-break: break-word;
	}

	.msg.user .msg-bubble {
		background: #dff0f0;
		border-top-right-radius: 3px;
	}

	.msg.assistant .msg-bubble {
		background: #fff;
		border: 1px solid #e1ebec;
		border-left: 3px solid var(--primary-2);
		border-top-left-radius: 3px;
	}

	.plain {
		margin: 0;
		white-space: pre-wrap;
	}

	.msg-images {
		display: flex;
		flex-wrap: wrap;
		gap: 2mm;
		margin-bottom: 2mm;
	}

	.msg-images img {
		max-width: 60%;
		max-height: 70mm;
		border-radius: 8px;
		border: 1px solid rgba(31, 111, 120, 0.15);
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
		font-size: 11pt;
		color: #1b2b31;
		break-after: avoid;
	}

	.rich :global(ul),
	.rich :global(ol) {
		margin: 0 0 2mm;
		padding-left: 5mm;
	}

	.rich :global(pre) {
		background: #f4f7f8;
		border-radius: 6px;
		padding: 2.5mm 3mm;
		white-space: pre-wrap;
		word-break: break-word;
		font-size: 8.5pt;
	}

	.rich :global(code) {
		font-family: 'JetBrains Mono', ui-monospace, monospace;
		font-size: 0.88em;
	}

	.rich :global(:not(pre) > code) {
		background: #f0f5f6;
		padding: 0.1em 0.35em;
		border-radius: 4px;
	}

	.rich :global(table) {
		border-collapse: collapse;
		margin: 0 0 2mm;
		font-size: 9pt;
	}

	.rich :global(th),
	.rich :global(td) {
		border: 1px solid #dde7e8;
		padding: 1mm 2mm;
	}

	.rich :global(blockquote) {
		margin: 0 0 2mm;
		padding-left: 3mm;
		border-left: 3px solid var(--primary-2);
		color: var(--muted);
	}

	.rich :global(.katex-display) {
		overflow: visible;
		margin: 2mm 0;
	}

	.rich :global(img) {
		max-width: 100%;
	}

	.empty {
		text-align: center;
		color: var(--muted);
	}

	.empty i {
		font-size: 28pt;
		color: var(--primary-2);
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

		.doc > section {
			box-shadow: none;
			border-radius: 0;
			overflow: visible;
			padding: 0;
			margin: 0;
			break-before: page;
		}

		/* The first page has no page margin, so the cover band bleeds to the edges. */
		.doc > .cover {
			break-before: auto;
			min-height: 290mm;
		}

		.cover-band {
			padding-top: 28mm;
		}

		.cover-body {
			padding: 16mm 15mm 0;
		}
	}
</style>
