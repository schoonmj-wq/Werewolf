export function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function genCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

export function genId() {
  return Math.random().toString(36).slice(2, 10)
}

export const ROLE_META = {
  werewolf:     { name: 'Werewolf',     team: 'werewolf', emoji: '🐺', desc: 'Find your fellow wolves. Stay hidden.',                    count: 2 },
  minion:       { name: 'Minion',       team: 'werewolf', emoji: '🦹', desc: 'You serve the wolves. Help them survive.',                  count: 1 },
  mason:        { name: 'Mason',        team: 'village',  emoji: '🧱', desc: 'A secret brotherhood. Trust each other.',                   count: 2 },
  seer:         { name: 'Seer',         team: 'village',  emoji: '🔮', desc: 'Peer into another\'s soul — or the center.',                count: 1 },
  robber:       { name: 'Robber',       team: 'village',  emoji: '🦝', desc: 'Steal a role. Become someone new.',                         count: 1 },
  troublemaker: { name: 'Troublemaker', team: 'village',  emoji: '😈', desc: 'Swap two others\' cards. Chaos ensues.',                    count: 1 },
  drunk:        { name: 'Drunk',        team: 'village',  emoji: '🍺', desc: 'You grabbed a center card blindly. Who are you now?',       count: 1 },
  insomniac:    { name: 'Insomniac',    team: 'village',  emoji: '🦉', desc: 'Can\'t sleep. Check your card at dawn.',                    count: 1 },
  villager:     { name: 'Villager',     team: 'village',  emoji: '🏡', desc: 'No powers. Just instincts.',                                count: 3 },
}

export const NIGHT_ORDER = ['werewolf', 'minion', 'mason', 'seer', 'robber', 'troublemaker', 'drunk', 'insomniac']

const CENTER_NAMES = ['Center Left', 'Center Middle', 'Center Right']

export const RECOMMENDED_DECKS = {
  3:  ['werewolf','werewolf','seer','robber','villager','villager'],
  4:  ['werewolf','werewolf','seer','robber','troublemaker','villager','villager'],
  5:  ['werewolf','werewolf','seer','robber','troublemaker','insomniac','villager','villager'],
  6:  ['werewolf','werewolf','minion','seer','robber','troublemaker','insomniac','villager','villager'],
  7:  ['werewolf','werewolf','minion','mason','mason','seer','robber','troublemaker','insomniac','villager'],
  8:  ['werewolf','werewolf','minion','mason','mason','seer','robber','troublemaker','drunk','insomniac','villager'],
  9:  ['werewolf','werewolf','minion','mason','mason','seer','robber','troublemaker','drunk','insomniac','villager','villager'],
  10: ['werewolf','werewolf','minion','mason','mason','seer','robber','troublemaker','drunk','insomniac','villager','villager','villager'],
}

