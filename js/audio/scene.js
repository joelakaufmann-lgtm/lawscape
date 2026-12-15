import { AMBIENCE, PLAYABLE_TRACKS, SOUND_PROFILES, hasDevice, normalizeListening, validSelection } from '../data/soundtrack.js';

// Room choices belong to the listener, except at a host's apartment. Passing
// null explicitly means the resident has no stereo, even if the guest owns one.
export function resolveScene(zone, { phase, upgrades = [], listening, homeTrack } = {}) {
  const room = SOUND_PROFILES[zone] ?? {};
  const court = !!room.court;
  const quiet = court && (room.court !== 'session' || phase !== 'session');
  const choices = normalizeListening(listening, upgrades);
  let music = room.music;
  let source = 'room';
  if (zone === 'apartment' && homeTrack !== undefined) {
    if (validSelection(homeTrack)) {
      music = homeTrack;
      source = room.device;
    }
  } else if (room.device && hasDevice(upgrades, room.device)) {
    music = choices[room.device];
    source = room.device;
  }
  if (quiet) music = null;
  // Headphones replace the score, never the room's effects or ambience.
  const headphonesPaused = court && choices.headphones !== 'off';
  if (!headphonesPaused && choices.headphones !== 'off') {
    music = choices.headphones;
    source = 'headphones';
  }
  return {
    source, court, quiet, headphonesPaused,
    // A personal hello at recess never enables the room's other sound effects.
    justiceGreetings: phase === 'recess' && (zone === 'courtroom' || zone === 'supreme_chambers'),
    music: PLAYABLE_TRACKS.includes(music) ? music : null,
    ambience: quiet ? [] : (room.ambience || []).filter(id => AMBIENCE[id] && !AMBIENCE[id].planned),
    effects: quiet ? 'none' : room.effects || 'all',
  };
}
