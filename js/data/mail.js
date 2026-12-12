import { practicePack } from './practice-packs.js';
import { SCENARIOS } from './ethics.js';
import { CANADA_SCENARIOS } from './canada.js';

// Every graded scenario BarMail can serve, across all practice packs.
export const ALL_MAIL_SCENARIOS = [...SCENARIOS, ...CANADA_SCENARIOS];

// BarMail runs on the office computer, the Work Phone anywhere, or an open desk
// on the Associates' Floor once the player has claimed one. In the online firm
// the main office has no computer: the inbox opens at a claimed desk, and the
// Work Phone shows it read-only.
export function canAccessBarMail(player, seatedAtDesk = false, online = false) {
  const atDesk = player.zone === 'associates' && seatedAtDesk;
  if (online) return atDesk || player.upgrades.includes('work_phone');
  return player.zone === 'office' || player.upgrades.includes('work_phone') || atDesk;
}
// Answering questions, writing and opening chambers mail: online, only a
// claimed Associates' Floor desk will do.
export function canWorkBarMail(player, seatedAtDesk = false, online = false) {
  if (online) return player.zone === 'associates' && seatedAtDesk;
  return canAccessBarMail(player, seatedAtDesk, false);
}
export function scenarioMatchesPack(scenario, pack) {
  const { sourceType } = practicePack(pack);
  return !scenario.studyOnly && (!sourceType || scenario.sourceType === sourceType);
}

// These released MPRE emails cover different subjects. The ordinary MPRE
// bank begins at level 2, so offer this short set before tier filtering.
const INTRO_IDS = ['mpre_unrepresented_parent', 'mpre_extra_19_changing_sides_on_the_same_contract', 'mpre_toxic_waste'];
export function inMpreIntro(player) {
  return player.mpreIntro && player.practicePack === 'mixed' && player.casesDone < INTRO_IDS.length;
}

export function practiceInbox(player, scenarios) {
  const difficulty = player.casesDone < 5 ? 1 : player.casesDone < 12 ? 2 : 3;
  const seen = new Set(player.seen);
  if (inMpreIntro(player)) {
    const eligible = INTRO_IDS.map(id => scenarios.find(s => s.id === id)).filter(Boolean);
    const unread = eligible.filter(s => !seen.has(s.id));
    if (unread.length) return { eligible, unread, difficulty, intro: true, levelLabel: 'Mixed MPRE' };
  }
  const pack = practicePack(player.practicePack);
  const pool = scenarios.filter(s => !s.studyOnly && (!pack.sourceType || s.sourceType === pack.sourceType));
  const tier = pool.filter(s => s.difficulty === difficulty);
  // Progress is global. Offer earlier unseen mail before a repeat round,
  // including when an attorney switches jurisdictions at the top level.
  const earlier = tier.length && tier.every(s => seen.has(s.id))
    ? pool.filter(s => s.difficulty < difficulty) : [];
  const catchUp = earlier.some(s => !seen.has(s.id));
  const eligible = catchUp ? earlier : tier.length ? tier : pool;
  const unread = eligible.filter(s => !seen.has(s.id));
  // Alternate available sources after filtering out read and off-level mail.
  if (pack.id === 'mixed') {
    const groups = new Map();
    for (const item of unread) {
      if (!groups.has(item.sourceType)) groups.set(item.sourceType, []);
      groups.get(item.sourceType).push(item);
    }
    // Put recently answered packs last so the first subject also rotates
    // after each reply, across level changes and reloads.
    const sourceById = new Map(pool.map(q => [q.id, q.sourceType]));
    for (const id of seen) {
      const type = sourceById.get(id);
      const group = groups.get(type);
      if (!group) continue;
      groups.delete(type);
      groups.set(type, group);
    }
    unread.length = 0;
    for (let i = 0; groups.size; i++) {
      for (const [type, group] of groups) {
        unread.push(group[i]);
        if (i + 1 === group.length) groups.delete(type);
      }
    }
  }
  return { eligible, unread, difficulty, levelLabel: catchUp ? 'Earlier levels' : tier.length ? `Level ${difficulty}` : 'All levels' };
}
export function billableMessageOpen({ inGame, visible, mailOpen, messageOpen }) {
  return inGame && visible && mailOpen && messageOpen;
}
