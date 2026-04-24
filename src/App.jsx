import { useState, useEffect, useRef } from 'react'
import { loadRoom, saveRoom } from './supabase.js'
import { shuffle, genCode, genId, ROLE_META, NIGHT_ORDER, RECOMMENDED_DECKS, resolveNight, resolveVote } from './game.js'

// ─── QR Code ─────────────────────────────────────────────────────────────────

function QRCode({ value, size = 130 }) {
  const url = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(value)}&bgcolor=ffffff&color=000000&margin=4`
  return (
    <div style={{ background: 'white', borderRadius: 8, padding: 8, display: 'inline-block' }}>
      <img src={url} alt="QR Code" width={size} height={size} style={{ display: 'block' }} />
    </div>
  )
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700;900&family=Crimson+Pro:ital,wght@0,300;0,400;0,600;1,300;1,400&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
:root{
  --bg:#0c0a0f;--surface:#17121e;--surface2:#1f1829;
  --border:rgba(190,150,70,0.2);--border-hi:rgba(190,150,70,0.5);
  --gold:#c8a84a;--gold-dim:#6e5a28;--red:#bf3b2b;
  --text:#e4dac6;--muted:#7d7260;--green:#5a9e6a;
}
body{background:var(--bg);color:var(--text);font-family:'Crimson Pro',Georgia,serif;min-height:100dvh;}
.app{max-width:460px;margin:0 auto;padding:18px 16px 56px;min-height:100dvh;position:relative;}
.app-bg{position:fixed;inset:0;z-index:-1;
  background:
    radial-gradient(ellipse 70% 50% at 15% 5%,rgba(130,60,10,.12) 0%,transparent 60%),
    radial-gradient(ellipse 60% 70% at 85% 95%,rgba(50,20,90,.18) 0%,transparent 60%),
    var(--bg);}
.logo{text-align:center;margin-bottom:24px;}
.logo h1{font-family:'Cinzel',serif;font-size:2rem;font-weight:900;color:var(--gold);letter-spacing:.05em;line-height:1.1;}
.logo p{color:var(--muted);font-style:italic;font-size:.95rem;margin-top:4px;}
.card{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:18px;margin-bottom:12px;}
.sect{font-family:'Cinzel',serif;font-size:.6rem;letter-spacing:.18em;color:var(--muted);text-transform:uppercase;margin-bottom:8px;}
.btn{display:block;width:100%;padding:13px 16px;border:none;border-radius:8px;cursor:pointer;
  font-family:'Cinzel',serif;font-size:.82rem;font-weight:600;letter-spacing:.1em;text-transform:uppercase;transition:all .18s;}
.btn+.btn{margin-top:8px;}
.btn-gold{background:linear-gradient(135deg,#c8a84a,#9a7830);color:#0c0a0f;}
.btn-gold:hover:not(:disabled){filter:brightness(1.15);transform:translateY(-1px);}
.btn-ghost{background:transparent;color:var(--gold);border:1px solid var(--gold-dim);}
.btn-ghost:hover:not(:disabled){background:rgba(200,168,74,.08);border-color:var(--gold);}
.btn-red{background:linear-gradient(135deg,#bf3b2b,#8a2820);color:#fff;}
.btn-red:hover:not(:disabled){filter:brightness(1.15);transform:translateY(-1px);}
.btn:disabled{opacity:.38;cursor:not-allowed;transform:none!important;}
input[type=text]{width:100%;padding:12px 14px;background:var(--surface2);border:1px solid var(--border);border-radius:8px;
  color:var(--text);font-family:'Cinzel',serif;font-size:1.4rem;letter-spacing:.25em;text-align:center;
  text-transform:uppercase;outline:none;margin-bottom:8px;}
input[type=text]:focus{border-color:var(--gold);}
input.name-input{font-size:1rem;letter-spacing:.05em;text-align:left;text-transform:none;}
.room-code{font-family:'Cinzel',serif;font-size:2.8rem;font-weight:700;color:var(--gold);letter-spacing:.35em;
  text-align:center;padding:16px;background:var(--surface2);border:1px solid var(--gold-dim);border-radius:8px;}
.player-row{display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--surface2);
  border:1px solid var(--border);border-radius:7px;margin-bottom:6px;font-size:.95rem;}
.player-num{font-family:'Cinzel',serif;font-size:.65rem;color:var(--gold);min-width:18px;}
.player-host{margin-left:auto;font-family:'Cinzel',serif;font-size:.6rem;color:var(--gold);opacity:.7;}
.role-chip{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:20px;font-size:.75rem;border:1px solid;}
.role-chip.village{background:rgba(90,158,106,.12);border-color:rgba(90,158,106,.35);color:#7bc98a;}
.role-chip.werewolf{background:rgba(191,59,43,.12);border-color:rgba(191,59,43,.35);color:#e07070;}
.role-reveal{text-align:center;padding:32px 20px 24px;background:var(--surface);border:1px solid var(--border-hi);border-radius:14px;margin-bottom:16px;}
.role-emoji{font-size:4.5rem;display:block;margin-bottom:10px;animation:float 3s ease-in-out infinite;}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
.role-name-big{font-family:'Cinzel',serif;font-size:1.7rem;font-weight:700;color:var(--gold);margin-bottom:6px;}
.role-desc{color:var(--muted);font-style:italic;font-size:.95rem;}
.night-line{font-size:1rem;line-height:1.75;padding:12px 14px;background:var(--surface2);
  border-left:3px solid var(--gold-dim);border-radius:0 7px 7px 0;margin-bottom:10px;}
.vote-option{display:flex;align-items:center;justify-content:space-between;padding:13px 14px;
  background:var(--surface2);border:1px solid var(--border);border-radius:8px;margin-bottom:7px;
  cursor:pointer;transition:all .15s;user-select:none;}
.vote-option:hover{border-color:var(--gold);background:rgba(200,168,74,.06);}
.vote-option.selected{border-color:var(--gold);background:rgba(200,168,74,.13);}
.result-banner{text-align:center;padding:22px 16px;border-radius:12px;margin-bottom:16px;}
.result-banner.village{background:rgba(90,158,106,.12);border:1px solid rgba(90,158,106,.35);}
.result-banner.werewolf{background:rgba(191,59,43,.12);border:1px solid rgba(191,59,43,.35);}
.result-banner h2{font-family:'Cinzel',serif;font-size:1.5rem;margin-bottom:6px;}
.result-banner.village h2{color:#7bc98a;}
.result-banner.werewolf h2{color:#e07070;}
.result-banner p{font-size:1rem;line-height:1.5;}
.reveal-row{display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--surface2);
  border:1px solid var(--border);border-radius:8px;margin-bottom:6px;font-size:.9rem;}
.reveal-row.killed{border-color:rgba(191,59,43,.5);background:rgba(191,59,43,.08);}
.vote-tally{margin-left:auto;font-family:'Cinzel',serif;font-size:.7rem;color:var(--muted);}
.spinner{width:30px;height:30px;border:3px solid var(--border);border-top-color:var(--gold);
  border-radius:50%;animation:spin .8s linear infinite;margin:24px auto;}
@keyframes spin{to{transform:rotate(360deg)}}
.moon{font-size:2.8rem;text-align:center;display:block;margin:12px 0;animation:float 3s ease-in-out infinite;}
.center{text-align:center;}
.muted{color:var(--muted);font-size:.85rem;}
.tab-row{display:flex;gap:8px;margin-bottom:16px;}
.tab{flex:1;padding:9px;text-align:center;background:var(--surface2);border:1px solid var(--border);
  border-radius:7px;cursor:pointer;font-family:'Cinzel',serif;font-size:.7rem;letter-spacing:.05em;
  transition:all .15s;color:var(--muted);}
.tab.active{background:rgba(200,168,74,.1);border-color:var(--gold);color:var(--gold);}
.pulse{display:inline-block;width:7px;height:7px;border-radius:50%;background:#5a9e6a;animation:pulse 1.5s ease-in-out infinite;}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}
.role-grid{display:grid;grid-template-columns:1fr 1fr;gap:7px;}
.role-toggle{display:flex;align-items:center;gap:7px;padding:9px 10px;background:var(--surface2);
  border:1px solid var(--border);border-radius:7px;font-size:.83rem;}
.role-toggle.on{border-color:var(--gold-dim);background:rgba(200,168,74,.07);}
.role-toggle .rctl{margin-left:auto;display:flex;align-items:center;gap:4px;font-family:'Cinzel',serif;font-size:.65rem;color:var(--gold);}
.rctl button{background:none;border:none;cursor:pointer;font-size:1rem;padding:0 2px;color:inherit;line-height:1;}
.rctl button:disabled{opacity:.3;cursor:not-allowed;}
.warn{color:#e07070;font-size:.82rem;margin-top:6px;}
.vote-log-row{display:flex;justify-content:space-between;padding:5px 0;font-size:.88rem;border-bottom:1px solid var(--border);}
.err-box{background:rgba(191,59,43,.1);border:1px solid rgba(191,59,43,.3);border-radius:8px;padding:10px 12px;color:#e07070;font-size:.88rem;margin-bottom:8px;}
`

