import { depositionFile, depositionFiles, exhibitsMarked } from '../deposition.js';

// One screen for the model and the pointer. The screen shows case-file
// descriptions. Previewing a file never marks a document on the record.
const width=166, height=122, lift=159;
const fileIds=depositionFiles().map(file=>file.id);
function selection(prop) {
  const record=prop.session();
  const session=record && !record.done ? record : null;
  const id=session?.id || prop.file?.();
  const file=depositionFile(fileIds.includes(id) ? id : 'demo');
  const items=session ? exhibitsMarked(session) : file.exhibits;
  const latest=session?.exhibits?.at(-1);
  if (prop.sessionStart!==session?.startedAt || prop.lastMark!==latest || prop.fileId!==file.id) {
    prop.chosen=latest;
    prop.sessionStart=session?.startedAt;
    prop.lastMark=latest;
    prop.fileId=file.id;
  }
  const item=items.find(e=>e.id===prop.chosen) || items[0];
  return {file,items,item,session};
}

export function onScreen(renderer,prop,mx,my) {
  const pt=renderer.worldToScreen(prop.x-.48,prop.y-.35);
  const x=(mx-pt.x)/renderer.viewScale;
  const y=(my-pt.y)/renderer.viewScale-.5*x+lift;
  return x>=0 && x<=width && y>=0 && y<=height;
}

export function drawScreen(ctx,x,y,prop) {
  const {file,item,session}=selection(prop);
  ctx.save();
  ctx.transform(1,.5,0,1,x-.13*32,y-.83*16-lift);
  ctx.fillStyle='#af8950';ctx.fillRect(-3,-3,width+6,height+6);
  ctx.fillStyle='#070e14';ctx.fillRect(-2,-2,width+4,height+4);
  const sky=ctx.createLinearGradient(0,0,width,height);
  sky.addColorStop(0,'#214455');sky.addColorStop(1,'#0c1525');
  ctx.fillStyle=sky;ctx.fillRect(1,1,width-2,height-2);
  ctx.fillStyle='#7dd9d0';ctx.font='bold 7px monospace';ctx.textAlign='left';
  ctx.fillText(session ? 'ON FILE  /  MARKED EXHIBITS' : 'DEPOSITIONS  /  FILE PREVIEW',9,13);
  ctx.fillStyle='#fff3d7';ctx.font='bold 15px Georgia';
  ctx.fillText(item?.tag || 'On the record',9,32);
  ctx.fillStyle='#b8d3dd';ctx.font='bold 8px Arial';
  ctx.fillText(item?.name || file.caption,9,45,width-18);
  ctx.fillStyle='#f2e9d8';ctx.fillRect(8,51,width-16,54);
  ctx.fillStyle='#252932';ctx.font='8px Georgia';
  const words=(item?.desc || 'The reporter will display exhibits as they are marked.').split(' ');
  for (let row=0;row<5 && words.length;row++) {
    let line=words.shift();
    while(words.length && ctx.measureText(line+' '+words[0]).width<139) line+=' '+words.shift();
    ctx.fillText(line,13,61+row*10,139);
  }
  ctx.fillStyle='#99c7d4';ctx.font='6px Arial';ctx.fillText(file.caption,9,116,width-20);
  ctx.restore();
}

export function showScreen(prop) {
  const {file,items,item,session}=selection(prop);
  const dialog=document.createElement('dialog');
  dialog.className='exhibit-reader';
  dialog.setAttribute('aria-label','Conference room exhibit viewer');
  dialog.innerHTML=`<form method="dialog"><button>Close</button></form>
    <small></small><h2></h2><nav></nav><article><h3></h3><p></p></article>`;
  dialog.querySelector('h2').textContent=file.caption;
  dialog.querySelector('small').textContent=session ? 'DEPOSITION  /  MARKED EXHIBITS' : 'CASE FILE  /  PREVIEW';
  function display(entry) {
    prop.chosen=entry?.id;
    dialog.querySelector('h3').textContent=entry?.name || 'No exhibits marked yet';
    dialog.querySelector('p').textContent=entry?.desc || 'When the reporter marks a document, its description appears on the wall screen.';
    for (const btn of dialog.querySelectorAll('nav button')) btn.setAttribute('aria-pressed',String(btn.dataset.id===entry?.id));
  }
  for (const entry of items) {
    const btn=document.createElement('button');
    btn.textContent=entry.tag;btn.dataset.id=entry.id;
    btn.onclick=()=>display(entry);
    dialog.querySelector('nav').append(btn);
  }
  display(item);
  dialog.onclose=()=>dialog.remove();
  dialog.onkeydown=e=>e.stopPropagation();
  document.body.append(dialog);
  dialog.showModal();
}
