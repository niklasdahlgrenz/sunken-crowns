// Cuts figures apart away from the main thread. Receives { id, source, rig, load } and answers with the pixels of the sheet.

import { cutFigure } from './figureCut.js';

addEventListener('message', ({ data: { id, source, rig, load } }) => {
  try {
    const { canvas, rows } = cutFigure(source, rig, load);
    const { width, height } = canvas;
    const { buffer } = canvas.getContext('2d').getImageData(0, 0, width, height).data;
    postMessage({ id, rows, width, height, buffer }, [buffer]);
  } catch (err) {
    postMessage({ id, error: err?.message || String(err) });
  }
});