// ─── App ──────────────────────────────────────────────────────────────────────

export default function App() {
  const [screen, setScreen] = useState('home')
  const [roomCode, setRoomCode] = useState('')
  const [room, setRoom] = useState(null)
  const [myId, setMyId] = useState('')
  const [myName, setMyName] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [joinName, setJoinName] = useState('')
  const [joinError, setJoinError] = useState('')
  const [homeTab, setHomeTab] = useState('host')
  const [voteTarget, setVoteTarget] = useState(null)
  const [voteSubmitted, setVoteSubmitted] = useState(false)
  const [nightRevealed, setNightRevealed] = useState(false)
  const pollRef = useRef(null)

  function startPolling(code) {
    if (pollRef.current) clearInterval(pollRef.current)
    pollRef.current = setInterval(async () => {
      const r = await loadRoom(code)
      if (!r) return
      setRoom(r)
      if (r.phase === 'night') setScreen(s => (s === 'host-lobby' || s === 'player-wait') ? 'night' : s)
      if (r.phase === 'vote') setScreen(s => (s === 'night' || s === 'player-wait') ? 'vote' : s)
      if (r.phase === 'results') { setScreen('results'); clearInterval(pollRef.current) }
    }, 2500)
  }

  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current) }, [])

  async function handleCreateRoom() {
    if (!myName.trim()) return
    const id = genId(), code = genCode()
    const newRoom = { code, phase: 'lobby', players: [{ id, name: myName.trim(), isHost: true }], deck: [], nightData: null, votes: {}, result: null }
    await saveRoom(code, newRoom)
    setMyId(id); setRoomCode(code); setRoom(newRoom)
    setScreen('host-lobby'); startPolling(code)
  }

  async function handleJoin() {
    setJoinError('')
    const code = joinCode.trim().toUpperCase()
    if (code.length !== 4) { setJoinError('Enter a 4-character room code.'); return }
    if (!joinName.trim()) { setJoinError('Enter your name.'); return }
    const r = await loadRoom(code)
    if (!r) { setJoinError('Room not found. Double-check the code.'); return }
    if (r.phase !== 'lobby') { setJoinError('That game has already started.'); return }
    if (r.players.length >= 10) { setJoinError('Room is full (max 10 players).'); return }
    const id = genId()
    const updated = { ...r, players: [...r.players, { id, name: joinName.trim(), isHost: false }] }
    await saveRoom(code, updated)
    setMyId(id); setMyName(joinName.trim()); setRoomCode(code); setRoom(updated)
    setScreen('player-wait'); startPolling(code)
  }

  async function handleStartGame(deck) {
    const r = await loadRoom(roomCode)
    const shuffledDeck = shuffle(deck)
    const nightData = resolveNight(r.players, shuffledDeck)
    const updated = { ...r, phase: 'night', deck: shuffledDeck, nightData }
    await saveRoom(roomCode, updated)
    setRoom(updated); setScreen('night')
  }

  async function handleVote() {
    if (!voteTarget) return
    const r = await loadRoom(roomCode)
    const votes = { ...r.votes, [myId]: voteTarget }
    let updated = { ...r, votes }
    if (r.players.every(p => votes[p.id] !== undefined)) {
      const result = resolveVote(r.players, r.nightData.finalRoles, votes)
      updated = { ...updated, phase: 'results', result }
    }
    await saveRoom(roomCode, updated)
    setRoom(updated); setVoteSubmitted(true)
    if (updated.phase === 'results') { setScreen('results'); clearInterval(pollRef.current) }
  }

  function handleReset() {
    if (pollRef.current) clearInterval(pollRef.current)
    setScreen('home'); setRoom(null); setRoomCode(''); setMyId(''); setMyName('')
    setVoteTarget(null); setVoteSubmitted(false); setNightRevealed(false)
    setJoinCode(''); setJoinName(''); setJoinError('')
  }

  return (
    <>
      <style>{CSS}</style>
      <div className="app-bg" />
      <div className="app">
        {screen === 'home' &&
          <HomeScreen homeTab={homeTab} setHomeTab={setHomeTab}
            myName={myName} setMyName={setMyName}
            joinCode={joinCode} setJoinCode={setJoinCode}
            joinName={joinName} setJoinName={setJoinName}
            joinError={joinError} onCreateRoom={handleCreateRoom} onJoin={handleJoin} />}
        {screen === 'host-lobby' && room &&
          <HostLobby room={room} roomCode={roomCode} onStart={handleStartGame} onReset={handleReset} />}
        {screen === 'player-wait' && room &&
          <PlayerWait room={room} myId={myId} onReset={handleReset} />}
        {screen === 'night' && room &&
          <NightScreen room={room} myId={myId} revealed={nightRevealed}
            onReveal={() => setNightRevealed(true)} onContinue={() => setScreen('vote')} />}
        {screen === 'vote' && room &&
          <VoteScreen room={room} myId={myId}
            voteTarget={voteTarget} setVoteTarget={setVoteTarget}
            voteSubmitted={voteSubmitted} onVote={handleVote} />}
        {screen === 'results' && room &&
          <ResultsScreen room={room} myId={myId} onReset={handleReset} />}
      </div>
    </>
  )
}

