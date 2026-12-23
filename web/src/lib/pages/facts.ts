/** Structured data (schema.org) for a page made in advance: what it is, how fresh it is and where it sits. We sell nothing, so there are no offers or ratings. */
const SITE = 'https://trolleytruth.pages.dev';
export const pageFacts = (o: { title: string; description: string; path: string; html: string; day: string; crumbs: [name: string, path: string][] }): object[] => [
	{ '@type': 'WebPage', '@id': `${SITE}${o.path}`, url: `${SITE}${o.path}`, name: o.title, description: o.description, inLanguage: o.html, dateModified: o.day, isPartOf: { '@type': 'WebSite', name: 'Trolley Truth', url: `${SITE}/` } },
	{ '@type': 'BreadcrumbList', itemListElement: o.crumbs.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${path}` })) }
];
