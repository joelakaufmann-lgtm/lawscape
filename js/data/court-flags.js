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
// Ceremonial flags are permanent decorations. Membership and signatures
// never add or remove a flag. Keep the original four for legacy clients.
export const BAR_FLAGS=Object.freeze(['US','CA','GB','HK']);
export const LIBRARY_FLAGS=Object.freeze([...BAR_FLAGS,'GB-ENG','GB-WLS']);
export const WINDOW_FLAGS=Object.freeze(['US-NV','US-CA','US-NY','US-WA','US-OH','CA-BC','CA-ON']);

// Aggregate supplied jurisdictions for the four confirmed multiplayer visitors.
// No identities, dates, account keys, per-person mapping or licence assertions.
export const FIRST_VISITS=Object.freeze({
  players:4,
  areas:Object.freeze(['California','Nevada','New York','Washington','Ohio']),
});
export function visitorAreas(areas) {
  return [...new Set(Array.isArray(areas)?areas.filter(area=>AREA_FLAGS.has(area)):[])].sort();
}
