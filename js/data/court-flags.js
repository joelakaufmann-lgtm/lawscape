import { ETHICS_ATLAS } from './ethics-atlas.js';

// Keep historic license keys (including the Canadian question banks) stable.
const regions={
  'gbr-ew':['GB-ENG','GB-WLS'],'gbr-sct':['GB-SCT'],'gbr-nir':['GB'],
  deu:['DE'],fra:['FR'],chn:['CN'],sgp:['SG'],jpn:['JP'],cym:['KY'],vgb:['VG'],
  lux:['LU'],nld:['NL'],bel:['BE'],che:['CH'],hkg:['HK'],bra:['BR'],
};
const territories=new Set(['pr','gu','vi','mp','as']);
const entries=ETHICS_ATLAS.places.map(({name,code})=>[name,[(territories.has(code)?'':'US-')+code.toUpperCase()]]);
for(const {code,name} of ETHICS_ATLAS.guides){
  const area=code==='gbr-ew'?'England & Wales':name.replace(/ \(Canada\)$/,'');
  const [country,sub]=code.split('-');
  const flags=country==='can'?['CA-'+sub.toUpperCase()]:country==='aus'?['AU','AU-'+sub.toUpperCase()]
    :country==='are'?['AE']:regions[code];
  entries.push([area,flags]);
}
export const AREA_FLAGS=new Map(entries);
export const FOUNDING_FLAGS=['US','CA','GB'];
export const FLAG_CODES=new Set([...FOUNDING_FLAGS,...entries.flatMap(([,flags])=>flags)]);
export function flagsForAreas(areas){
  return [...new Set([...FOUNDING_FLAGS,...areas.flatMap(area=>AREA_FLAGS.get(area)||[])])];
}