// ─── Home ─────────────────────────────────────────────────────────────────────

function HomeScreen({ homeTab, setHomeTab, myName, setMyName, joinCode, setJoinCode, joinName, setJoinName, joinError, onCreateRoom, onJoin }) {
  return (
    <>
      <div className="logo">
        <h1>One Night<br />Werewolf</h1>
        <p>One night. One vote. Trust no one.</p>
      </div>
      <div className="tab-row">
        <div className={`tab ${homeTab === 'host' ? 'active' : ''}`} onClick={() => setHomeTab('host')}>Host a Game</div>
        <div className={`tab ${homeTab === 'join' ? 'active' : ''}`} onClick={() => setHomeTab('join')}>Join a Game</div>
      </div>
      {homeTab === 'host' && (
        <div className="card">
          <div className="sect">Your Name</div>
          <input type="text" className="name-input" placeholder="Enter your name"
            value={myName} onChange={e => setMyName(e.target.value)} maxLength={20} />
          <button className="btn btn-gold" onClick={onCreateRoom} disabled={!myName.trim()} style={{ marginTop: 10 }}>
            Create Room
          </button>
          <p className="muted" style={{ textAlign: 'center', marginTop: 10 }}>You'll pick roles once everyone joins.</p>
        </div>
      )}
      {homeTab === 'join' && (
        <div className="card">
          <div className="sect">Room Code</div>
          <input type="text" placeholder="XXXX" value={joinCode}
            onChange={e => setJoinCode(e.target.value.toUpperCase().slice(0, 4))} maxLength={4} />
          <div className="sect">Your Name</div>
          <input type="text" className="name-input" placeholder="Enter your name"
            value={joinName} onChange={e => setJoinName(e.target.value)} maxLength={20} />
          {joinError && <div className="err-box">{joinError}</div>}
          <button className="btn btn-gold" onClick={onJoin} disabled={!joinCode.trim() || !joinName.trim()} style={{ marginTop: 10 }}>
            Join Room
          </button>
        </div>
      )}
      <div className="card" style={{ marginTop: 4 }}>
        <div className="sect">How It Works</div>
        <p className="muted" style={{ lineHeight: 1.75, fontSize: '.9rem' }}>
          Host creates a room and shares the code or QR. Everyone joins on their own phone.
          The app handles the entire night automatically — each player gets a private summary of what happened to their role.
          Discuss, then vote simultaneously. Cards flip. A winner is declared.
        </p>
      </div>
    </>
  )
}

