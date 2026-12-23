<script lang="ts">
	import { onDestroy } from 'svelte';
	import { readBarcode } from '@tt/shared/shelf/barcode';
	import Icon from '../ui/Icon.svelte';
	import { closeCamera, hasCamera, hasLight, keepSharp, openCamera, setLight, trouble, type Trouble } from './camera.ts';
	import { Agree, Reader } from './reader.ts';
	/** Camera, photo or typed digits; `oncode` gets the digits as read. */
	let { oncode, ontype }: { oncode: (code: string) => void; ontype: () => void } = $props();

	let stage = $state<'idle' | 'asking' | 'on'>('idle');
	let problem = $state<Trouble | null>(null);
	let slow = $state(false);
	let light = $state<boolean | null>(null);
	let photo = $state<'' | 'reading' | 'nothing'>('');
	let digits = $state('');
	let wrong = $state('');
	let video = $state<HTMLVideoElement>();
	let stream: MediaStream | null = null;
	let reader: Reader | null = null;
	/** Goes up when the camera is stopped, so anything still on its way knows it is too late. */
	let run = 0;

	const WHY: Record<Trouble, [string, string]> = {
		refused: ['The camera is switched off for this site', 'To change that, open the menu next to the web address, find the settings or permissions for this site, and allow the camera. Or carry on without it:'],
		none: ['We can’t find a camera', 'Carry on without it:'],
		busy: ['The camera did not start', 'Another app may be using it. Close that app and try again, or carry on without it:'],
		unsupported: ['This browser can’t use the camera here', 'Carry on without it:']
	};

	function stop() {
		run++;
		closeCamera(stream);
		stream = null;
		if (video) video.srcObject = null;
		reader?.close();
		reader = null;
		light = null;
		stage = 'idle';
	}
	onDestroy(stop);

	async function start() {
		stop();
		problem = null;
		photo = '';
		slow = false;
		if (!hasCamera()) { problem = 'unsupported'; return; }
		stage = 'asking';
		const mine = ++run;
		try {
			const s = await openCamera();
			if (mine !== run) return closeCamera(s);
			stream = s;
			// Pulled out, or permission taken away while looking.
			s.getVideoTracks()[0]?.addEventListener('ended', () => { if (mine === run) { stop(); problem = 'busy'; } });
			stage = 'on';
			video!.srcObject = s;
			await video!.play();
			void keepSharp(s);
			if (hasLight(s)) light = false;
			const r = await Reader.make();
			if (mine !== run) return r.close();
			reader = r;
			const began = performance.now(), agree = new Agree();
			while (mine === run) {
				const code = agree.add(await r.frame(video!));
				if (mine !== run) return;
				if (code) { navigator.vibrate?.(60); stop(); oncode(code); return; }
				if (!slow && performance.now() - began > 7000) slow = true;
				await new Promise((ok) => setTimeout(ok, 60));
			}
		} catch (e) {
			if (mine !== run) return;
			stop();
			problem = trouble(e);
		}
	}
	async function flash() {
		if (!stream) return;
		const next = !light;
		await setLight(stream, next).then(() => (light = next), () => (light = null));
	}
	async function fromPhoto(e: Event & { currentTarget: HTMLInputElement }) {
		const f = e.currentTarget.files?.[0];
		e.currentTarget.value = '';
		if (!f) return;
		stop();
		photo = 'reading';
		const r = await Reader.make();
		try {
			const got = await r.photo(f);
			photo = got ? '' : 'nothing';
			if (got) oncode(got.code);
		} catch {
			photo = 'nothing';
		} finally {
			r.close();
		}
	}
	function typed(e: SubmitEvent) {
		e.preventDefault();
		const r = readBarcode(digits);
		wrong = '';
		if (r.ok || r.why === 'shop') { stop(); oncode(digits.replace(/[\s-]/g, '')); }
		else wrong = r.why === 'short' ? 'That is too short. Most barcodes have 13 digits, small ones 8.' : 'That is not a barcode we can use. Check each digit, also the small ones at the start and the end.';
	}
