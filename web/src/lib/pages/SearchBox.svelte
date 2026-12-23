<script lang="ts">
	import { tr } from '../i18n/index.svelte.ts';
	/** Works without the app script: the address of the answer is the search itself. */
</script>

<form action="/" role="search" aria-label={tr().pages.other} class="flex gap-2">
	<input name="q" type="search" class="field" placeholder={tr().home.placeholder} aria-label={tr().pages.other} autocomplete="off" required />
	<button class="btn btn-main">{tr().pages.search}</button>
</form>
