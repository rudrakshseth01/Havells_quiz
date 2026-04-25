// app.jsx — Main orchestrator: split-screen player + admin, simulated realtime

const { useState, useEffect, useRef, useMemo, useCallback } = React;
const M = window.Motion.motion;
const AP = window.Motion.AnimatePresence;

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accentTheme": "violet",
  "timerSpeed": 1
}/*EDITMODE-END*/;

const THEMES = {
  violet:   { accent: '#9D7BFF', accent2: '#5BD0FF' },
  emerald:  { accent: '#1ED760', accent2: '#00D9C0' },
  sunrise:  { accent: '#FF7849', accent2: '#FFB23F' },
  magenta:  { accent: '#FF4D9D', accent2: '#9D7BFF' },
  cyber:    { accent: '#00FF94', accent2: '#5BD0FF' },
};

function buildTheme(key) {
  const t = THEMES[key] || THEMES.violet;
  return {
    ...t,
    bg: '#0A0B12',
    panel: 'rgba(255,255,255,.035)',
    panelLine: 'rgba(255,255,255,.07)',
    text: '#F2F4FF',
    dim: 'rgba(242,244,255,.5)',
  };
}

const DEFAULT_ROOM_CODE = 'HVL247';
const POINTS_BASE = 100;
const POINTS_SPEED_MAX = 100;

// ─────────────────────────────────────────────────────────────
// Root — switches between admin console and live game demo
// ─────────────────────────────────────────────────────────────
function Root() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const theme = useMemo(() => buildTheme(t.accentTheme), [t.accentTheme]);
  const initialRoute = useMemo(() => {
    try {
      const r = new URLSearchParams(location.search).get('route');
      return r === 'live' ? 'live' : 'console';
    } catch (e) {
      return 'console';
    }
  }, []);
  const [route, setRoute] = useState(initialRoute); // 'console' | 'live'
  const [liveQuiz, setLiveQuiz] = useState(null); // quiz the admin launched

  const handleLaunchGame = (quiz) => {
    setLiveQuiz(quiz);
    setRoute('live');
  };

  return (
    <>
      <RouteShell theme={theme} route={route} setRoute={setRoute}>
        {route === 'console' ? (
          <AdminConsole theme={theme} onLaunchGame={handleLaunchGame} />
        ) : (
          <LiveGame theme={theme} quiz={liveQuiz} onBackToConsole={() => setRoute('console')} t={t} setTweak={setTweak} />
        )}
      </RouteShell>

      <TweaksPanel>
        <TweakSection label="Theme" />
        <TweakRadio
          label="Accent"
          value={t.accentTheme}
          options={['violet', 'emerald', 'sunrise', 'magenta', 'cyber']}
          onChange={(v) => setTweak('accentTheme', v)}
        />
        <TweakSection label="Game" />
        <TweakSlider
          label="Timer speed"
          value={t.timerSpeed}
          min={0.5} max={4} step={0.5} unit="×"
          onChange={(v) => setTweak('timerSpeed', v)}
        />
        <TweakButton label="Restart demo" onClick={() => location.reload()} />
      </TweaksPanel>
    </>
  );
}

