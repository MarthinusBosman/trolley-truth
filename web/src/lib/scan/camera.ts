/** The camera, and in plain words why it does not work. The picture goes to a <video> on this page and nowhere else. */
export type Trouble = 'refused' | 'none' | 'busy' | 'unsupported';

export function trouble(e: unknown): Trouble {
	const name = (e as DOMException)?.name;
	if (name === 'NotAllowedError' || name === 'SecurityError') return 'refused';
	if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError') return 'none';
	if (name === 'NotSupportedError' || name === 'TypeError') return 'unsupported';
	return 'busy';
}
/** The browser asks for permission here, so only call it after a tap. */
export async function openCamera(): Promise<MediaStream> {
	return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
}
export const hasCamera = () => !!navigator.mediaDevices?.getUserMedia;
export const closeCamera = (s: MediaStream | null) => s?.getTracks().forEach((t) => t.stop());

type Extra = MediaTrackCapabilities & { torch?: boolean; focusMode?: string[] };
const can = (s: MediaStream): Extra => (s.getVideoTracks()[0]?.getCapabilities?.() ?? {}) as Extra;
export const hasLight = (s: MediaStream) => !!can(s).torch;
const set = (s: MediaStream, what: object) => s.getVideoTracks()[0]!.applyConstraints({ advanced: [what as MediaTrackConstraintSet] });
export const setLight = (s: MediaStream, on: boolean) => set(s, { torch: on });
/** Packs are held close: keep focusing. Phones without the choice do it themselves. */
export const keepSharp = (s: MediaStream) => (can(s).focusMode?.includes('continuous') ? set(s, { focusMode: 'continuous' }).catch(() => {}) : undefined);
