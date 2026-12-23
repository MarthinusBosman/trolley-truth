/** Reads barcodes off the main thread. Pictures come in, digits go out; nothing is kept. */
/// <reference lib="webworker" />
import { findBarcode, toGrey } from '@tt/shared/shelf/ean';

let grey: Uint8Array | undefined;
self.onmessage = (e: MessageEvent<{ id: number; data: ArrayBuffer; width: number; height: number; budget: number }>) => {
	const { id, data, width, height, budget } = e.data;
	const img = toGrey(new Uint8ClampedArray(data), width, height, grey);
	grey = img.data as Uint8Array;
	(self as unknown as Worker).postMessage({ id, found: findBarcode(img, { budget }) });
};
