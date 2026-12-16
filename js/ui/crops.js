import { showDialogue } from './dialogue.js';
import { cropIllustration } from '../world/planting.js';

// Keep the first page about the food. Players can stay to hear how the bed
// works without opening a separate panel or moving the other attorneys.
export function inspectCrop(bed, growing = false) {
  showDialogue({
    name: bed.title,
    text: growing ? bed.growing : bed.text,
    choices: [
      { label: 'Back to the path' },
      { label: growing ? 'Why these crops?' : 'How they grow', fn: () => inspectCrop(bed, !growing) },
    ],
  });
  const sample = document.createElement('canvas');
  sample.className = 'crop-study';
  sample.setAttribute('aria-hidden', 'true');
  sample.width = 464;
  sample.height = 440;
  const ctx = sample.getContext('2d');
  ctx.scale(4, 4);
  cropIllustration(ctx, 38, 77, bed);
  document.getElementById('dialogue-text').prepend(sample);
}
