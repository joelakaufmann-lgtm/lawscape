import { officialOpinion } from '../data/justice-sources.js';

// Serialize completed messages only. No account IDs, drafts, tokens or HTML.
export function transcript(title, lines) {
  return ['LawScape · '+title, ...lines.map(line=>{
    const rows=[line.name ? line.name+' — '+line.text : line.text];
    if (line.profile) rows.push('Reading profile · '+line.profile);
    for (const ref of [line.source,...(line.references || [])]) {
      if (officialOpinion(ref?.url)) rows.push([ref.caption,ref.credit,ref.pin].join(' · '),ref.url);
    }
    return rows.join('\n');
  })].join('\n\n')+'\n';
}

export function downloadChat(title, lines) {
  if (!lines.length) return;
  const file = new Blob([transcript(title,lines)],{type:'text/plain;charset=utf-8'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'LawScape-'+title.replace(/[^a-z0-9]+/gi,'-')+'-'+new Date().toISOString().replace(/[:.]/g,'-')+'.txt';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),10000);
}
