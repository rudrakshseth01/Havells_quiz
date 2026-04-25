// screens.jsx — Player phone screens
// Theme-aware via props: { accent, accent2, bg, panel, panelLine, text, dim }

const motion = window.Motion.motion;
const AnimatePresence = window.Motion.AnimatePresence;

// ─────────────────────────────────────────────────────────────
// Avatar chip — used everywhere a character is shown
// ─────────────────────────────────────────────────────────────
function AvatarChip({ ch, size = 56, ring = false, glow = true }) {
  if (!ch) return null;
  return (
    <div style={{
      width: size, height: size, borderRadius: 18,
      background: `radial-gradient(120% 120% at 30% 20%, ${ch.accent}55 0%, ${ch.accent}22 60%, transparent 100%), #161824`,
      border: `1px solid ${ch.accent}66`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      position: 'relative', flexShrink: 0,
      boxShadow: glow ? `0 6px 22px ${ch.accent}40, inset 0 1px 0 rgba(255,255,255,.08)` : 'none',
      outline: ring ? `2px solid ${ch.accent}` : 'none',
      outlineOffset: ring ? 2 : 0,
    }}>
      <span style={{
        fontSize: size * 0.46, fontWeight: 700, color: '#fff',
        textShadow: `0 0 18px ${ch.accent}`, fontFamily: 'serif',
        lineHeight: 1,
      }}>{ch.glyph}</span>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// 1. JOIN SCREEN — room code + name
// ─────────────────────────────────────────────────────────────
function JoinScreen({ theme, roomCode, name, setName, code, setCode, onJoin }) {
  return (
    <div style={{
      height: '100%', padding: '76px 28px 40px',
      display: 'flex', flexDirection: 'column', gap: 24,
      background: `radial-gradient(110% 60% at 50% 0%, ${theme.accent}22 0%, transparent 60%), ${theme.bg}`,
    }}>
      {/* Brand */}
      <div style={{ textAlign: 'center', marginTop: 8 }}>
        <div style={{
          fontSize: 11, fontWeight: 600, letterSpacing: '.22em',
          color: theme.accent, textTransform: 'uppercase', marginBottom: 14,
        }}>Havells · IT Monthly</div>
        <div style={{
          fontFamily: '"Space Grotesk", system-ui', fontWeight: 700,
          fontSize: 38, lineHeight: 1.05, color: theme.text, letterSpacing: '-.02em',
        }}>Quiz<span style={{ color: theme.accent }}>.</span>Live</div>
        <div style={{ fontSize: 13, color: theme.dim, marginTop: 6 }}>
          Live multiplayer · Department edition
        </div>
      </div>

      <div style={{ flex: 1 }} />

      {/* Code field */}
      <div>
        <label style={{ fontSize: 11, color: theme.dim, fontWeight: 600, letterSpacing: '.12em', textTransform: 'uppercase' }}>
          Room code
        </label>
        <div style={{
          marginTop: 8, height: 64, borderRadius: 16,
          background: theme.panel, border: `1px solid ${theme.panelLine}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          position: 'relative', overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute', inset: 0,
            background: `linear-gradient(90deg, transparent, ${theme.accent}10, transparent)`,
            pointerEvents: 'none',
          }} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} style={{
              width: 36, height: 46, borderRadius: 10,
              background: 'rgba(255,255,255,.04)',
              border: `1px solid ${(code[i] ? theme.accent : theme.panelLine)}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontFamily: '"JetBrains Mono", monospace', fontSize: 22, fontWeight: 700,
              color: theme.text,
              boxShadow: code[i] ? `0 0 12px ${theme.accent}55` : 'none',
              transition: 'all .15s',
            }}>{code[i] || ''}</div>
          ))}
        </div>
        <div style={{ fontSize: 11, color: theme.dim, marginTop: 8, textAlign: 'center' }}>
          Tap to enter code · prefilled from QR
        </div>
      </div>

      {/* Name field */}
      <div>
        <label style={{ fontSize: 11, color: theme.dim, fontWeight: 600, letterSpacing: '.12em', textTransform: 'uppercase' }}>
          Your name
        </label>
        <div style={{
          marginTop: 8, height: 56, borderRadius: 16, padding: '0 18px',
          background: theme.panel, border: `1px solid ${theme.panelLine}`,
          display: 'flex', alignItems: 'center',
          fontSize: 17, color: theme.text, fontWeight: 500,
        }}>
          <span>{name || <span style={{ color: theme.dim }}>e.g. Priya R.</span>}</span>
          <span style={{
            display: 'inline-block', width: 2, height: 22, marginLeft: 4,
            background: theme.accent, animation: 'blink 1s steps(2) infinite',
          }} />
        </div>
      </div>

      {/* CTA */}
      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={onJoin}
        disabled={!name || code.length < 6}
        style={{
          height: 60, borderRadius: 16, border: 0, marginTop: 4,
          background: name && code.length >= 6
            ? `linear-gradient(135deg, ${theme.accent} 0%, ${theme.accent2} 100%)`
            : 'rgba(255,255,255,.06)',
          color: name && code.length >= 6 ? '#0A0B12' : theme.dim,
          fontSize: 17, fontWeight: 700, letterSpacing: '.02em',
          fontFamily: '"Space Grotesk", system-ui',
          cursor: 'pointer', position: 'relative', overflow: 'hidden',
          boxShadow: name && code.length >= 6
            ? `0 12px 30px ${theme.accent}50, inset 0 1px 0 rgba(255,255,255,.3)`
            : 'none',
        }}
      >
        Join Room →
      </motion.button>

      <div style={{ fontSize: 11, color: theme.dim, textAlign: 'center', marginTop: -8 }}>
        By joining you agree to play fair · no Googling 👀
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// 2. AVATAR SELECT
// ─────────────────────────────────────────────────────────────
function AvatarSelect({ theme, selectedId, onSelect, onConfirm }) {
  return (
    <div style={{
      height: '100%', padding: '76px 0 40px',
      display: 'flex', flexDirection: 'column',
      background: theme.bg,
    }}>
      <div style={{ padding: '0 24px', marginBottom: 18 }}>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.18em', color: theme.accent, textTransform: 'uppercase' }}>
          Step 2 of 2
        </div>
        <h2 style={{
          fontFamily: '"Space Grotesk", system-ui', fontWeight: 700,
          fontSize: 28, color: theme.text, margin: '6px 0 4px', letterSpacing: '-.02em',
        }}>Choose your character</h2>
        <p style={{ fontSize: 13, color: theme.dim, margin: 0 }}>
          12 to pick from. You'll battle 12 others tonight.
        </p>
      </div>

      <div style={{
        flex: 1, overflowY: 'auto', padding: '4px 24px 8px',
        display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10,
      }}>
        {CHARACTERS.map((ch) => {
          const sel = selectedId === ch.id;
          return (
            <motion.button
              key={ch.id}
              whileTap={{ scale: 0.94 }}
              onClick={() => onSelect(ch.id)}
              style={{
                aspectRatio: '1 / 1.18', borderRadius: 14,
                background: sel
                  ? `radial-gradient(120% 100% at 50% 0%, ${ch.accent}55 0%, ${ch.accent}18 50%, #11131C 100%)`
                  : '#11131C',
                border: `1px solid ${sel ? ch.accent : theme.panelLine}`,
                cursor: 'pointer', padding: 8,
                display: 'flex', flexDirection: 'column',
                alignItems: 'center', justifyContent: 'space-between',
                position: 'relative', overflow: 'hidden',
                boxShadow: sel ? `0 8px 26px ${ch.accent}44, inset 0 0 0 1px ${ch.accent}66` : 'none',
                transition: 'all .18s ease',
              }}
            >
              {sel && (
                <motion.div
                  layoutId="avSelRing"
                  style={{
                    position: 'absolute', top: 6, right: 6,
                    width: 18, height: 18, borderRadius: '50%',
                    background: ch.accent, color: '#0A0B12',
                    fontSize: 11, fontWeight: 800,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >✓</motion.div>
              )}
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
                <div style={{
                  fontSize: 44, fontFamily: 'serif', fontWeight: 700,
                  color: '#fff', textShadow: `0 0 24px ${ch.accent}`,
                  transform: sel ? 'scale(1.1)' : 'scale(1)',
                  transition: 'transform .25s cubic-bezier(.3,1.4,.5,1)',
                }}>{ch.glyph}</div>
              </div>
              <div style={{ width: '100%', textAlign: 'center' }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: theme.text, lineHeight: 1.1 }}>
                  {ch.name}
                </div>
                <div style={{ fontSize: 9, color: theme.dim, marginTop: 2, letterSpacing: '.04em' }}>
                  {ch.sub}
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      <div style={{ padding: '14px 24px 0' }}>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={onConfirm}
          disabled={!selectedId}
          style={{
            width: '100%', height: 56, borderRadius: 16, border: 0,
            background: selectedId
              ? `linear-gradient(135deg, ${theme.accent} 0%, ${theme.accent2} 100%)`
              : 'rgba(255,255,255,.06)',
            color: selectedId ? '#0A0B12' : theme.dim,
            fontSize: 16, fontWeight: 700,
            fontFamily: '"Space Grotesk", system-ui',
            cursor: 'pointer',
            boxShadow: selectedId ? `0 10px 26px ${theme.accent}50` : 'none',
          }}
        >
          Enter the lobby →
        </motion.button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// 3. LOBBY — waiting + emoji reactions
// ─────────────────────────────────────────────────────────────
function LobbyScreen({ theme, players, me, onReact, recentReactions }) {
  return (
    <div style={{
      height: '100%', padding: '70px 0 40px',
      display: 'flex', flexDirection: 'column',
      background: `radial-gradient(80% 50% at 50% 0%, ${theme.accent}1c, transparent 70%), ${theme.bg}`,
      position: 'relative', overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{ padding: '0 24px', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#1ED760', boxShadow: '0 0 10px #1ED760' }} />
          <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.16em', color: '#1ED760', textTransform: 'uppercase' }}>
            Connected · Waiting for host
          </div>
        </div>
        <h2 style={{
          fontFamily: '"Space Grotesk", system-ui', fontWeight: 700,
          fontSize: 26, color: theme.text, margin: '4px 0', letterSpacing: '-.02em',
        }}>Lobby</h2>
        <div style={{ fontSize: 13, color: theme.dim }}>
          <span style={{ color: theme.text, fontWeight: 700 }}>{players.length}</span> players in the room
        </div>
      </div>

      {/* Player grid */}
      <div style={{
        flex: 1, overflowY: 'auto', padding: '4px 24px 12px',
        display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 10,
        alignContent: 'flex-start',
      }}>
        <AnimatePresence>
          {players.map((p) => {
            const ch = CHARACTERS.find((c) => c.id === p.avatarId);
            const isMe = p.id === me?.id;
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, scale: 0.6, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.6 }}
                transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                  padding: 6, borderRadius: 12,
                  background: isMe ? `${theme.accent}15` : 'transparent',
                  border: isMe ? `1px solid ${theme.accent}55` : '1px solid transparent',
                }}
              >
                <AvatarChip ch={ch} size={50} />
                <div style={{
                  fontSize: 10, fontWeight: 600, color: theme.text,
                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  maxWidth: '100%', textAlign: 'center',
                }}>
                  {isMe ? 'You' : p.name.split(' ')[0]}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Floating reactions over the lobby (mine + others, briefly) */}
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        <AnimatePresence>
          {recentReactions.map((r) => (
            <motion.div
              key={r.id}
              initial={{ opacity: 0, y: 0, scale: 0.4 }}
              animate={{ opacity: [0, 1, 1, 0], y: -260, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 2.6, ease: [0.2, 0.8, 0.3, 1] }}
              style={{
                position: 'absolute', left: `${r.x}%`, bottom: 110,
                fontSize: 30, filter: `drop-shadow(0 4px 14px ${theme.accent}66)`,
              }}
            >
              {r.emoji}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Emoji rail */}
      <div style={{
        padding: '12px 18px', margin: '0 18px',
        background: theme.panel, border: `1px solid ${theme.panelLine}`,
        borderRadius: 18,
        display: 'flex', justifyContent: 'space-between', gap: 6,
        backdropFilter: 'blur(20px)',
      }}>
        {EMOJIS.map((em) => (
          <motion.button
            key={em}
            whileTap={{ scale: 0.85 }}
            whileHover={{ scale: 1.1, y: -2 }}
            onClick={() => onReact(em)}
            style={{
              width: 36, height: 36, borderRadius: 12, border: 0, padding: 0,
              background: 'rgba(255,255,255,.04)',
              fontSize: 20, cursor: 'pointer',
            }}
          >{em}</motion.button>
        ))}
      </div>
      <div style={{ fontSize: 10, color: theme.dim, textAlign: 'center', marginTop: 8 }}>
        Tap an emoji — admins can see them float up live
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// 4. QUESTION SCREEN
// ─────────────────────────────────────────────────────────────
function QuestionScreen({ theme, question, qIndex, qTotal, timeLeft, duration, picked, onPick, locked, lastResult }) {
  const colors = ['#FF4D6D', '#4D9DFF', '#FFB23F', '#1ED760'];
  const labels = ['A', 'B', 'C', 'D'];
  const pct = Math.max(0, timeLeft / duration);

  return (
    <div style={{
      height: '100%', padding: '70px 24px 30px',
      display: 'flex', flexDirection: 'column', gap: 14,
      background: theme.bg,
    }}>
      {/* Top bar: question pos + timer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{
          fontSize: 11, fontWeight: 700, letterSpacing: '.16em',
          color: theme.dim, textTransform: 'uppercase',
        }}>
          Question <span style={{ color: theme.text }}>{qIndex + 1}</span> / {qTotal}
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '4px 10px', borderRadius: 999,
          background: pct > 0.3 ? `${theme.accent}1c` : '#FF4D6D22',
          border: `1px solid ${pct > 0.3 ? theme.accent + '55' : '#FF4D6D88'}`,
        }}>
          <div style={{
            width: 8, height: 8, borderRadius: '50%',
            background: pct > 0.3 ? theme.accent : '#FF4D6D',
            boxShadow: `0 0 10px ${pct > 0.3 ? theme.accent : '#FF4D6D'}`,
          }} />
          <span style={{
            fontSize: 13, fontWeight: 700, fontFamily: '"JetBrains Mono", monospace',
            color: pct > 0.3 ? theme.text : '#FF4D6D',
            fontVariantNumeric: 'tabular-nums',
          }}>{Math.ceil(timeLeft)}s</span>
        </div>
      </div>

      {/* Timer ring */}
      <div style={{ height: 4, borderRadius: 2, background: theme.panelLine, overflow: 'hidden' }}>
        <motion.div
          animate={{ width: `${pct * 100}%` }}
          transition={{ ease: 'linear', duration: 0.2 }}
          style={{
            height: '100%',
            background: pct > 0.3 ? `linear-gradient(90deg, ${theme.accent}, ${theme.accent2})` : '#FF4D6D',
            boxShadow: `0 0 12px ${pct > 0.3 ? theme.accent : '#FF4D6D'}`,
          }}
        />
      </div>

      {/* Question text */}
      <div style={{
        padding: '20px 18px', borderRadius: 16,
        background: theme.panel, border: `1px solid ${theme.panelLine}`,
        minHeight: 120,
      }}>
        <h3 style={{
          fontFamily: '"Space Grotesk", system-ui', fontWeight: 600,
          fontSize: 20, lineHeight: 1.3, color: theme.text, margin: 0,
          textWrap: 'pretty', letterSpacing: '-.01em',
        }}>{question.text}</h3>
      </div>

      {/* Options */}
      <div style={{ display: 'grid', gap: 10, flex: 1 }}>
        {question.options.map((opt, i) => {
          const isPicked = picked === i;
          const showCorrect = locked && lastResult && i === question.correct;
          const showWrong = locked && isPicked && !lastResult.isCorrect;
          const dimmed = locked && !isPicked && !showCorrect;
          return (
            <motion.button
              key={i}
              whileTap={!locked ? { scale: 0.97 } : {}}
              onClick={() => !locked && onPick(i)}
              disabled={locked}
              style={{
                position: 'relative', overflow: 'hidden',
                padding: '14px 14px 14px 56px', borderRadius: 14, border: 0,
                background: showCorrect ? '#1ED76022'
                  : showWrong ? '#FF4D6D22'
                  : isPicked ? `${colors[i]}30`
                  : '#13151E',
                outline: isPicked ? `2px solid ${colors[i]}` : `1px solid ${theme.panelLine}`,
                outlineOffset: -1,
                color: theme.text, textAlign: 'left',
                fontSize: 15, fontWeight: 600, fontFamily: 'inherit',
                cursor: locked ? 'default' : 'pointer',
                opacity: dimmed ? 0.4 : 1,
                transition: 'all .18s',
                minHeight: 60,
                boxShadow: isPicked ? `0 8px 24px ${colors[i]}40` : 'none',
              }}
            >
              <div style={{
                position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
                width: 32, height: 32, borderRadius: 10,
                background: colors[i], color: '#0A0B12',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 800, fontSize: 14,
                boxShadow: `0 0 16px ${colors[i]}66`,
              }}>{labels[i]}</div>
              <span style={{ display: 'block', textWrap: 'pretty' }}>{opt}</span>
              {showCorrect && (
                <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: '#1ED760', fontSize: 18 }}>✓</span>
              )}
              {showWrong && (
                <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: '#FF4D6D', fontSize: 18 }}>✗</span>
              )}
            </motion.button>
          );
        })}
      </div>

      {/* Status footer */}
      <div style={{
        textAlign: 'center', fontSize: 12, fontWeight: 600,
        color: locked ? (lastResult?.isCorrect ? '#1ED760' : theme.dim) : theme.dim,
        letterSpacing: '.06em',
      }}>
        {!locked && picked === null && 'TAP YOUR ANSWER'}
        {!locked && picked !== null && '⚡ ANSWER LOCKED IN — WAITING FOR OTHERS'}
        {locked && lastResult?.isCorrect && `✓ CORRECT · +${lastResult.points} POINTS`}
        {locked && !lastResult?.isCorrect && lastResult && `✗ INCORRECT · NEXT QUESTION SOON`}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// 5. LEADERBOARD
// ─────────────────────────────────────────────────────────────
function LeaderboardScreen({ theme, players, me, isFinal }) {
  const ranked = [...players].sort((a, b) => b.score - a.score);
  const top3 = ranked.slice(0, 3);
  const rest = ranked.slice(3);
  const myRank = ranked.findIndex((p) => p.id === me?.id) + 1;
  const myCh = CHARACTERS.find((c) => c.id === me?.avatarId);

  return (
    <div style={{
      height: '100%', padding: '64px 0 30px',
      display: 'flex', flexDirection: 'column',
      background: `radial-gradient(80% 50% at 50% 0%, ${theme.accent}22, transparent 70%), ${theme.bg}`,
    }}>
      <div style={{ padding: '0 24px', textAlign: 'center', marginBottom: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.18em', color: theme.accent, textTransform: 'uppercase' }}>
          {isFinal ? 'Final results' : 'Live standings'}
        </div>
        <h2 style={{
          fontFamily: '"Space Grotesk", system-ui', fontWeight: 700,
          fontSize: 28, color: theme.text, margin: '4px 0 0', letterSpacing: '-.02em',
        }}>{isFinal ? '🏆 Leaderboard' : 'Leaderboard'}</h2>
      </div>

      {/* Podium for top 3 */}
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr 1fr',
        gap: 8, padding: '8px 18px 10px', alignItems: 'end',
      }}>
        {[1, 0, 2].map((podiumIdx) => {
          const p = top3[podiumIdx];
          if (!p) return <div key={podiumIdx} />;
          const ch = CHARACTERS.find((c) => c.id === p.avatarId);
          const heights = [120, 92, 76];
          const medals = ['🥇', '🥈', '🥉'];
          const colors = ['#FFD24D', '#C8C8D0', '#D4924A'];
          return (
            <motion.div
              key={p.id}
              layout
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 * podiumIdx, type: 'spring', stiffness: 260, damping: 22 }}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}
            >
              <div style={{ fontSize: 22 }}>{medals[podiumIdx]}</div>
              <AvatarChip ch={ch} size={52} ring />
              <div style={{
                fontSize: 11, fontWeight: 700, color: theme.text,
                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 76,
              }}>{p.name.split(' ')[0]}</div>
              <div style={{
                fontFamily: '"JetBrains Mono", monospace', fontSize: 13,
                fontWeight: 800, color: colors[podiumIdx],
              }}>{p.score}</div>
              <div style={{
                width: '100%', height: heights[podiumIdx], borderRadius: '8px 8px 0 0',
                background: `linear-gradient(180deg, ${colors[podiumIdx]}55 0%, ${colors[podiumIdx]}10 100%)`,
                border: `1px solid ${colors[podiumIdx]}66`, borderBottom: 0,
                display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
                paddingTop: 8, fontSize: 22, fontWeight: 800,
                fontFamily: '"Space Grotesk", system-ui', color: colors[podiumIdx],
              }}>{podiumIdx + 1}</div>
            </motion.div>
          );
        })}
      </div>

      {/* Rest of the field */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '6px 18px 8px' }}>
        <AnimatePresence>
          {rest.map((p, idx) => {
            const ch = CHARACTERS.find((c) => c.id === p.avatarId);
            const rank = idx + 4;
            const isMe = p.id === me?.id;
            return (
              <motion.div
                key={p.id}
                layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '8px 12px', marginBottom: 6,
                  borderRadius: 12,
                  background: isMe ? `${theme.accent}18` : 'rgba(255,255,255,.025)',
                  border: `1px solid ${isMe ? theme.accent + '66' : theme.panelLine}`,
                }}
              >
                <div style={{
                  width: 22, fontSize: 13, fontWeight: 700,
                  color: theme.dim, fontFamily: '"JetBrains Mono", monospace',
                  textAlign: 'center',
                }}>{rank}</div>
                <AvatarChip ch={ch} size={32} glow={false} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 13, fontWeight: 600, color: theme.text,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>{p.name}{isMe && <span style={{ color: theme.accent, marginLeft: 6 }}>· you</span>}</div>
                </div>
                <div style={{
                  fontFamily: '"JetBrains Mono", monospace', fontSize: 13,
                  fontWeight: 700, color: theme.text,
                }}>{p.score}</div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Sticky "you" footer if not in top 3 */}
      {myRank > 3 && me && (
        <div style={{
          margin: '0 18px', padding: '10px 12px',
          background: `linear-gradient(135deg, ${theme.accent}30, ${theme.accent2}30)`,
          border: `1px solid ${theme.accent}66`,
          borderRadius: 14, display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <div style={{ width: 22, fontSize: 12, fontWeight: 800, color: theme.accent, textAlign: 'center', fontFamily: '"JetBrains Mono", monospace' }}>{myRank}</div>
          <AvatarChip ch={myCh} size={36} />
          <div style={{ flex: 1, fontSize: 13, fontWeight: 700, color: theme.text }}>You</div>
          <div style={{
            fontFamily: '"JetBrains Mono", monospace', fontSize: 14, fontWeight: 800, color: theme.text,
          }}>{me.score}</div>
        </div>
      )}
    </div>
  );
}

Object.assign(window, { JoinScreen, AvatarSelect, LobbyScreen, QuestionScreen, LeaderboardScreen, AvatarChip });
