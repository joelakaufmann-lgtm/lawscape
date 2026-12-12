import { SCENARIOS } from './ethics.js';
import { CANADA_SCENARIOS } from './canada.js';

// Every scenario BarMail can serve, across all practice packs.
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
  if (pack === 'canada') return scenario.sourceType === 'canada-style';
  if (pack === 'ca') return scenario.sourceType === 'california-style';
  if (pack === 'ny') return scenario.sourceType === 'new-york-style';
  if (pack === 'sqe') return scenario.sourceType === 'sqe-style';
  if (pack === 'mpre') return scenario.sourceType === 'mpre-style';
  if (pack === 'juris') return scenario.sourceType === 'lawscape';
  return true;
}
export function practiceInbox(player, scenarios) {
  const difficulty = player.casesDone < 5 ? 1 : player.casesDone < 12 ? 2 : 3;
  const pool = scenarios.filter((scenario) => scenarioMatchesPack(scenario, player.practicePack));
  const tier = pool.filter((scenario) => scenario.difficulty === difficulty);
  const eligible = tier.length ? tier : pool;
  const unread = eligible.filter((scenario) => !player.seen.includes(scenario.id));
  // Alternate available sources after filtering out read and off-level mail.
  if (player.practicePack === 'mixed') {
    const groups = new Map();
    for (const item of unread) {
      if (!groups.has(item.sourceType)) groups.set(item.sourceType, []);
      groups.get(item.sourceType).push(item);
    }
    unread.length = 0;
    for (let i = 0; groups.size; i++) {
      for (const [type, group] of groups) {
        unread.push(group[i]);
        if (i + 1 === group.length) groups.delete(type);
      }
    }
  }
  return { eligible, unread, difficulty, levelLabel: tier.length ? `Level ${difficulty}` : 'All levels' };
}
export function billableMessageOpen({ inGame, visible, mailOpen, messageOpen }) {
  return inGame && visible && mailOpen && messageOpen;
}