</script>

<!-- In your pocket or another app in front: the camera goes off. -->
<svelte:document onvisibilitychange={() => { if (document.visibilityState === 'hidden' && stage === 'on') stop(); }} />

<div class="sheet overflow-clip">
	{#if stage !== 'idle'}
		<div class="view">
			<!-- svelte-ignore a11y_media_has_caption -->
			<video bind:this={video} playsinline muted autoplay aria-label="What the camera sees"></video>
			<div class="frame" aria-hidden="true"></div>
			<p class="hint" role="status">{stage === 'asking' ? 'Your browser asks if we may use the camera…' : slow ? 'Not yet. Hold it a hand’s width away, get light on the bars, and keep still.' : 'Point at the bars, any way up'}</p>
		</div>
		<div class="flex gap-2 p-3">
			<button class="btn flex-1" onclick={stop}><Icon name="cross" size={20} />Stop the camera</button>
			{#if light !== null}<button class="btn" aria-pressed={light} onclick={flash}><Icon name="light" size={20} />{light ? 'Light off' : 'Light on'}</button>{/if}
		</div>
	{:else}
		<div class="p-4">
			{#if problem}
				<div role="alert"><h2>{WHY[problem][0]}</h2><p class="mt-1 text-muted">{WHY[problem][1]}</p></div>
				<div class="mt-3 flex flex-wrap gap-2">
					{#if problem !== 'unsupported'}<button class="btn" onclick={start}><Icon name="camera" size={20} />Try the camera again</button>{/if}
					<button class="btn btn-main" onclick={ontype}>Type the price instead</button>
				</div>
			{:else}
				<button class="btn btn-label min-h-20 w-full text-2xl font-extrabold" onclick={start}><Icon name="scan" size={34} />Scan a barcode</button>
				<p class="mt-3 text-[0.9375rem] text-muted">Your browser will ask to use the camera. We only read the bars. The picture is never saved and never leaves your phone.</p>
			{/if}
		</div>
	{/if}
	<div class="grid gap-3 border-t border-line p-4">
		<label class="btn focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-info"><Icon name="camera" size={20} />{photo === 'reading' ? 'Looking for the bars…' : 'Use a photo of the barcode'}<input type="file" accept="image/*" capture="environment" class="sr-only" onchange={fromPhoto} /></label>
		{#if photo === 'nothing'}<p role="alert" class="font-semibold text-warn">We could not read a barcode in that photo. Take it closer, straight from the front, without shine on the bars.</p>{/if}
		<form onsubmit={typed}>
			<label class="font-semibold" for="digits">Or type the number under the bars</label>
			<div class="mt-1 flex gap-2"><input id="digits" class="field min-w-0 flex-1" inputmode="numeric" autocomplete="off" maxlength="20" bind:value={digits} oninput={() => (wrong = '')} aria-invalid={!!wrong} aria-describedby="digits-wrong" />
			<button class="btn btn-main">Find</button></div>
		</form>
		<p id="digits-wrong" role="alert" class="font-semibold text-warn empty:hidden">{wrong}</p>
	</div>
</div>

<style>
	.view {
		position: relative;
		aspect-ratio: 4 / 3;
		max-height: 60dvh;
		width: 100%;
		background: #000;
		overflow: clip;
	}
	video {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.frame {
		position: absolute;
		inset: 22% 12%;
		border: 3px solid var(--label);
		border-radius: 6px;
		box-shadow: 0 0 0 100vmax rgb(0 0 0 / 0.35);
	}
	.hint {
		position: absolute;
		inset: auto 0 0 0;
		padding: 0.625rem 1rem;
		background: rgb(0 0 0 / 0.72);
		color: #fff;
		font-weight: 650;
		text-align: center;
	}
</style>
