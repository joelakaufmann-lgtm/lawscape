// Stable IDs shared by the player, the account service and the audio engine.
// Only tracks with a recording or synthesized arrangement are playable.
export const TRACKS = {
  sidebar:    { title: 'Last Call for Counsel', style: 'After-hours swing' },
  associates: { title: 'Billable Hours', style: 'Lo-fi study beat' },
  office:     { title: 'Morning Docket', style: 'Warm keys' },
  street:     { title: 'Mars Mission Techno', style: 'Extended mix' },
  partner:    { title: 'Corner Office', style: 'Slow analog chords' },
  apartment:  { title: 'Goodnight, Tudor', style: 'Music-box lullaby' },
  courtroom:  { title: 'All Rise', style: 'Chamber organ' },
  meridian:   { title: 'Signal Meridian', style: 'Techno · 132 BPM' },
  bobby:      { title: 'Bobby’s Packet Run', style: 'Lo-fi techno · 96 BPM' },
  assembly:   { title: 'Built to Order', style: 'Light techno', planned: true },
};

export const AMBIENCE = {
  fans: { title: 'Data Center fans' },
  drill: { title: 'Intermittent precision drilling', planned: true },
  buzz: { title: 'Assembly machinery buzz', planned: true },
};

export const PLAYABLE_TRACKS = Object.keys(TRACKS).filter(id => !TRACKS[id].planned);

// The jukebox is free. All other device keys are upgrade IDs.
export const MUSIC_DEVICES = {
  jukebox: { name: 'Shannon’s Jukebox', zone: 'sidebar', initial: 'sidebar' },
  associates_speakers: { name: 'Associates’ Floor Speakers', zone: 'associates', initial: 'associates' },
  apartment_speakers: { name: 'Apartment Speakers', zone: 'apartment', initial: 'apartment' },
  headphones: { name: 'Headphones', initial: 'off' },
};

export function hasDevice(upgrades, device) {
  return device === 'jukebox' || (Object.hasOwn(MUSIC_DEVICES, device) && upgrades.includes(device));
}

export function validSelection(track) {
  return track === 'off' || PLAYABLE_TRACKS.includes(track);
}

export function normalizeListening(raw, upgrades = []) {
  return Object.fromEntries(Object.entries(MUSIC_DEVICES).map(([id, {initial}]) => [
    id, hasDevice(upgrades, id) && validSelection(raw?.[id]) ? raw[id] : initial,
  ]));
}

// All campus destinations are explicit. Rooms can share the current score
// until their own cues are ready. A room can run several independent loops.
export const SOUND_PROFILES = {
  street:           { music: 'street' },
  law_library:      { music: 'partner' },
  lq_lobby:         { music: 'associates' },
  lq_hq:            { music: 'associates' },
  lq_lab:           { music: 'associates' },
  lq_conference:    { music: 'partner' },
  lq_regulatory:    { music: 'meridian' },
  datacenter:       { ambience: ['fans'], effects: 'storm' },

  law_school:       { music: 'office' },
  jail:             { music: 'office' },
  defenders_lobby:  { music: 'office' },
  defender:         { music: 'office' },
  attorneys_lobby:  { music: 'office' },
  prosecutor:       { music: 'office' },
  newsroom:         { music: 'office' },
  registry:         { music: 'office' },

  widget:           { music: 'associates' },
  widget_sales:     { music: 'office' },
  widget_legal:     { music: 'office' },
  widget_exec:      { music: 'office' },
  widget_board:     { music: 'office' },

  office:           { music: 'office' },
  corner_office:    { music: 'partner' },
  linda_office:     { music: 'partner' },
  conference_room:  { music: 'office' },
  associates:       { music: 'associates', device: 'associates_speakers' },

  great_hall:       { court: 'silent' },
  courtroom:        { court: 'session', music: 'courtroom' },
  supreme_chambers: { music: 'partner' },
  district_court:   { court: 'session', music: 'courtroom' },
  judges_chambers:  { music: 'assembly', ambience: ['drill', 'buzz'] },

  lobby:            { music: 'apartment' },
  hallway:          { music: 'apartment' },
  apartment:        { music: 'apartment', device: 'apartment_speakers' },
  sidebar:          { music: 'sidebar', device: 'jukebox' },
  steakhouse:       { music: 'sidebar' },
  depot:            { music: 'bobby' },
  tailor:           { music: 'apartment' },
  barbershop:       { music: 'apartment' },
};
