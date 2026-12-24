import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
import { staticWithHeaders } from './scripts/adapter.js';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: { runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true) },
			// Writes build/ and puts the hashes of SvelteKit's inline start scripts into the CSP in build/_headers.
			adapter: staticWithHeaders({ fallback: '404.html' }),
			// The app registers the worker itself, after the first paint.
			serviceWorker: { register: false },
			// Without prices (a fresh copy of the code) there are no grocery pages; the rest is still built.
			prerender: { handleUnseenRoutes: 'warn' }
		})
	],
	worker: { format: 'es' },
	// Code that most pages share goes in one file: two dozen files of under 1 KB each cost a slow phone more in waiting than they save.
	environments: { client: { build: { rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'shared', minShareCount: 5 }] } } } } } },
	server: { host: '127.0.0.1', strictPort: true, fs: { allow: ['..'] } }
});