export function resolveNight(players, deck) {
  const startRoles = {}
  const current = {}
  const narratives = {}
  players.forEach((p, i) => {
    startRoles[p.id] = deck[i]
    current[p.id] = deck[i]
    narratives[p.id] = []
  })
  const centerCurrent = [deck[players.length], deck[players.length + 1], deck[players.length + 2]]
  const pName = (id) => players.find(p => p.id === id)?.name ?? '?'
  const nightLog = [] // { role, emoji, text } — full game recap in order

  for (const role of NIGHT_ORDER) {
    const acting = players.filter(p => startRoles[p.id] === role)
    if (!acting.length) continue
    const emoji = ROLE_META[role].emoji
    const roleName = ROLE_META[role].name

    if (role === 'werewolf') {
      const wIds = acting.map(p => p.id)
      const wNames = wIds.map(pName).join(' & ')
      if (wIds.length >= 2) {
        wIds.forEach(id => {
          const others = wIds.filter(x => x !== id).map(pName).join(' & ')
          narratives[id].push(`You opened your eyes and recognized ${others} — your fellow Werewolf${wIds.length > 2 ? 's' : ''}. You are not alone.`)
        })
        nightLog.push({ role, emoji, text: `${wNames} woke up and recognized each other as Werewolves.` })
      } else {
        const idx = Math.floor(Math.random() * 3)
        const seen = ROLE_META[centerCurrent[idx]]?.name ?? centerCurrent[idx]
        narratives[wIds[0]].push(`You are the only Werewolf. You peeked at the ${CENTER_NAMES[idx]} and saw: ${seen}.`)
        nightLog.push({ role, emoji, text: `${wNames} was the lone Werewolf and peeked at ${CENTER_NAMES[idx]}, seeing: ${seen}.` })
      }
    }

    if (role === 'minion') {
      const mid = acting[0].id
      const wNames = players.filter(p => startRoles[p.id] === 'werewolf').map(p => p.name)
      if (wNames.length > 0) {
        narratives[mid].push(`You are the Minion. The Werewolf team: ${wNames.join(' & ')}. They don't know you exist. Keep them alive.`)
        nightLog.push({ role, emoji, text: `${pName(mid)} (Minion) woke up and saw the Werewolves: ${wNames.join(' & ')}.` })
      } else {
        narratives[mid].push(`You are the Minion — but all Werewolf cards are in the center. Make sure any non-Minion player dies to win.`)
        nightLog.push({ role, emoji, text: `${pName(mid)} (Minion) woke up — but all Werewolf cards were in the center.` })
      }
    }

    if (role === 'mason') {
      const mIds = acting.map(p => p.id)
      if (mIds.length >= 2) {
        mIds.forEach(id => {
          const others = mIds.filter(x => x !== id).map(pName).join(' & ')
          narratives[id].push(`You are a Mason. You and ${others} locked eyes in the dark — you are both on the village team.`)
        })
        nightLog.push({ role, emoji, text: `${mIds.map(pName).join(' & ')} woke up and recognized each other as Masons.` })
      } else {
        narratives[acting[0].id].push(`You are a Mason, but no other Mason woke up. The other Mason card is in the center.`)
        nightLog.push({ role, emoji, text: `${pName(acting[0].id)} (Mason) woke up alone — the other Mason card is in the center.` })
      }
    }

    if (role === 'seer') {
      const sid = acting[0].id
      const others = players.filter(p => p.id !== sid)
      if (others.length > 0 && Math.random() < 0.5) {
        const target = others[Math.floor(Math.random() * others.length)]
        const seen = ROLE_META[current[target.id]]?.name ?? current[target.id]
        narratives[sid].push(`You are the Seer. You peeked at ${target.name}'s card and saw: ${seen}.`)
        nightLog.push({ role, emoji, text: `${pName(sid)} (Seer) peeked at ${target.name}'s card and saw: ${seen}.` })
      } else {
        const idxs = shuffle([0, 1, 2]).slice(0, 2)
        const a = ROLE_META[centerCurrent[idxs[0]]]?.name ?? centerCurrent[idxs[0]]
        const b = ROLE_META[centerCurrent[idxs[1]]]?.name ?? centerCurrent[idxs[1]]
        narratives[sid].push(`You are the Seer. You peeked at two center cards — ${CENTER_NAMES[idxs[0]]}: ${a}, and ${CENTER_NAMES[idxs[1]]}: ${b}.`)
        nightLog.push({ role, emoji, text: `${pName(sid)} (Seer) peeked at two center cards — ${CENTER_NAMES[idxs[0]]}: ${a}, ${CENTER_NAMES[idxs[1]]}: ${b}.` })
      }
    }

    if (role === 'robber') {
      const rid = acting[0].id
      const others = players.filter(p => p.id !== rid)
      const target = others[Math.floor(Math.random() * others.length)]
      const stolen = current[target.id]
      const myOld = current[rid]
      current[rid] = stolen
      current[target.id] = myOld
      narratives[rid].push(`You are the Robber. You swapped your card with ${target.name}'s and looked at your new card. You are now the ${ROLE_META[stolen]?.name ?? stolen}. ${target.name} has your old card — they don't know it.`)
      nightLog.push({ role, emoji, text: `${pName(rid)} (Robber) swapped cards with ${target.name}. ${pName(rid)} is now the ${ROLE_META[stolen]?.name}, ${target.name} now has ${ROLE_META[myOld]?.name}.` })
    }

    if (role === 'troublemaker') {
      const tid = acting[0].id
      const others = shuffle(players.filter(p => p.id !== tid))
      if (others.length >= 2) {
        const [a, b] = others
        const tmp = current[a.id]; current[a.id] = current[b.id]; current[b.id] = tmp
        narratives[tid].push(`You are the Troublemaker. You quietly swapped ${a.name}'s and ${b.name}'s cards while they slept. Neither of them knows their role changed.`)
        nightLog.push({ role, emoji, text: `${pName(tid)} (Troublemaker) swapped ${a.name}'s and ${b.name}'s cards. Neither knows.` })
      } else {
        narratives[tid].push(`You are the Troublemaker, but there weren't enough other players to swap. You did nothing.`)
        nightLog.push({ role, emoji, text: `${pName(tid)} (Troublemaker) had no one to swap. Did nothing.` })
      }
    }

    if (role === 'drunk') {
      const did = acting[0].id
      const idx = Math.floor(Math.random() * 3)
      const myOld = current[did]
      current[did] = centerCurrent[idx]
      centerCurrent[idx] = myOld
      narratives[did].push(`You are the Drunk. You stumbled over and swapped your card with the ${CENTER_NAMES[idx]}. You have absolutely no idea what you are now — that card is gone.`)
      nightLog.push({ role, emoji, text: `${pName(did)} (Drunk) blindly swapped their card with ${CENTER_NAMES[idx]}. They are now the ${ROLE_META[current[did]]?.name} and don't know it.` })
    }

    if (role === 'insomniac') {
      const iid = acting[0].id
      const nowRole = ROLE_META[current[iid]]?.name ?? current[iid]
      const changed = current[iid] !== startRoles[iid]
      narratives[iid].push(
        changed
          ? `You are the Insomniac. You checked your card at dawn — it changed! You are now the ${nowRole}.`
          : `You are the Insomniac. You checked your card at dawn — still the same. You're the ${nowRole}.`
      )
      nightLog.push({ role, emoji, text: changed
        ? `${pName(iid)} (Insomniac) checked their card at dawn — it had changed to ${nowRole}.`
        : `${pName(iid)} (Insomniac) checked their card at dawn — it was unchanged (${nowRole}).`
      })
    }
  }

  players.filter(p => startRoles[p.id] === 'villager').forEach(p => {
    narratives[p.id].push(`You are a Villager. You slept soundly through the night and saw nothing. Your instincts are your only weapon.`)
  })

  return { narratives, finalRoles: current, startRoles, centerFinal: centerCurrent, nightLog }
}

