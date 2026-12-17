// A self-contained two-slip preview. No access to the attorney, save or network.
const slips = [
  {
    label: 'Loading slip', quantity: '120 crates', note: 'Phone request only', release: false,
    prompt: 'The last van to Mothership Cafe leaves in two minutes. The contract requires signed changes. Can Dispatch ship?',
    hold: 'Good catch. The café meant 120 mugs. You just stopped 1,200 from leaving the dock.',
    send: 'The phone call changed the quantity without a signature. Compare the units on both slips.',
  },
  {
    label: 'Revised slip', quantity: '120 mugs', note: 'Recount complete', release: true,
    prompt: 'Dispatch now lists individual mugs. The driver is waiting at the tunnel. Can the van go?',
    hold: 'Check the packing note. Each of the 12 crates contains 10 mugs.',
    send: 'Cleared for delivery. All 120 mugs match the signed order. The café saved you the first cup.',
  },
];

export function openWidgetPreview(openPanel) {
  const body = openPanel('Widget, Inc.');
  body.closest('#panel-inner').classList.add('campus-panel');
  body.innerHTML = `
    <section class="widget-preview">
      <div class="widget-banner">
        <span>Widget, Inc.</span>
        <h3>In-house counsel</h3>
        <p>Try a call from Dispatch.</p>
      </div>
      <div class="widget-case">
        <small>Career preview &nbsp; / &nbsp; Order 018</small>
        <h3>The last van to Mothership</h3>
        <p class="widget-prompt"></p>
        <div class="widget-slips">
          <div><small>Signed order</small><b>12 crates</b>10 mugs per crate</div>
          <div><small></small><b></b><span></span></div>
        </div>
        <p class="widget-reply" role="status"></p>
        <div class="widget-actions"></div>
        <p class="widget-note">Preview only. Your firm, gold and Ethics stay the same.</p>
      </div>
    </section>`;
  const find = selector => body.querySelector(selector);
  const actions = find('.widget-actions');
  const reply = find('.widget-reply');
  function button(label, run) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    el.onclick = run;
    return el;
  }

  function show(index) {
    const slip = slips[index];
    find('.widget-prompt').textContent = slip.prompt;
    find('.widget-slips div:last-child small').textContent = slip.label;
    find('.widget-slips div:last-child b').textContent = slip.quantity;
    find('.widget-slips div:last-child span').textContent = slip.note;
    reply.textContent = '';
    function decide(release) {
      const correct = release === slip.release;
      reply.textContent = release ? slip.send : slip.hold;
      reply.classList.toggle('resolved', correct);
      if (!correct) actions.replaceChildren(button('Check again', () => show(index)));
      else if (index + 1 < slips.length) actions.replaceChildren(button('Read revised slip', () => show(index + 1)));
      else actions.replaceChildren(
        button('Back to the lobby', () => document.getElementById('panel-close').click()),
        button('Play again', () => show(0)),
      );
      actions.firstElementChild.focus();
    }
    actions.replaceChildren(button('Hold the van', () => decide(false)), button('Release the van', () => decide(true)));
    body.scrollTop = 0;
    actions.firstElementChild.focus({ preventScroll: true });
  }
  show(0);
}
