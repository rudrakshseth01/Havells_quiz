// admin.jsx — Desktop admin dashboard

const Am = window.Motion.motion;
const AAP = window.Motion.AnimatePresence;
const { useState: adUseState, useEffect: adUseEffect } = React;

function LiveQR({ roomCode, size = 180 }) {
  const [src, setSrc] = adUseState('');

  adUseEffect(() => {
    let mounted = true;
    const mk = async () => {
      if (!window.QRCode || !window.QRCode.toDataURL) {
        setSrc('');
        return;
      }
      try {
        const url = `${location.origin}${location.pathname}?route=live&mode=player&room=${encodeURIComponent(roomCode || 'HVL247')}`;
        const dataUrl = await window.QRCode.toDataURL(url, { width: size, margin: 1 });
        if (mounted) setSrc(dataUrl);
      } catch (e) {
        if (mounted) setSrc('');
      }
    };
    mk();
    return () => { mounted = false; };
  }, [roomCode, size]);

  if (src) {
    return <img src={src} alt={`Join room ${roomCode}`} width={size} height={size} style={{ borderRadius: 8, display: 'block' }} />;
  }
  return <FakeQR roomCode={roomCode} size={size} />;
}

// QR code — drawn directly with SVG modules. Uses a deterministic pseudo-random
// pattern keyed off the room code (it's a mockup of a QR; the real impl would
// use the `qrcode` npm package server- or client-side).
function FakeQR({ roomCode, size = 180, fg = '#0A0B12', bg = '#fff' }) {
  const N = 25;
  // Hash room code → seed
  let seed = 0;
  for (const c of roomCode || 'ROOM') seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
  const rand = (i, j) => {
    let h = seed ^ (i * 374761393) ^ (j * 668265263);
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) % 100 < 48;
  };
  const cell = size / N;
  const isFinder = (i, j) => {
    const inBox = (ci, cj) => i >= ci && i < ci + 7 && j >= cj && j < cj + 7;
    return inBox(0, 0) || inBox(0, N - 7) || inBox(N - 7, 0);
  };
  const finderCell = (i, j) => {
    const local = (ci, cj) => {
      const li = i - ci, lj = j - cj;
      const ring = li === 0 || li === 6 || lj === 0 || lj === 6;
      const center = li >= 2 && li <= 4 && lj >= 2 && lj <= 4;
      return ring || center;
    };
    if (i < 7 && j < 7) return local(0, 0);
    if (i < 7 && j >= N - 7) return local(0, N - 7);
    if (i >= N - 7 && j < 7) return local(N - 7, 0);
    return false;
  };
  const cells = [];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const on = isFinder(i, j) ? finderCell(i, j) : rand(i, j);
      if (on) cells.push(<rect key={`${i}-${j}`} x={j * cell} y={i * cell} width={cell + 0.5} height={cell + 0.5} fill={fg} />);
    }
  }
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ borderRadius: 8, background: bg }}>
      <rect width={size} height={size} fill={bg} />
      {cells}
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────
// Admin: pre-game (waiting in lobby with QR + player list + emoji feed)
// ─────────────────────────────────────────────────────────────
function AdminLobby({ theme, roomCode, players, reactions, onStart, onSimulate }) {
  return (
    <div style={{
      height: '100%', padding: 28, color: theme.text,
      background: `radial-gradient(70% 60% at 90% 0%, ${theme.accent}1c, transparent 70%), ${theme.bg}`,
      display: 'grid', gridTemplateColumns: '1.1fr 1.4fr 1fr', gap: 22, position: 'relative', overflow: 'hidden',
    }}>
      {/* Floating reactions over admin */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 5 }}>
        <AAP>
          {reactions.map((r) => (
            <Am.div
              key={r.id}
              initial={{ opacity: 0, y: 0, scale: 0.4 }}
              animate={{ opacity: [0, 1, 1, 0], y: -360, scale: 1, x: [0, r.drift, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 4, ease: [0.2, 0.8, 0.3, 1] }}
              style={{
                position: 'absolute', left: `${r.x}%`, bottom: 60,
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '6px 12px 6px 6px', borderRadius: 999,
                background: `linear-gradient(135deg, ${r.accent || theme.accent}33, rgba(255,255,255,.05))`,
                border: `1px solid ${r.accent || theme.accent}66`,
                backdropFilter: 'blur(14px)',
                boxShadow: `0 8px 24px ${r.accent || theme.accent}33`,
              }}
            >
              <span style={{ fontSize: 22 }}>{r.emoji}</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#fff', whiteSpace: 'nowrap' }}>{r.name}</span>
            </Am.div>
          ))}
        </AAP>
      </div>

      {/* Left: Room/QR card */}
      <div style={{
        background: theme.panel, border: `1px solid ${theme.panelLine}`,
        borderRadius: 20, padding: 22, display: 'flex', flexDirection: 'column', gap: 14,
        backdropFilter: 'blur(20px)',
      }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.2em', color: theme.accent, textTransform: 'uppercase' }}>
            Room code
          </div>
          <div style={{
            fontFamily: '"JetBrains Mono", monospace', fontWeight: 700,
            fontSize: 44, letterSpacing: '.18em', color: theme.text,
            marginTop: 4, lineHeight: 1,
          }}>{roomCode}</div>
        </div>

        <div style={{
          margin: '6px auto', padding: 10, borderRadius: 14,
          background: '#fff', border: `1px solid ${theme.panelLine}`,
        }}>
          <LiveQR roomCode={roomCode} size={180} />
        </div>

        <div style={{ fontSize: 12, color: theme.dim, textAlign: 'center', lineHeight: 1.5 }}>
          Players scan QR or visit<br />
          <span style={{ color: theme.text, fontFamily: '"JetBrains Mono", monospace' }}>quiz.live/join/{roomCode}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
          <KPI theme={theme} label="Players" value={players.length} />
          <KPI theme={theme} label="Status" value="Waiting" tone="warn" />
        </div>
      </div>

      {/* Middle: Player list */}
      <div style={{
        background: theme.panel, border: `1px solid ${theme.panelLine}`,
        borderRadius: 20, padding: 22, display: 'flex', flexDirection: 'column', gap: 14,
        minHeight: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.2em', color: theme.dim, textTransform: 'uppercase' }}>
              Joined players
            </div>
            <div style={{ fontFamily: '"Space Grotesk", system-ui', fontSize: 22, fontWeight: 700, marginTop: 2 }}>
              {players.length} <span style={{ color: theme.dim, fontSize: 14, fontWeight: 500 }}>/ 100 max</span>
            </div>
          </div>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '4px 10px', borderRadius: 999,
            background: '#1ED76018', border: '1px solid #1ED76055',
          }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#1ED760', boxShadow: '0 0 8px #1ED760' }} />
            <span style={{ fontSize: 11, fontWeight: 700, color: '#1ED760', letterSpacing: '.08em' }}>LIVE</span>
          </div>
        </div>

        <div style={{
          flex: 1, overflowY: 'auto', minHeight: 0,
          display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, alignContent: 'flex-start',
        }}>
          <AAP>
            {players.map((p) => {
              const ch = CHARACTERS.find((c) => c.id === p.avatarId);
              return (
                <Am.div
                  key={p.id}
                  layout
                  initial={{ opacity: 0, scale: 0.7, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.7 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 22 }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 10px', borderRadius: 12,
                    background: 'rgba(255,255,255,.025)',
                    border: `1px solid ${theme.panelLine}`,
                  }}
                >
                  <AvatarChip ch={ch} size={34} glow={false} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{
                      fontSize: 12, fontWeight: 600, color: theme.text,
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>{p.name}</div>
                    <div style={{ fontSize: 10, color: theme.dim, marginTop: 1 }}>{ch?.name}</div>
                  </div>
                </Am.div>
              );
            })}
          </AAP>
          {players.length === 0 && (
            <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 30, color: theme.dim, fontSize: 13 }}>
              Waiting for the first player to join...
            </div>
          )}
        </div>
      </div>

      {/* Right: Controls */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minHeight: 0 }}>
        <div style={{
          background: theme.panel, border: `1px solid ${theme.panelLine}`,
          borderRadius: 20, padding: 20,
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.2em', color: theme.dim, textTransform: 'uppercase', marginBottom: 10 }}>
            Game controls
          </div>
          <Am.button
            whileTap={{ scale: 0.97 }}
            onClick={onStart}
            disabled={players.length === 0}
            style={{
              width: '100%', height: 56, borderRadius: 14, border: 0,
              background: players.length > 0
                ? `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`
                : 'rgba(255,255,255,.06)',
              color: players.length > 0 ? '#0A0B12' : theme.dim,
              fontSize: 15, fontWeight: 700, letterSpacing: '.04em',
              fontFamily: '"Space Grotesk", system-ui',
              cursor: players.length > 0 ? 'pointer' : 'default',
              boxShadow: players.length > 0 ? `0 12px 28px ${theme.accent}44` : 'none',
            }}
          >▶ Start Game</Am.button>
          <button
            onClick={onSimulate}
            style={{
              width: '100%', height: 36, marginTop: 8, borderRadius: 10,
              background: 'transparent', border: `1px solid ${theme.panelLine}`,
              color: theme.dim, fontSize: 12, fontWeight: 600, cursor: 'pointer',
            }}
          >+ Simulate a player joining</button>
        </div>

        <div style={{
          flex: 1, minHeight: 0,
          background: theme.panel, border: `1px solid ${theme.panelLine}`,
          borderRadius: 20, padding: 20, display: 'flex', flexDirection: 'column',
        }}>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.2em', color: theme.dim, textTransform: 'uppercase', marginBottom: 10 }}>
            Reaction stream
          </div>
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, minHeight: 0 }}>
            {reactions.slice(-8).reverse().map((r) => (
              <div key={r.id} style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '6px 10px', borderRadius: 10,
                background: 'rgba(255,255,255,.02)', border: `1px solid ${theme.panelLine}`,
                fontSize: 12,
              }}>
                <span style={{ fontSize: 18 }}>{r.emoji}</span>
                <span style={{ flex: 1, color: theme.text, fontWeight: 600 }}>{r.name}</span>
                <span style={{ color: theme.dim, fontFamily: '"JetBrains Mono", monospace', fontSize: 10 }}>now</span>
              </div>
            ))}
            {reactions.length === 0 && (
              <div style={{ fontSize: 11, color: theme.dim, padding: 14, textAlign: 'center' }}>
                Reactions will appear here as players tap emojis.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function KPI({ theme, label, value, tone }) {
  return (
    <div style={{
      padding: 10, borderRadius: 12,
      background: 'rgba(255,255,255,.025)', border: `1px solid ${theme.panelLine}`,
    }}>
      <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '.16em', color: theme.dim, textTransform: 'uppercase' }}>{label}</div>
      <div style={{
        fontFamily: '"Space Grotesk", system-ui', fontSize: 18, fontWeight: 700,
        color: tone === 'warn' ? '#FFB23F' : theme.text, marginTop: 2, lineHeight: 1.1,
      }}>{value}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Admin: in-game (live answer dashboard)
// ─────────────────────────────────────────────────────────────
function AdminGame({ theme, question, qIndex, qTotal, timeLeft, duration, players, answers, onNext, onEnd, isFinal }) {
  const totalAnswered = answers.filter((a) => a.questionId === question?.id).length;
  const optCounts = [0, 0, 0, 0];
  answers.filter((a) => a.questionId === question?.id).forEach((a) => optCounts[a.selectedOption]++);
  const colors = ['#FF4D6D', '#4D9DFF', '#FFB23F', '#1ED760'];
  const labels = ['A', 'B', 'C', 'D'];
  const pct = duration > 0 ? Math.max(0, timeLeft / duration) : 0;

  const ranked = [...players].sort((a, b) => b.score - a.score).slice(0, 5);

  return (
    <div style={{
      height: '100%', padding: 28, color: theme.text,
      background: `radial-gradient(70% 60% at 90% 0%, ${theme.accent}1c, transparent 70%), ${theme.bg}`,
      display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 22, gridTemplateRows: 'auto 1fr',
    }}>
      {/* Top bar spans both columns */}
      <div style={{
        gridColumn: '1 / -1',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
        padding: '14px 18px', borderRadius: 16,
        background: theme.panel, border: `1px solid ${theme.panelLine}`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{
            padding: '4px 10px', borderRadius: 6,
            background: '#FF4D6D22', border: '1px solid #FF4D6D88',
            fontSize: 10, fontWeight: 800, color: '#FF4D6D', letterSpacing: '.12em',
          }}>● LIVE</div>
          <div>
            <div style={{ fontSize: 10, color: theme.dim, fontWeight: 600, letterSpacing: '.16em', textTransform: 'uppercase' }}>
              Question {qIndex + 1} / {qTotal}
            </div>
            <div style={{ fontSize: 14, color: theme.text, fontWeight: 600, marginTop: 2, maxWidth: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {question?.text}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            width: 220, height: 6, borderRadius: 3, background: theme.panelLine, overflow: 'hidden',
          }}>
            <Am.div
              animate={{ width: `${pct * 100}%` }}
              transition={{ ease: 'linear', duration: 0.2 }}
              style={{ height: '100%', background: pct > 0.3 ? `linear-gradient(90deg, ${theme.accent}, ${theme.accent2})` : '#FF4D6D' }}
            />
          </div>
          <div style={{
            fontFamily: '"JetBrains Mono", monospace', fontSize: 22, fontWeight: 700,
            color: pct > 0.3 ? theme.text : '#FF4D6D', minWidth: 50, textAlign: 'right',
          }}>{Math.ceil(timeLeft)}s</div>
          <button
            onClick={isFinal ? onEnd : onNext}
            style={{
              height: 44, padding: '0 22px', borderRadius: 12, border: 0,
              background: 'rgba(255,255,255,.05)',
              color: theme.dim, fontSize: 12, fontWeight: 600, cursor: 'pointer',
              fontFamily: '"Space Grotesk", system-ui', letterSpacing: '.04em',
              border: `1px solid ${theme.panelLine}`,
            }}
          >{isFinal ? 'END GAME' : 'SKIP →'}</button>
        </div>
      </div>

      {/* Main: question display + lock-in progress (NO per-option counts — projector-safe) */}
      <div style={{
        background: theme.panel, border: `1px solid ${theme.panelLine}`,
        borderRadius: 20, padding: 28, display: 'flex', flexDirection: 'column', gap: 22,
      }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.2em', color: theme.dim, textTransform: 'uppercase' }}>
          On screen now
        </div>

        {/* Big question text — this is what the room reads */}
        <div style={{
          padding: '24px 22px', borderRadius: 16,
          background: 'rgba(255,255,255,.025)', border: `1px solid ${theme.panelLine}`,
        }}>
          <h2 style={{
            fontFamily: '"Space Grotesk", system-i', fontWeight: 600,
            fontSize: 26, lineHeight: 1.25, color: theme.text, margin: 0,
            letterSpacing: '-.01em', textWrap: 'pretty',
          }}>{question?.text}</h2>
        </div>

        {/* Answer options — labels + text only, NO counts (projector-safe) */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {question?.options.map((opt, i) => (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '12px 14px', borderRadius: 12,
              background: 'rgba(255,255,255,.025)', border: `1px solid ${theme.panelLine}`,
            }}>
              <div style={{
                width: 30, height: 30, borderRadius: 9, background: colors[i],
                color: '#0A0B12', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 800, fontSize: 13, flexShrink: 0,
                boxShadow: `0 0 14px ${colors[i]}66`,
              }}>{labels[i]}</div>
              <div style={{ flex: 1, fontSize: 14, fontWeight: 600, color: theme.text }}>{opt}</div>
              {pct === 0 && i === question.correct && (
                <span style={{ fontSize: 10, color: '#1ED760', fontWeight: 800, letterSpacing: '.12em' }}>✓ CORRECT</span>
              )}
            </div>
          ))}
        </div>

        {/* Aggregate lock-in progress only */}
        <div style={{ marginTop: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.2em', color: theme.dim, textTransform: 'uppercase' }}>
              Locked in
            </div>
            <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 18, color: theme.text, fontWeight: 700 }}>
              {totalAnswered} <span style={{ color: theme.dim, fontSize: 13 }}>/ {players.length}</span>
            </div>
          </div>
          <div style={{ height: 12, borderRadius: 6, background: 'rgba(255,255,255,.04)', overflow: 'hidden' }}>
            <Am.div
              animate={{ width: `${players.length > 0 ? (totalAnswered / players.length) * 100 : 0}%` }}
              transition={{ type: 'spring', stiffness: 220, damping: 26 }}
              style={{
                height: '100%', borderRadius: 6,
                background: `linear-gradient(90deg, ${theme.accent}, ${theme.accent2})`,
                boxShadow: `0 0 14px ${theme.accent}66`,
              }}
            />
          </div>
          <div style={{ fontSize: 11, color: theme.dim, marginTop: 8, textAlign: 'center', fontStyle: 'italic' }}>
            Per-option counts hidden — projector-safe
          </div>
        </div>
      </div>

      {/* Side: live mini-leaderboard */}
      <div style={{
        background: theme.panel, border: `1px solid ${theme.panelLine}`,
        borderRadius: 20, padding: 22, display: 'flex', flexDirection: 'column', gap: 12,
        minHeight: 0,
      }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.2em', color: theme.dim, textTransform: 'uppercase' }}>
          Top 5
        </div>
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, minHeight: 0 }}>
          <AAP>
            {ranked.map((p, idx) => {
              const ch = CHARACTERS.find((c) => c.id === p.avatarId);
              const medal = ['🥇', '🥈', '🥉'][idx];
              return (
                <Am.div
                  key={p.id}
                  layout
                  transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 10,
                    padding: '8px 10px', borderRadius: 12,
                    background: idx === 0 ? `${theme.accent}18` : 'rgba(255,255,255,.025)',
                    border: `1px solid ${idx === 0 ? theme.accent + '66' : theme.panelLine}`,
                  }}
                >
                  <div style={{
                    width: 22, fontSize: 14, fontWeight: 800, color: theme.text,
                    fontFamily: '"JetBrains Mono", monospace', textAlign: 'center',
                  }}>{medal || idx + 1}</div>
                  <AvatarChip ch={ch} size={32} glow={false} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      fontSize: 12, fontWeight: 600, color: theme.text,
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>{p.name}</div>
                  </div>
                  <Am.div
                    key={p.score}
                    initial={{ scale: 1.3, color: theme.accent }}
                    animate={{ scale: 1, color: theme.text }}
                    transition={{ duration: 0.4 }}
                    style={{
                      fontFamily: '"JetBrains Mono", monospace', fontSize: 14, fontWeight: 800,
                    }}
                  >{p.score}</Am.div>
                </Am.div>
              );
            })}
          </AAP>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { AdminLobby, AdminGame, FakeQR });