export function resolveVote(players, finalRoles, votes) {
  const counts = {}
  players.forEach(p => counts[p.id] = 0)
  Object.values(votes).forEach(tid => { if (counts[tid] !== undefined) counts[tid]++ })
  const max = Math.max(...Object.values(counts))
  const killed = players.filter(p => counts[p.id] === max && max > 0)
  const werewolvesInGame = players.some(p => finalRoles[p.id] === 'werewolf')
  const killedWolves = killed.filter(p => finalRoles[p.id] === 'werewolf')

  let winner, reason
  if (!werewolvesInGame) {
    if (killed.length === 0) {
      winner = 'village'; reason = 'No Werewolves were in the game and no one died. The village is safe!'
    } else {
      winner = 'werewolf'; reason = `No Werewolves were in the game, but ${killed.map(p => p.name).join(' & ')} died anyway. Werewolf team wins!`
    }
  } else if (killedWolves.length > 0) {
    winner = 'village'
    reason = `${killedWolves.map(p => p.name).join(' & ')} ${killedWolves.length > 1 ? 'were Werewolves' : 'was a Werewolf'}. The village wins!`
  } else {
    winner = 'werewolf'
    reason = killed.length
      ? `${killed.map(p => p.name).join(' & ')} died, but ${killed.length > 1 ? 'they were' : 'they were'} not a Werewolf. The wolves survive!`
      : 'No one was killed. The Werewolves live on!'
  }

  return { winner, reason, killedIds: killed.map(p => p.id), voteCounts: counts }
}
