import { countVotes, lastStep, voteStep } from '../js/data/agent-debate.js';

// A short-lived session in the existing hibernating socket attachments.
// Store the shared cursor on every member so the host can leave at any time.
// The next oldest participant inherits control. Ballots live only until tally.
function participants(room) {
  return [...room.conns.values()].filter(c => c.debate)
    .sort((a, b) => a.debate.order - b.debate.order);
}

function publish(fx, members) {
  const host = members[0];
  const voted = members.filter(c => c.debate.vote != null).length;
  for (const c of members) {
    const { step, result, vote } = c.debate;
    fx.unicast.push({ cid: c.cid, msg: {
      v: 1, t: 'debate', step, result, vote, voted, size: members.length,
      host: c === host, hostName: host.name,
    } });
  }
}

export function leaveDebate(room, fx, conn) {
  if (!conn.debate) return;
  delete conn.debate;
  publish(fx, participants(room));
}

export function debateMessage(room, fx, conn, msg) {
  if (msg.op === 'leave') {
    leaveDebate(room, fx, conn);
    return fx;
  }
  if (!conn.joined || conn.ended || conn.zone !== 'judges_chambers') {
    fx.unicast.push({ cid: conn.cid, msg: { v: 1, t: 'debate', error: 'Meet in the District Court’s Judge’s Chambers to join.' } });
    return fx;
  }
  const members = participants(room);
  const cursor = members[0]?.debate;
  if (msg.op === 'join' && !conn.debate) {
    conn.debate = {
      order: (members.at(-1)?.debate.order ?? 0) + 1, vote: null,
      step: cursor?.step ?? 0, result: cursor?.result ?? null,
    };
    members.push(conn);
  } else if (!conn.debate) {
    return fx;
  } else if (msg.step === cursor.step) {
    if (msg.op === 'vote' && cursor.step === voteStep) {
      conn.debate.vote = msg.choice;
    } else if (msg.op === 'next' && members[0] === conn) {
      const tally = cursor.step === voteStep;
      const result = tally ? countVotes(members.map(c => c.debate.vote)) : cursor.result;
      if (!tally || result) {
        const step = cursor.step === lastStep ? 0 : cursor.step + 1;
        for (const member of members) {
          Object.assign(member.debate, { step, result: step ? result : null, vote: null });
        }
      }
    }
  }
  publish(fx, members);
  return fx;
}
