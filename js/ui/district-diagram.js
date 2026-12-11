import { DISTRICT_DIAGRAM, GALLERY_ROWS } from '../world/district-court.js';

export function showDistrictDiagram() {
  const dialog = document.getElementById('district-diagram');
  const picture = dialog.querySelector('img');
  const viewport = dialog.querySelector('.diagram-viewport');
  const magnify = dialog.querySelector('[data-zoom]');
  if (!picture.hasAttribute('src')) picture.src = DISTRICT_DIAGRAM;
  function setZoom(enlarged) {
    viewport.classList.toggle('magnified', enlarged);
    viewport.scrollTo(0, 0);
    magnify.setAttribute('aria-pressed', String(enlarged));
    magnify.textContent = enlarged ? 'Fit diagram' : 'Enlarge diagram';
  }
  magnify.onclick = () => setZoom(!viewport.classList.contains('magnified'));
  function closeDiagram() {
    dialog.close();
    document.getElementById('world').focus({ preventScroll: true });
  }
  dialog.querySelector('[data-close]').onclick = closeDiagram;
  dialog.oncancel = event => { event.preventDefault(); closeDiagram(); };
  dialog.querySelector('details').open = false;
  const rows = dialog.querySelector('ol');
  rows.replaceChildren(...GALLERY_ROWS.map(labels => {
    const li = document.createElement('li');
    li.textContent = labels.map(label => label || 'Unlabeled').join(' · ');
    return li;
  }));
  // Native modal focus containment, Escape and a return to the same street tile.
  dialog.onkeydown = event => event.stopPropagation();
  dialog.showModal();
  setZoom(false);
  dialog.querySelector('[data-close]').focus();
}
