/** Our own line icons, 24 x 24, 2 px stroke. */
export const ICONS = {
	search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 21 21',
	tag: 'M3 4h9l9 9-8 8-9-9zM7.5 8.5h.01',
	list: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
	basket: 'M3 10h18l-2 10H5zM8 10l3-6M16 10l-3-6M9 14v3M15 14v3',
	you: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
	plus: 'M12 5v14M5 12h14',
	minus: 'M5 12h14',
	tick: 'M4 12.5 9.5 18 20 6',
	cross: 'M6 6l12 12M18 6 6 18',
	down: 'M6 9l6 6 6-6',
	next: 'M9 5l7 7-7 7',
	back: 'M15 5l-7 7 7 7',
	out: 'M9 5H5v14h14v-4M13 4h7v7M20 4l-9 9',
	share: 'M12 15V4M8 7.5 12 3.5l4 4M5 12v8h14v-8',
	bell: 'M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15zM10 21.5h4',
	flag: 'M5 21V4h13l-3 4.5L18 13H5',
	bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
	clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 8v4.5l3 2',
	offline: 'M3 9a14 14 0 0 1 5-3M12 5c3.5 0 6.5 1.4 9 4M7 13.500A8 8 0 0 1 10 12M12 19h.01M4 3l16 18',
	shop: 'M4 10v10h16V10M3 10l2-6h14l2 6c0 3-4 3-4.5 0-.5 3-4 3-4.5 0-.5 3-4 3-4.5 0-.5 3-4.5 3-4.5 0M9 20v-5h6v5',
	scan: 'M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4M7.5 8.500v7M11 8.500v7M14 8.500v7M17 8.500v7',
	camera: 'M4 8h3.500L9 5h6l1.500 3H20v11H4zM12 10a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7',
	light: 'M13.500 3 6 13.500h5L10 21l8-11h-5.500z',
	down2: 'M12 5v14M6 13l6 6 6-6',
	up2: 'M12 19V5M6 11l6-6 6 6',
	pot: 'M5 10h14v7a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM2.5 12.500H5M19 12.500h2.5M4 10h16M9 6.500c0-1.500 1-1.500 1-3M14 6.500c0-1.500 1-1.500 1-3',
	wave: 'M4 13c2.5-4 5-4 8 0s5.5 4 8 0',
	more: 'M5 7h14M5 12h14M5 17h14',
	help: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17M9.500 9.500c0-3.300 5-3.300 5 0 0 2-2.500 2-2.500 4M12 16.800h.01',
	shrink: 'M4 4v5h5M4 9l5-5M20 20v-5h-5M20 15l-5 5M9 15h.01M15 9h.01',
	// Aisles
	dairy: 'M8 3h8v3l2 4v11H6V10l2-4zM8 6h8M6 13h12',
	bakery: 'M5 11a4 4 0 0 1 2-6.500h10A4 4 0 0 1 19 11v9H5zM10 8v3M14 8v3',
	meat: 'M14 4a6 6 0 0 1 5 9c-1.5 2.5-4 3-7 3l-4 4-1-2-2-1 4-4c0-3 .5-9 5-9M14.5 9h.01',
	fresh: 'M12 8c-3-2.5-7-.5-7 4 0 5 3.5 9 7 7.5 3.5 1.5 7-2.5 7-7.5 0-4.5-4-6.5-7-4M12 8c0-2 1-4 3-5',
	pantry: 'M7 3h10v4H7zM6 7h12v14H6zM6 11h12M6 17h12',
	frozen: 'M12 3v18M4.2 7.500l15.6 9M19.8 7.500l-15.6 9M9.5 4.5 12 7l2.5-2.500M9.5 19.5 12 17l2.5 2.5',
	drinks: 'M6 8h12l-1.5 13h-9zM12 8l2-5h3M7 13h10',
	snacks: 'M6 4l1.5 2L9 4l1.5 2L12 4l1.5 2L15 4l1.5 2L18 4v16l-1.5-2L15 20l-1.5-2-1.5 2-1.5-2L9 20l-1.5-2L6 20zM9 12h6',
	house: 'M9 3h5v3l3 1M9 6h5l1 4c1.5 1 2 2.5 2 4v7H7v-7c0-2 1-3 2-4zM7 15h10',
	care: 'M9 9h6v3H9zM10 9V5h5M8 12h8v9H8zM8 16h8',
	baby: 'M9 3h6l-.5 3h-5zM8 6h8v3H8zM8 9h8v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2zM12 13h4M12 17h4',
	pet: 'M12 12c-3 0-5.5 3-5.5 5.500S9 21 12 19.500s5.5 1 5.5-2S15 12 12 12M5 10.500h.01M9 6.500h.01M15 6.500h.01M19 10.500h.01',
	other: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8'
} as const;
export type IconName = keyof typeof ICONS;

const AISLES: [RegExp, IconName][] = [
	[/dairy|milk|egg|cheese|yog/i, 'dairy'], [/frozen|\bice\b/i, 'frozen'], [/bak|bread/i, 'bakery'], [/meat|butch|chicken|fish|poultry|braai|deli/i, 'meat'],
	[/fruit|veg|produce/i, 'fresh'], [/baby/i, 'baby'], [/pet/i, 'pet'], [/drink|beverage|tea|coffee|juice|water|wine|beer|liquor|alcohol/i, 'drinks'],
	[/snack|sweet|choc|biscuit|treat/i, 'snacks'], [/clean|house|laundry|paper|kitchen/i, 'house'], [/health|beauty|care|toilet|bath|hair|skin|pharm|medic/i, 'care'],
	[/pantry|cupboard|can|tin|cook|grain|cereal|breakfast|rice|pasta|spice|sauce|staple|food|spread|condiment|oil/i, 'pantry']
];
export const aisleIcon = (aisle: string | null | undefined): IconName => AISLES.find(([re]) => aisle && re.test(aisle))?.[1] ?? 'other';
