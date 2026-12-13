// The server needs the runtime, but never loads the printed transcript.
export const RECORDING_SECONDS = 9543.049;

// Everyone occupies the same block, from the aisle inward. Each north-facing
// bench is two tiles wide. Preserve occupied seats as people come and go.
export const GALLERY_SEATS = [17,19].flatMap(y => [10,9,8,7,6].map(x => ({x,y})));
export const PROCESSION_MS = 5400;
export const HEARING_MS = PROCESSION_MS + Math.round(RECORDING_SECONDS * 1000);
export function freeGallerySeat(occupied) {
  const used = new Set(occupied);
  if (!used.size) return 0;
  const adjacent = GALLERY_SEATS.findIndex(({x,y},index) => !used.has(index) &&
    GALLERY_SEATS.some((seat,i) => used.has(i) && seat.y===y && Math.abs(seat.x-x)===1));
  return adjacent < 0 ? GALLERY_SEATS.findIndex((_,index) => !used.has(index)) : adjacent;
}