// ─── Host Lobby ───────────────────────────────────────────────────────────────

function HostLobby({ room, roomCode, onStart, onReset }) {
  const n = room.players.length
  const needed = n + 3

  function buildCountsFromRec(playerCount) {
    const rec = RECOMMENDED_DECKS[Math.min(Math.max(playerCount, 3), 10)] || RECOMMENDED_DECKS[5]
    const c = {}
    rec.forEach(r => { c[r] = (c[r] || 0) + 1 })
    return c
  }

  const [counts, setCounts] = useState(() => buildCountsFromRec(n))
  useEffect(() => { setCounts(buildCountsFromRec(n)) }, [n])

  const total = Object.values(counts).reduce((a, b) => a + b, 0)
  const valid = total === needed && n >= 3

  function adjust(role, delta) {
    setCounts(prev => {
      const next = { ...prev }
      const cur = next[role] || 0
      const max = ROLE_META[role].count
      const val = Math.max(0, Math.min(max, cur + delta))
      if (val === 0) delete next[role]; else next[role] = val
      return next
    })
  }

  function buildDeck() {
    const deck = []
    Object.entries(counts).forEach(([role, cnt]) => { for (let i = 0; i < cnt; i++) deck.push(role) })
    return deck
  }

  const joinUrl = window.location.href
  const [copied, setCopied] = useState(false)

  async function handleShare() {
    const shareData = {
      title: 'One Night Werewolf',
      text: `Join my One Night Werewolf game! Room code: ${roomCode}`,
      url: joinUrl,
    }
    if (navigator.share) {
      try { await navigator.share(shareData) } catch {}
    } else {
      await navigator.clipboard.writeText(joinUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    }
  }

  return (
    <>
      <div className="logo"><h1>Waiting Room</h1><p>Share the code or link below</p></div>

      <div className="card center">
        <div className="sect">Room Code</div>
        <div className="room-code">{roomCode}</div>
        <div style={{ margin: '16px 0 8px' }}><QRCode value={joinUrl} size={160} /></div>
        <p className="muted" style={{ marginBottom: 14 }}>Scan to join, or share the link</p>
        <button className="btn btn-gold" onClick={handleShare}>
          {copied ? '✓ Link Copied!' : '📲 Share Link / Text'}
        </button>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <div className="sect" style={{ margin: 0 }}>Players ({n})</div>
          <span className="pulse" />
        </div>
        {room.players.map((p, i) => (
          <div className="player-row" key={p.id}>
            <span className="player-num">{i + 1}</span>
            <span>{p.name}</span>
            {p.isHost && <span className="player-host">HOST</span>}
          </div>
        ))}
        {n < 3 && <p className="warn">Need at least 3 players to start.</p>}
      </div>

      <div className="card">
        <div className="sect">
          Deck — need {needed} cards &nbsp;·&nbsp;
          <span style={{ color: total === needed ? 'var(--green)' : 'var(--gold)' }}>{total} selected</span>
        </div>
        <div className="role-grid">
          {Object.entries(ROLE_META).map(([id, meta]) => {
            const cnt = counts[id] || 0
            return (
              <div key={id} className={`role-toggle ${cnt > 0 ? 'on' : ''}`}>
                <span>{meta.emoji}</span>
                <span>{meta.name}</span>
                <div className="rctl">
                  <button onClick={() => adjust(id, -1)} disabled={cnt === 0} style={{ color: 'var(--muted)' }}>−</button>
                  <span style={{ minWidth: 10, textAlign: 'center' }}>{cnt}</span>
                  <button onClick={() => adjust(id, 1)} disabled={cnt >= meta.count}>+</button>
                </div>
              </div>
            )
          })}
        </div>
        {!valid && n >= 3 && (
          <p className="warn" style={{ marginTop: 10 }}>
            {total < needed
              ? `Add ${needed - total} more card${needed - total > 1 ? 's' : ''}.`
              : `Remove ${total - needed} card${total - needed > 1 ? 's' : ''}.`}
          </p>
        )}
        <button className="btn btn-gold" style={{ marginTop: 14 }} disabled={!valid} onClick={() => onStart(buildDeck())}>
          Start the Night
        </button>
        <button className="btn btn-ghost" onClick={onReset}>Leave Room</button>
      </div>
    </>
  )
}

// ─── Player Wait ──────────────────────────────────────────────────────────────

function PlayerWait({ room, myId, onReset }) {
  return (
    <>
      <div className="logo"><h1>You're In!</h1></div>
      <div className="card center">
        <span className="moon">🌙</span>
        <p className="muted" style={{ marginBottom: 14 }}>Waiting for the host to start the game…</p>
        <div className="spinner" />
      </div>
      <div className="card">
        <div className="sect">Players ({room.players.length})</div>
        {room.players.map((p, i) => (
          <div className="player-row" key={p.id}>
            <span className="player-num">{i + 1}</span>
            <span style={p.id === myId ? { color: 'var(--gold)' } : {}}>{p.name}{p.id === myId ? ' (you)' : ''}</span>
            {p.isHost && <span className="player-host">HOST</span>}
          </div>
        ))}
      </div>
      <button className="btn btn-ghost" onClick={onReset}>Leave Room</button>
    </>
  )
}

// ─── Night Screen ─────────────────────────────────────────────────────────────

function NightScreen({ room, myId, revealed, onReveal, onContinue }) {
  const nd = room.nightData
  if (!nd) return null
  const startRole = nd.startRoles[myId]
  const meta = ROLE_META[startRole]
  const lines = nd.narratives[myId] || []
  const rolesInPlay = [...new Set(room.deck || [])].filter(r => NIGHT_ORDER.includes(r))

  if (!revealed) return (
    <>
      <div className="logo"><h1>The Night</h1><p>Your eyes open in the darkness</p></div>
      <div className="card center">
        <span className="moon">🌑</span>
        <p className="muted" style={{ marginBottom: 16, fontStyle: 'italic' }}>Make sure no one is looking at your screen.</p>
        <button className="btn btn-gold" onClick={onReveal}>Reveal My Role</button>
      </div>
    </>
  )

  return (
    <>
      <div className="logo"><h1>Your Night</h1></div>
      <div className="role-reveal">
        <span className="role-emoji">{meta?.emoji}</span>
        <div className="role-name-big">{meta?.name}</div>
        <div className="role-desc">{meta?.desc}</div>
        <div style={{ marginTop: 12 }}>
          <span className={`role-chip ${meta?.team}`}>
            {meta?.team === 'werewolf' ? '🐺 Werewolf Team' : '🏡 Village Team'}
          </span>
        </div>
      </div>
      <div className="card">
        <div className="sect">What happened while you slept</div>
        {lines.map((line, i) => <div className="night-line" key={i}>{line}</div>)}
      </div>
      {rolesInPlay.length > 0 && (
        <div className="card" style={{ background: 'rgba(200,168,74,.04)', border: '1px solid var(--gold-dim)' }}>
          <div className="sect">Night Order (roles in play)</div>
          <p className="muted" style={{ fontSize: '.82rem', lineHeight: 1.9 }}>
            {rolesInPlay.map(r => `${ROLE_META[r].emoji} ${ROLE_META[r].name}`).join(' → ')}
          </p>
        </div>
      )}
      <button className="btn btn-gold" onClick={onContinue}>I'm Ready to Vote →</button>
    </>
  )
}

// ─── Vote Screen ──────────────────────────────────────────────────────────────

function VoteScreen({ room, myId, voteTarget, setVoteTarget, voteSubmitted, onVote }) {
  const others = room.players.filter(p => p.id !== myId)
  const waiting = room.players.filter(p => !room.votes[p.id]).length

  if (voteSubmitted && room.phase !== 'results') return (
    <>
      <div className="logo"><h1>Vote Cast</h1></div>
      <div className="card center">
        <span className="moon">⏳</span>
        <p className="muted" style={{ marginBottom: 10 }}>
          Waiting for {waiting} more player{waiting !== 1 ? 's' : ''} to vote…
        </p>
        <div className="spinner" />
      </div>
    </>
  )

  return (
    <>
      <div className="logo"><h1>Cast Your Vote</h1><p>Who is the Werewolf?</p></div>
      <div className="card">
        <div className="sect">Vote to eliminate</div>
        {others.map(p => (
          <div key={p.id} className={`vote-option ${voteTarget === p.id ? 'selected' : ''}`}
            onClick={() => setVoteTarget(p.id)}>
            <span style={{ fontSize: '1rem' }}>{p.name}</span>
            {voteTarget === p.id && <span>✓</span>}
          </div>
        ))}
      </div>
      <button className="btn btn-red" disabled={!voteTarget} onClick={onVote}>Confirm Vote</button>
      <p className="muted" style={{ textAlign: 'center', marginTop: 8 }}>All votes reveal simultaneously. Ties eliminate all tied players.</p>
    </>
  )
}

// ─── Results Screen ───────────────────────────────────────────────────────────

function ResultsScreen({ room, myId, onReset }) {
  const { result, nightData, players } = room
  if (!result || !nightData) return null
  const { winner, reason, killedIds, voteCounts } = result

  return (
    <>
      <div className="logo"><h1>Dawn Breaks</h1></div>
      <div className={`result-banner ${winner}`}>
        <h2>{winner === 'village' ? '🏡 Village Wins!' : '🐺 Werewolves Win!'}</h2>
        <p>{reason}</p>
      </div>
      <div className="card">
        <div className="sect">Final Roles Revealed</div>
        {players.map(p => {
          const final = nightData.finalRoles[p.id]
          const start = nightData.startRoles[p.id]
          const meta = ROLE_META[final]
          const killed = killedIds.includes(p.id)
          const isMe = p.id === myId
          const votes = voteCounts[p.id] || 0
          return (
            <div key={p.id} className={`reveal-row ${killed ? 'killed' : ''}`}>
              <span style={{ fontSize: '1.2rem' }}>{meta?.emoji}</span>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={isMe ? { color: 'var(--gold)', fontWeight: 600 } : {}}>{p.name}{isMe ? ' (you)' : ''}</span>
                  {killed && <span style={{ fontSize: '.7rem', color: '#e07070' }}>☠ eliminated</span>}
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 3, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className={`role-chip ${meta?.team}`}>{meta?.name}</span>
                  {final !== start && (
                    <span style={{ fontSize: '.72rem', color: 'var(--muted)', fontStyle: 'italic' }}>
                      started as {ROLE_META[start]?.name}
                    </span>
                  )}
                </div>
              </div>
              <span className="vote-tally">{votes > 0 ? `${votes}v` : ''}</span>
            </div>
          )
        })}
      </div>
      <div className="card">
        <div className="sect">What Really Happened — Night Recap</div>
        {(nightData.nightLog || []).map((entry, i) => (
          <div key={i} style={{
            display: 'flex', gap: 10, padding: '10px 0',
            borderBottom: '1px solid var(--border)', alignItems: 'flex-start'
          }}>
            <span style={{ fontSize: '1.1rem', minWidth: 24, textAlign: 'center', marginTop: 1 }}>{entry.emoji}</span>
            <span style={{ fontSize: '.9rem', lineHeight: 1.6, color: 'var(--text)' }}>{entry.text}</span>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="sect">How Everyone Voted</div>
        {players.map(p => {
          const target = players.find(x => x.id === room.votes[p.id])
          return (
            <div key={p.id} className="vote-log-row">
              <span style={p.id === myId ? { color: 'var(--gold)' } : {}}>{p.name}</span>
              <span className="muted">voted → {target?.name ?? '?'}</span>
            </div>
          )
        })}
      </div>
      <button className="btn btn-gold" onClick={onReset} style={{ marginTop: 4 }}>Play Again</button>
    </>
  )
}