// Top-level shell with route switcher
function RouteShell({ theme, route, setRoute, children }) {
  return (
    <div style={{
      minHeight: '100vh', background: '#06070D', color: theme.text,
      fontFamily: '"Inter", system-ui, sans-serif',
      display: 'flex', flexDirection: 'column',
    }}>
      <div style={{
        padding: '12px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        background: 'rgba(10,11,18,.6)', backdropFilter: 'blur(20px)',
        borderBottom: `1px solid ${theme.panelLine}`,
        position: 'sticky', top: 0, zIndex: 30,
      }}>
        <div style={{ fontSize: 11, color: theme.dim, fontFamily: '"JetBrains Mono", monospace' }}>
          quiz.live · prototype
        </div>
        <div style={{
          display: 'flex', padding: 4, gap: 4, borderRadius: 10,
          background: 'rgba(255,255,255,.04)', border: `1px solid ${theme.panelLine}`,
        }}>
          {[
            { id: 'console', label: 'Admin Console' },
            { id: 'live', label: 'Live Game · Split-screen' },
          ].map((r) => (
            <button key={r.id} onClick={() => setRoute(r.id)} style={{
              padding: '7px 14px', borderRadius: 7, border: 0, cursor: 'pointer',
              background: route === r.id ? `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})` : 'transparent',
              color: route === r.id ? '#0A0B12' : theme.dim,
              fontSize: 12, fontWeight: 700, fontFamily: '"Space Grotesk", system-ui',
              letterSpacing: '.04em',
            }}>{r.label}</button>
          ))}
        </div>
        <div style={{ fontSize: 11, color: theme.dim, fontFamily: '"JetBrains Mono", monospace' }}>
          {route === 'console' ? 'admin' : 'admin + player'}
        </div>
      </div>
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// LiveGame — the original split-screen demo (admin desktop + player phone)
// ─────────────────────────────────────────────────────────────
function LiveGame({ theme, quiz, onBackToConsole, t, setTweak }) {
  const queryRoomCode = useMemo(() => {
    try {
      return (new URLSearchParams(location.search).get('room') || '').toUpperCase();
    } catch (e) {
      return '';
    }
  }, []);
  const ROOM_CODE = queryRoomCode || quiz?.roomCode || DEFAULT_ROOM_CODE;
  const ACTIVE_QUESTIONS = quiz?.questions?.length ? quiz.questions : QUESTIONS;
  const viewMode = useMemo(() => {
    try {
      const m = (new URLSearchParams(location.search).get('mode') || 'split').toLowerCase();
      return (m === 'admin' || m === 'player') ? m : 'split';
    } catch (e) {
      return 'split';
    }
  }, []);
  const sb = useMemo(() => window.QuizLiveSupabase?.getClient?.() || null, []);
  const supabaseEnabled = !!sb;
  const [realtimeMode, setRealtimeMode] = useState(false);
  const [dbGameId, setDbGameId] = useState(null);
  const channelRef = useRef(null);

  // Game state machine
  const [phase, setPhase] = useState('lobby'); // lobby | question | reveal | leaderboard | final
  const [qIndex, setQIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [questionStartedAt, setQuestionStartedAt] = useState(null);

  // Players & answers
  const [players, setPlayers] = useState([]);
  const [answers, setAnswers] = useState([]); // {playerId, questionId, selectedOption, isCorrect, answeredAt, points}
  const [reactions, setReactions] = useState([]); // {id, playerId, name, emoji, x, drift, accent}

  // Player-side flow (the phone we control)
  const [meId, setMeId] = useState('me');
  const [meStage, setMeStage] = useState('join'); // join | avatar | lobby | question | result
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(null);
  const [picked, setPicked] = useState(null);
  const [lockedAt, setLockedAt] = useState(null);

  const me = players.find((p) => p.id === meId);
  const currentQ = ACTIVE_QUESTIONS[qIndex];

  // ── initialize / sync game + players from Supabase when available ──
  useEffect(() => {
    if (!supabaseEnabled) return;
    let cancelled = false;

    const toUiPlayer = (row) => ({
      id: row.id,
      name: row.player_name,
      avatarId: row.avatar_key || 'ninja',
      score: row.score || 0,
    });

    const run = async () => {
      const { data: game, error: gameErr } = await sb
        .from('games')
        .upsert({ room_code: ROOM_CODE, title: quiz?.title || 'Untitled Quiz' }, { onConflict: 'room_code' })
        .select('id,status,current_question_index')
        .single();

      if (gameErr || !game || cancelled) {
        setRealtimeMode(false);
        return;
      }
      setRealtimeMode(true);
      setDbGameId(game.id);

      if (game.status === 'live') {
        setPhase('question');
        setQIndex(game.current_question_index || 0);
        setMeStage('question');
      } else if (game.status === 'finished') {
        setPhase('final');
      }

      const { data: rows } = await sb
        .from('players')
        .select('id,player_name,score,avatar_key')
        .eq('game_id', game.id)
        .order('joined_at', { ascending: true });
      if (!cancelled && rows) setPlayers(rows.map(toUiPlayer));

      const ch = sb.channel(`game:${game.id}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'players', filter: `game_id=eq.${game.id}` }, (payload) => {
          if (payload.eventType === 'INSERT') {
            const p = toUiPlayer(payload.new);
            setPlayers((ps) => ps.some((x) => x.id === p.id) ? ps : [...ps, p]);
            return;
          }
          if (payload.eventType === 'UPDATE') {
            const p = toUiPlayer(payload.new);
            setPlayers((ps) => ps.map((x) => x.id === p.id ? p : x));
          }
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'reactions', filter: `game_id=eq.${game.id}` }, (payload) => {
          const emoji = payload.new?.emoji;
          const pid = payload.new?.player_id;
          if (!emoji || !pid) return;
          const p = (players.find((x) => x.id === pid) || {}).name || 'Player';
          pushReaction(pid, p, emoji);
        })
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'games', filter: `id=eq.${game.id}` }, (payload) => {
          const g = payload.new;
          if (!g) return;
          if (g.status === 'finished') {
            setPhase('final');
            return;
          }
          if (g.status === 'live') {
            setQIndex(g.current_question_index || 0);
            setPicked(null); setLockedAt(null);
            setPhase('question');
            setMeStage('question');
          }
        });

      ch.subscribe();
      channelRef.current = ch;
    };

    run();
    return () => {
      cancelled = true;
      if (channelRef.current) {
        sb.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [supabaseEnabled, ROOM_CODE]);

  // ── auto-fill code (as if scanned from QR) ──
  useEffect(() => {
    if (code.length < 6) {
      const tm = setTimeout(() => setCode((c) => c + ROOM_CODE[c.length]), 220);
      return () => clearTimeout(tm);
    }
  }, [code]);

  // ── auto-fill name (demo polish) ──
  useEffect(() => {
    if (code.length === 6 && name.length === 0) {
      const target = 'Anika M.';
      const tm = setTimeout(() => setName(target.slice(0, name.length + 1)), 90);
      return () => clearTimeout(tm);
    }
  }, [code, name]);

  // ── simulated bots joining over time ──
  const botsRef = useRef([]);
  const addPlayer = useCallback((p) => setPlayers((ps) => ps.some((x) => x.id === p.id) ? ps : [...ps, p]), []);

  useEffect(() => {
    if (realtimeMode) return;
    // Seed initial bots after small delay
    const delays = [600, 1200, 1900, 2700, 3500, 4400, 5400, 6500, 7800, 9100, 10500];
    const timers = delays.map((d, i) => setTimeout(() => {
      const name = BOT_NAMES[i];
      const ch = CHARACTERS[(i + 2) % CHARACTERS.length];
      addPlayer({ id: `bot-${i}`, name, avatarId: ch.id, score: 0 });
    }, d));
    return () => timers.forEach(clearTimeout);
  }, [addPlayer]);

  const simulateOne = () => {
    if (realtimeMode) return;
    const i = players.length;
    const idx = i + 11; // offset past auto-bots
    addPlayer({
      id: `bot-extra-${Date.now()}`,
      name: BOT_NAMES[idx % BOT_NAMES.length] || `Player ${i + 1}`,
      avatarId: CHARACTERS[(idx) % CHARACTERS.length].id,
      score: 0,
    });
  };

  // ── bots react in lobby ──
  useEffect(() => {
    if (realtimeMode) return;
    if (phase !== 'lobby') return;
    const tick = () => {
      if (players.length < 2) return;
      const bots = players.filter((p) => p.id !== meId);
      if (bots.length === 0) return;
      const bot = bots[Math.floor(Math.random() * bots.length)];
      const emoji = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
      pushReaction(bot.id, bot.name, emoji);
    };
    const id = setInterval(tick, 1600);
    return () => clearInterval(id);
  }, [phase, players]);

  const pushReaction = useCallback((playerId, playerName, emoji) => {
    const r = {
      id: `r-${Date.now()}-${Math.random()}`,
      playerId, name: playerName, emoji,
      x: 8 + Math.random() * 84,
      drift: (Math.random() - 0.5) * 60,
      accent: theme.accent,
    };
    setReactions((rs) => [...rs.slice(-30), r]);
    setTimeout(() => setReactions((rs) => rs.filter((x) => x.id !== r.id)), 4200);
  }, [theme.accent]);

  // ── timer ──
  useEffect(() => {
    if (phase !== 'question') return;
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const elapsed = ((now - start) / 1000) * t.timerSpeed;
      const remaining = Math.max(0, currentQ.duration - elapsed);
      setTimeLeft(remaining);
      if (remaining <= 0) {
        endQuestion();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line
  }, [phase, qIndex]);

  // ── bots answer the question ──
  useEffect(() => {
    if (realtimeMode) return;
    if (phase !== 'question') return;
    const bots = players.filter((p) => p.id !== meId);
    const timers = bots.map((bot) => {
      const delay = (300 + Math.random() * (currentQ.duration * 1000 * 0.7)) / t.timerSpeed;
      return setTimeout(() => {
        // 65% chance correct
        const correct = Math.random() < 0.65;
        const sel = correct ? currentQ.correct : ([0, 1, 2, 3].filter((x) => x !== currentQ.correct)[Math.floor(Math.random() * 3)]);
        submitAnswer(bot.id, sel, delay / 1000);
      }, delay);
    });
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line
  }, [phase, qIndex, realtimeMode]);

  // ── auto-advance: if everyone has answered the current question, end it ──
  useEffect(() => {
    if (phase !== 'question') return;
    const answeredCount = answers.filter((a) => a.questionId === currentQ?.id).length;
    if (players.length > 0 && answeredCount >= players.length) {
      const t = setTimeout(() => endQuestion(), 600); // tiny grace so last answer animates
      return () => clearTimeout(t);
    }
  }, [phase, answers, players.length, currentQ?.id]);

  // ── auto-advance from leaderboard to next question ──
  useEffect(() => {
    if (phase !== 'leaderboard') return;
    const isLast = qIndex + 1 >= ACTIVE_QUESTIONS.length;
    const t = setTimeout(() => {
      if (isLast) setPhase('final');
      else goNext();
    }, 3500);
    return () => clearTimeout(t);
    // eslint-disable-next-line
  }, [phase, qIndex]);

  const submitAnswer = useCallback((playerId, selectedOption, secondsTaken) => {
    setAnswers((as) => {
      // dedupe
      if (as.some((a) => a.playerId === playerId && a.questionId === currentQ.id)) return as;
      const isCorrect = selectedOption === currentQ.correct;
      const speedFactor = Math.max(0, 1 - secondsTaken / currentQ.duration);
      const points = isCorrect ? Math.round(POINTS_BASE + speedFactor * POINTS_SPEED_MAX) : 0;
      // update score
      setPlayers((ps) => ps.map((p) => p.id === playerId ? { ...p, score: p.score + points } : p));
      return [...as, { playerId, questionId: currentQ.id, selectedOption, isCorrect, points, answeredAt: Date.now() }];
    });
    // eslint-disable-next-line
  }, [currentQ]);

  // ─── Handlers ───
  const onJoin = () => {
    if (!realtimeMode || !dbGameId) {
      addPlayer({ id: meId, name: name || 'You', avatarId: 'ninja', score: 0 });
      setMeStage('avatar');
      return;
    }

    sb.from('players')
      .insert([{ game_id: dbGameId, player_name: name || 'You', avatar_key: 'ninja' }])
      .select('id,player_name,score,avatar_key')
      .single()
      .then(({ data }) => {
        if (!data) return;
        setMeId(data.id);
        setPlayers((ps) => ps.some((p) => p.id === data.id)
          ? ps
          : [...ps, { id: data.id, name: data.player_name, avatarId: data.avatar_key || 'ninja', score: data.score || 0 }]);
        setMeStage('avatar');
      });
  };
  const onSelectAvatar = (id) => setSelectedAvatar(id);
  const onConfirmAvatar = () => {
    if (!selectedAvatar) return;
    if (realtimeMode) {
      sb.from('players').update({ avatar_key: selectedAvatar }).eq('id', meId).then(() => {});
    }
    setPlayers((ps) => ps.map((p) => p.id === meId ? { ...p, avatarId: selectedAvatar } : p));
    setMeStage('lobby');
  };
  const onMyReact = (emoji) => {
    if (realtimeMode && dbGameId && meId !== 'me') {
      sb.from('reactions').insert([{ game_id: dbGameId, player_id: meId, emoji }]).then(() => {});
      return;
    }
    pushReaction(meId, 'You', emoji);
  };

  const onPick = (i) => {
    if (picked !== null) return;
    setPicked(i);
    const elapsed = currentQ.duration - timeLeft;
    setLockedAt({ option: i, elapsed });
    submitAnswer(meId, i, elapsed);
  };

  const startGame = () => {
    setQIndex(0);
    setPicked(null); setLockedAt(null);
    setQuestionStartedAt(Date.now());
    setPhase('question');
    setMeStage('question');
    if (realtimeMode && dbGameId) {
      sb.from('games')
        .update({ status: 'live', current_question_index: 0, question_started_at: new Date().toISOString() })
        .eq('id', dbGameId)
        .then(() => {});
    }
  };
  const endQuestion = () => {
    setPhase('reveal');
    setTimeout(() => {
      setPhase('leaderboard');
    }, 1600);
  };
  const nextQuestion = () => {
    if (phase === 'question') {
      // skip remaining time
      endQuestion();
      setTimeout(() => goNext(), 1700);
    } else {
      goNext();
    }
  };
  const goNext = () => {
    if (qIndex + 1 >= ACTIVE_QUESTIONS.length) {
      setPhase('final');
      if (realtimeMode && dbGameId) {
        sb.from('games').update({ status: 'finished' }).eq('id', dbGameId).then(() => {});
      }
      return;
    }
    setQIndex((i) => i + 1);
    setPicked(null); setLockedAt(null);
    setQuestionStartedAt(Date.now());
    setPhase('question');
    if (realtimeMode && dbGameId) {
      sb.from('games')
        .update({ status: 'live', current_question_index: qIndex + 1, question_started_at: new Date().toISOString() })
        .eq('id', dbGameId)
        .then(() => {});
    }
  };
  const endGame = () => setPhase('final');

  // Stage routing for the player phone screen
  let phoneStage = meStage;
  if (phase === 'question') phoneStage = 'question';
  else if (phase === 'reveal' || phase === 'leaderboard') phoneStage = 'leaderboard';
  else if (phase === 'final') phoneStage = 'final';

  // Last result for the player
  const myAns = answers.find((a) => a.playerId === meId && a.questionId === currentQ?.id);

  return (
    <div style={{
      flex: 1, background: '#06070D', color: theme.text,
      fontFamily: '"Inter", system-ui, sans-serif',
      display: 'flex', flexDirection: 'column',
      backgroundImage: `radial-gradient(60% 40% at 20% 0%, ${theme.accent}10, transparent 70%), radial-gradient(60% 40% at 100% 100%, ${theme.accent2}10, transparent 70%)`,
    }}>
      <TopBar theme={theme} phase={phase} qIndex={qIndex} qTotal={ACTIVE_QUESTIONS.length} playerCount={players.length} roomCode={ROOM_CODE} title={quiz?.title} onBackToConsole={onBackToConsole} />

      <div style={{
        flex: 1,
        display: 'grid',
        gridTemplateColumns: viewMode === 'split' ? '1.5fr 1fr' : '1fr',
        gap: 28,
        padding: '20px 36px 40px',
        alignItems: 'stretch',
      }}>
        {/* Admin (desktop) */}
        {viewMode !== 'player' && (<div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <SectionLabel theme={theme} title="Admin · Desktop" sub="quiz.live/admin" dotColor="#FF4D6D" />
          <div style={{
            flex: 1, borderRadius: 14, overflow: 'hidden',
            border: `1px solid ${theme.panelLine}`,
            boxShadow: '0 30px 80px rgba(0,0,0,.5), 0 0 0 1px rgba(255,255,255,.04)',
            background: '#202124', minHeight: 640,
          }}>
            <ChromeWindow
              tabs={[{ title: 'Quiz Live · Admin' }]}
              activeIndex={0}
              url={`quiz.live/admin/${ROOM_CODE.toLowerCase()}`}
              width="100%"
              height="100%"
            >
              <div style={{ height: '100%', minHeight: 600 }}>
                {(phase === 'lobby') && (
                  <AdminLobby
                    theme={theme}
                    roomCode={ROOM_CODE}
                    players={players}
                    reactions={reactions}
                    onStart={startGame}
                    onSimulate={simulateOne}
                  />
                )}
                {(phase === 'question' || phase === 'reveal') && (
                  <AdminGame
                    theme={theme}
                    question={currentQ}
                    qIndex={qIndex}
                    qTotal={ACTIVE_QUESTIONS.length}
                    timeLeft={timeLeft}
                    duration={currentQ.duration}
                    players={players}
                    answers={answers}
                    onNext={nextQuestion}
                    onEnd={endGame}
                    isFinal={qIndex + 1 >= ACTIVE_QUESTIONS.length}
                  />
                )}
                {(phase === 'leaderboard' || phase === 'final') && (
                  <AdminLeaderboard
                    theme={theme}
                    players={players}
                    isFinal={phase === 'final'}
                    onNext={phase === 'final' ? null : nextQuestion}
                  />
                )}
              </div>
            </ChromeWindow>
          </div>
        </div>)}

        {/* Player (phone) */}
        {viewMode !== 'admin' && (<div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
          <SectionLabel theme={theme} title="Player · iPhone" sub={me ? `${me.name}` : 'Anika M.'} dotColor="#1ED760" full />
          <div style={{ marginTop: 4 }}>
            <IOSDevice width={360} height={780} dark>
              <div style={{ height: '100%', position: 'relative' }}>
                <AP mode="wait">
                  {phoneStage === 'join' && (
                    <M.div key="join" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }} style={{ height: '100%' }}>
                      <JoinScreen theme={theme} roomCode={ROOM_CODE} name={name} setName={setName} code={code} setCode={setCode} onJoin={onJoin} />
                    </M.div>
                  )}
                  {phoneStage === 'avatar' && (
                    <M.div key="avatar" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }} style={{ height: '100%' }}>
                      <AvatarSelect theme={theme} selectedId={selectedAvatar} onSelect={onSelectAvatar} onConfirm={onConfirmAvatar} />
                    </M.div>
                  )}
                  {phoneStage === 'lobby' && (
                    <M.div key="lobby" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }} style={{ height: '100%' }}>
                      <LobbyScreen theme={theme} players={players} me={me} onReact={onMyReact} recentReactions={reactions.slice(-6)} />
                    </M.div>
                  )}
                  {phoneStage === 'question' && currentQ && (
                    <M.div key="q" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }} style={{ height: '100%' }}>
                      <QuestionScreen
                        theme={theme}
                        question={currentQ}
                        qIndex={qIndex}
                        qTotal={ACTIVE_QUESTIONS.length}
                        timeLeft={timeLeft}
                        duration={currentQ.duration}
                        picked={picked}
                        onPick={onPick}
                        locked={picked !== null}
                        lastResult={myAns ? { isCorrect: myAns.isCorrect, points: myAns.points } : null}
                      />
                    </M.div>
                  )}
                  {(phoneStage === 'leaderboard' || phoneStage === 'final') && (
                    <M.div key="lb" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }} style={{ height: '100%' }}>
                      <LeaderboardScreen theme={theme} players={players} me={me} isFinal={phase === 'final'} />
                    </M.div>
                  )}
                </AP>
              </div>
            </IOSDevice>
          </div>
        </div>)}
      </div>

      <BottomBar theme={theme} phase={phase} onStart={startGame} onNext={nextQuestion} onEnd={endGame} canStart={players.length > 0} qIndex={qIndex} qTotal={ACTIVE_QUESTIONS.length} />

    </div>
  );
}

// ─────────────────────────────────────────────────────────────
function TopBar({ theme, phase, qIndex, qTotal, playerCount, roomCode, title, onBackToConsole }) {
  const phaseLabels = {
    lobby: 'In Lobby',
    question: `Question ${qIndex + 1}/${qTotal}`,
    reveal: 'Revealing answer',
    leaderboard: 'Leaderboard',
    final: 'Final results',
  };
  return (
    <header style={{
      padding: '18px 36px',
      borderBottom: `1px solid ${theme.panelLine}`,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      background: 'rgba(10,11,18,.4)', backdropFilter: 'blur(20px)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        {onBackToConsole && (
          <button onClick={onBackToConsole} style={{
            background: 'transparent', border: `1px solid ${theme.panelLine}`,
            color: theme.dim, padding: '6px 12px', borderRadius: 8, cursor: 'pointer',
            fontSize: 11, fontWeight: 600, fontFamily: 'inherit',
          }}>← Console</button>
        )}
        <div style={{
          width: 32, height: 32, borderRadius: 9,
          background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: '"Space Grotesk", system-ui', fontWeight: 800, fontSize: 16, color: '#0A0B12',
          boxShadow: `0 6px 20px ${theme.accent}55`,
        }}>Q</div>
        <div>
          <div style={{ fontFamily: '"Space Grotesk", system-ui', fontWeight: 700, fontSize: 17, letterSpacing: '-.01em' }}>
            Quiz<span style={{ color: theme.accent }}>.</span>Live <span style={{ fontWeight: 500, color: theme.dim, fontSize: 13, marginLeft: 6 }}>· {title || 'Havells IT Monthly'}</span>
          </div>
          <div style={{ fontSize: 11, color: theme.dim, fontFamily: '"JetBrains Mono", monospace', marginTop: 2 }}>
            split-screen demo · admin + player live
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <Pill theme={theme} dot={phase === 'lobby' ? '#1ED760' : '#FF4D6D'} label={phaseLabels[phase]} />
        <Pill theme={theme} dot={theme.accent} label={`${playerCount} players`} />
        <div style={{
          fontFamily: '"JetBrains Mono", monospace', fontSize: 12, color: theme.dim,
          padding: '4px 10px', borderRadius: 6,
          background: 'rgba(255,255,255,.04)', border: `1px solid ${theme.panelLine}`,
        }}>ROOM · {roomCode}</div>
      </div>
    </header>
  );
}

function Pill({ theme, dot, label }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      padding: '5px 12px', borderRadius: 999,
      background: 'rgba(255,255,255,.04)', border: `1px solid ${theme.panelLine}`,
    }}>
      <div style={{ width: 7, height: 7, borderRadius: '50%', background: dot, boxShadow: `0 0 8px ${dot}` }} />
      <span style={{ fontSize: 12, fontWeight: 600, color: theme.text }}>{label}</span>
    </div>
  );
}

function SectionLabel({ theme, title, sub, dotColor, full }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      marginBottom: 10, padding: '0 4px', width: full ? 360 : 'auto',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{ width: 6, height: 6, borderRadius: '50%', background: dotColor, boxShadow: `0 0 8px ${dotColor}` }} />
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.18em', color: theme.dim, textTransform: 'uppercase' }}>{title}</span>
      </div>
      <span style={{ fontSize: 11, color: theme.dim, fontFamily: '"JetBrains Mono", monospace' }}>{sub}</span>
    </div>
  );
}

function BottomBar({ theme, phase, onStart, onNext, onEnd, canStart, qIndex, qTotal }) {
  const isLast = qIndex + 1 >= qTotal;
  return (
    <footer style={{
      padding: '14px 36px', borderTop: `1px solid ${theme.panelLine}`,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
      background: 'rgba(10,11,18,.5)', backdropFilter: 'blur(20px)',
    }}>
      <div style={{ fontSize: 11, color: theme.dim, lineHeight: 1.5, maxWidth: 540 }}>
        <span style={{ color: theme.text, fontWeight: 600 }}>Demo controls</span> · This is a UI prototype. Backend is simulated; real impl wires every event over Supabase Realtime channels (see <span style={{ fontFamily: '"JetBrains Mono", monospace', color: theme.text }}>ARCHITECTURE.md</span>).
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        {phase === 'lobby' && (
          <DemoBtn theme={theme} primary disabled={!canStart} onClick={onStart}>Start Game ▶</DemoBtn>
        )}
        {phase === 'question' && (
          <DemoBtn theme={theme} primary onClick={onNext}>{isLast ? 'End Game' : 'Skip · Next →'}</DemoBtn>
        )}
        {phase === 'leaderboard' && (
          <DemoBtn theme={theme} primary onClick={onNext}>{isLast ? 'Show final' : 'Next question →'}</DemoBtn>
        )}
        {phase === 'final' && (
          <DemoBtn theme={theme} onClick={() => location.reload()}>Restart demo ↺</DemoBtn>
        )}
      </div>
    </footer>
  );
}

function DemoBtn({ theme, primary, disabled, onClick, children }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        height: 38, padding: '0 18px', borderRadius: 10, border: 0,
        background: primary && !disabled
          ? `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`
          : 'rgba(255,255,255,.05)',
        color: primary && !disabled ? '#0A0B12' : (disabled ? theme.dim : theme.text),
        fontSize: 12, fontWeight: 700, letterSpacing: '.04em',
        fontFamily: '"Space Grotesk", system-ui',
        cursor: disabled ? 'default' : 'pointer',
        boxShadow: primary && !disabled ? `0 8px 22px ${theme.accent}44` : 'none',
        border: primary && !disabled ? 0 : `1px solid ${theme.panelLine}`,
      }}
    >{children}</button>
  );
}

// Admin leaderboard (between rounds + final)
function AdminLeaderboard({ theme, players, isFinal, onNext }) {
  const ranked = [...players].sort((a, b) => b.score - a.score);
  const top3 = ranked.slice(0, 3);
  const rest = ranked.slice(3);

  return (
    <div style={{
      height: '100%', padding: 32, color: theme.text,
      background: `radial-gradient(80% 60% at 50% 0%, ${theme.accent}22, transparent 70%), ${theme.bg}`,
      display: 'flex', flexDirection: 'column', gap: 20, overflow: 'auto',
    }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.2em', color: theme.accent, textTransform: 'uppercase' }}>
          {isFinal ? 'Final standings' : 'Leaderboard · Round complete'}
        </div>
        <h1 style={{
          fontFamily: '"Space Grotesk", system-ui', fontWeight: 700,
          fontSize: 38, color: theme.text, margin: '6px 0 0', letterSpacing: '-.02em',
        }}>{isFinal ? '🏆 Champions' : 'Standings'}</h1>
      </div>

      {/* Big podium */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, alignItems: 'end', maxWidth: 720, margin: '0 auto', width: '100%' }}>
        {[1, 0, 2].map((podiumIdx) => {
          const p = top3[podiumIdx];
          if (!p) return <div key={podiumIdx} />;
          const ch = CHARACTERS.find((c) => c.id === p.avatarId);
          const heights = [200, 150, 120];
          const medals = ['🥇', '🥈', '🥉'];
          const colors = ['#FFD24D', '#C8C8D0', '#D4924A'];
          return (
            <M.div key={p.id} layout
              initial={{ y: 30, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1 * podiumIdx, type: 'spring', stiffness: 240, damping: 22 }}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}
            >
              <div style={{ fontSize: 36 }}>{medals[podiumIdx]}</div>
              <AvatarChip ch={ch} size={80} ring />
              <div style={{ fontSize: 16, fontWeight: 700, color: theme.text, marginTop: 4 }}>{p.name}</div>
              <div style={{ fontSize: 12, color: theme.dim }}>{ch?.name}</div>
              <div style={{
                fontFamily: '"JetBrains Mono", monospace', fontSize: 22, fontWeight: 800,
                color: colors[podiumIdx], textShadow: `0 0 16px ${colors[podiumIdx]}66`,
              }}>{p.score} pts</div>
              <div style={{
                width: '100%', height: heights[podiumIdx], borderRadius: '12px 12px 0 0',
                background: `linear-gradient(180deg, ${colors[podiumIdx]}55 0%, ${colors[podiumIdx]}10 100%)`,
                border: `1px solid ${colors[podiumIdx]}66`, borderBottom: 0,
                display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
                paddingTop: 12, fontSize: 38, fontWeight: 800,
                fontFamily: '"Space Grotesk", system-ui', color: colors[podiumIdx],
              }}>{podiumIdx + 1}</div>
            </M.div>
          );
        })}
      </div>

      {/* Rest, in 2 columns */}
      {rest.length > 0 && (
        <div style={{ maxWidth: 720, margin: '0 auto', width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {rest.map((p, i) => {
            const ch = CHARACTERS.find((c) => c.id === p.avatarId);
            return (
              <M.div key={p.id} layout
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '8px 12px', borderRadius: 10,
                  background: 'rgba(255,255,255,.025)', border: `1px solid ${theme.panelLine}`,
                }}
              >
                <div style={{ width: 22, fontSize: 12, fontWeight: 700, color: theme.dim, fontFamily: '"JetBrains Mono", monospace', textAlign: 'center' }}>{i + 4}</div>
                <AvatarChip ch={ch} size={30} glow={false} />
                <div style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 600, color: theme.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                <div style={{ fontFamily: '"JetBrains Mono", monospace', fontSize: 13, fontWeight: 700, color: theme.text }}>{p.score}</div>
              </M.div>
            );
          })}
        </div>
      )}

      {!isFinal && onNext && (
        <div style={{ textAlign: 'center', marginTop: 'auto', paddingTop: 8 }}>
          <button onClick={onNext} style={{
            height: 50, padding: '0 28px', borderRadius: 12, border: 0,
            background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
            color: '#0A0B12', fontSize: 14, fontWeight: 700, cursor: 'pointer',
            fontFamily: '"Space Grotesk", system-ui', letterSpacing: '.06em',
            boxShadow: `0 12px 28px ${theme.accent}44`,
          }}>NEXT QUESTION →</button>
        </div>
      )}
    </div>
  );
}

window.AdminLeaderboard = AdminLeaderboard;
ReactDOM.createRoot(document.getElementById('root')).render(<Root />);
