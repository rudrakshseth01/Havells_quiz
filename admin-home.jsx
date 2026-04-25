// admin-home.jsx — Admin console: quiz list, editor, room code generator.
// Self-contained: holds its own quiz library state in localStorage.

const AHM = window.Motion.motion;
const { useState: ahUseState, useEffect: ahUseEffect, useMemo: ahUseMemo } = React;
const { useState: ahUseState2, useEffect: ahUseEffect2 } = React;

const STORAGE_KEY_PREFIX = 'quizlive.library.v3:';
const SEEDED_USER = 'Rohit Agarwal';

function libraryKey(userName) {
  return STORAGE_KEY_PREFIX + (userName || '').toLowerCase().trim();
}

// ── seed library ────────────────────────────────────────────────────────────
function seedLibrary() {
  return [
    {
      id: 'q-itm-aug',
      title: 'IT Monthly · August Edition',
      description: 'General knowledge round for the August all-hands.',
      roomCode: 'HVL247',
      status: 'scheduled',     // draft | scheduled | live | finished
      scheduledFor: '2025-08-28T16:00',
      createdAt: '2025-08-12',
      questions: [
        { id: 1, text: 'Which protocol is primarily used for secure shell access to remote servers?', options: ['FTP', 'SSH', 'SMTP', 'POP3'], correct: 1, duration: 20 },
        { id: 2, text: 'What does the acronym "API" stand for?', options: ['Automated Process Interface', 'Advanced Program Integration', 'Application Programming Interface', 'Application Performance Indicator'], correct: 2, duration: 20 },
        { id: 3, text: 'Which of these is NOT a NoSQL database?', options: ['MongoDB', 'Redis', 'PostgreSQL', 'Cassandra'], correct: 2, duration: 18 },
        { id: 4, text: 'In networking, what does DNS resolve?', options: ['IP addresses to MAC addresses', 'Domain names to IP addresses', 'URLs to HTML', 'Ports to services'], correct: 1, duration: 20 },
        { id: 5, text: 'Which HTTP status code indicates "Not Found"?', options: ['200', '301', '404', '503'], correct: 2, duration: 15 },
      ],
    },
    {
      id: 'q-security-101',
      title: 'Security 101 · Onboarding',
      description: 'Mandatory infosec quiz for new joiners.',
      roomCode: 'SEC931',
      status: 'draft',
      scheduledFor: null,
      createdAt: '2025-07-30',
      questions: [
        { id: 1, text: 'What is the strongest defense against phishing?', options: ['Antivirus', 'Awareness training', 'Firewalls', 'VPN'], correct: 1, duration: 20 },
        { id: 2, text: 'MFA stands for…', options: ['Multi-Format Authentication', 'Multi-Factor Authentication', 'Mandatory File Access', 'Master Firewall Auth'], correct: 1, duration: 15 },
        { id: 3, text: 'A safe password should be at least…', options: ['6 characters', '8 characters', '12 characters', '4 characters'], correct: 2, duration: 15 },
      ],
    },
    {
      id: 'q-cloud-trivia',
      title: 'Cloud Trivia · Lunch & Learn',
      description: 'Quick 4-question warm-up.',
      roomCode: 'CLD088',
      status: 'finished',
      scheduledFor: '2025-08-05T13:00',
      createdAt: '2025-08-01',
      questions: [
        { id: 1, text: 'Which AWS service is object storage?', options: ['EC2', 'S3', 'RDS', 'Lambda'], correct: 1, duration: 18 },
        { id: 2, text: 'IaaS stands for…', options: ['Infra as Service', 'Internet as Server', 'Integration as Suite', 'Internal API Service'], correct: 0, duration: 15 },
        { id: 3, text: 'Kubernetes orchestrates…', options: ['VMs', 'Containers', 'Databases', 'Networks'], correct: 1, duration: 18 },
        { id: 4, text: 'A CDN improves…', options: ['Security', 'Latency', 'Storage', 'Compilation'], correct: 1, duration: 15 },
      ],
    },
    {
      id: 'q-havells-history',
      title: 'Know Your Havells · Heritage Round',
      description: 'Test how well the team knows our 60-year journey.',
      roomCode: 'HVH512',
      status: 'finished',
      scheduledFor: '2025-09-12T15:30',
      createdAt: '2025-09-02',
      questions: [
        { id: 1, text: 'In which year was Havells India founded?', options: ['1958', '1971', '1983', '1995'], correct: 1, duration: 18 },
        { id: 2, text: 'Who is the founder of Havells?', options: ['Anil Gupta', 'Qimat Rai Gupta', 'Surjit Gupta', 'Harish Gupta'], correct: 1, duration: 18 },
        { id: 3, text: 'Where is Havells headquartered?', options: ['Mumbai', 'Bengaluru', 'Noida', 'Chennai'], correct: 2, duration: 15 },
        { id: 4, text: 'Which iconic brand did Havells acquire in 2007?', options: ['Crompton', 'Sylvania', 'Bajaj', 'Philips'], correct: 1, duration: 20 },
        { id: 5, text: 'Havells\' tagline is…', options: ['Built on Trust', 'Hawa Badlegi', 'Power of Light', 'Made for Life'], correct: 1, duration: 15 },
      ],
    },
    {
      id: 'q-product-launch',
      title: 'Product Launch Bingo · Q4',
      description: 'Sales kickoff warm-up — five questions, fast pace.',
      roomCode: 'PLB409',
      status: 'scheduled',
      scheduledFor: '2026-05-02T11:00',
      createdAt: '2026-04-18',
      questions: [
        { id: 1, text: 'Which segment posted the highest YoY growth last quarter?', options: ['Switchgear', 'Lighting', 'Cables', 'Consumer Durables'], correct: 3, duration: 20 },
        { id: 2, text: 'The new BLDC fan range is branded under…', options: ['Stealth', 'Stealth Air', 'EcoStealth', 'AirFlow Pro'], correct: 0, duration: 15 },
        { id: 3, text: 'What is the headline efficiency rating of our 2026 water-heater line?', options: ['3-star', '4-star', '5-star', 'Unrated'], correct: 2, duration: 15 },
        { id: 4, text: 'Which channel saw the largest dealer onboarding push?', options: ['E-commerce', 'Modern Trade', 'Tier-3 Distribution', 'Institutional'], correct: 2, duration: 20 },
        { id: 5, text: 'The Q4 spokesperson for the brand campaign is…', options: ['Virat Kohli', 'Ranveer Singh', 'Deepika Padukone', 'M.S. Dhoni'], correct: 1, duration: 15 },
      ],
    },
    {
      id: 'q-fun-friday',
      title: 'Fun Friday · Bollywood Edition',
      description: 'Light-hearted music & movies trivia for the team off-site.',
      roomCode: 'FUN603',
      status: 'draft',
      scheduledFor: null,
      createdAt: '2026-04-22',
      questions: [
        { id: 1, text: 'Which film won Best Picture at the 2024 Filmfare Awards?', options: ['Animal', '12th Fail', 'Jawan', 'Rocky Aur Rani Kii Prem Kahaani'], correct: 1, duration: 20 },
        { id: 2, text: 'A.R. Rahman composed the soundtrack for…', options: ['Lagaan', 'Dilwale Dulhania Le Jayenge', 'Kabhi Khushi Kabhie Gham', 'Krrish'], correct: 0, duration: 18 },
        { id: 3, text: 'Which actor is known as the "King of Bollywood"?', options: ['Aamir Khan', 'Salman Khan', 'Shah Rukh Khan', 'Akshay Kumar'], correct: 2, duration: 12 },
        { id: 4, text: '"Sholay" was released in which year?', options: ['1971', '1975', '1978', '1982'], correct: 1, duration: 18 },
      ],
    },
  ];
}

function loadLibrary(userName) {
  const key = libraryKey(userName);
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  // Only the demo account gets seeded sample quizzes; new accounts start empty.
  const seeded = userName === SEEDED_USER ? seedLibrary() : [];
  try { localStorage.setItem(key, JSON.stringify(seeded)); } catch (e) {}
  return seeded;
}

function saveLibrary(userName, list) {
  try { localStorage.setItem(libraryKey(userName), JSON.stringify(list)); } catch (e) {}
}

function newRoomCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const a = letters[Math.floor(Math.random() * letters.length)];
  const b = letters[Math.floor(Math.random() * letters.length)];
  const c = letters[Math.floor(Math.random() * letters.length)];
  const d = String(Math.floor(100 + Math.random() * 900));
  return `${a}${b}${c}${d}`;
}

function emptyQuiz() {
  return {
    id: `q-${Date.now()}`,
    title: 'Untitled Quiz',
    description: '',
    roomCode: newRoomCode(),
    status: 'draft',
    scheduledFor: null,
    createdAt: new Date().toISOString().slice(0, 10),
    questions: [emptyQuestion(1)],
  };
}
function emptyQuestion(id) {
  return { id, text: '', options: ['', '', '', ''], correct: 0, duration: 20 };
}

// ── statuses ────────────────────────────────────────────────────────────────
const STATUS = {
  draft:     { label: 'Draft',     dot: '#A4A8B8', bg: 'rgba(255,255,255,.06)' },
  scheduled: { label: 'Scheduled', dot: '#5BD0FF', bg: 'rgba(91,208,255,.12)' },
  live:      { label: 'Live now',  dot: '#FF4D6D', bg: 'rgba(255,77,109,.12)' },
  finished:  { label: 'Finished',  dot: '#1ED760', bg: 'rgba(30,215,96,.10)' },
};

// ─────────────────────────────────────────────────────────────────────────────
// AdminConsole — root component
// ─────────────────────────────────────────────────────────────────────────────
function AdminConsole({ theme, onLaunchGame }) {
  const [user, setUser] = ahUseState(() => window.QuizLiveAuth.loadSession());
  const [lib, setLib] = ahUseState(() => user ? loadLibrary(user.name) : []);
  const [view, setView] = ahUseState({ kind: 'home' }); // home | edit | view | results | launch
  const [showChangePw, setShowChangePw] = ahUseState(false);

  // Persist library scoped to the current user.
  ahUseEffect(() => {
    if (user) saveLibrary(user.name, lib);
  }, [lib, user]);

  // Reload library whenever the active user changes (sign in / sign out).
  ahUseEffect(() => {
    if (user) {
      setLib(loadLibrary(user.name));
      setView({ kind: 'home' });
    } else {
      setLib([]);
    }
  }, [user && user.name]);

  // Gate the whole console behind auth.
  if (!user) {
    return <AuthScreen theme={theme} onAuthed={setUser} />;
  }

  const handleSignOut = () => {
    window.QuizLiveAuth.signOut();
    setUser(null);
    setView({ kind: 'home' });
  };

  // Title duplicate-check (case-insensitive, trimmed). Returns error string or null.
  const titleConflict = (id, title) => {
    const t = (title || '').trim().toLowerCase();
    if (!t) return null;
    const dup = lib.find((q) => q.id !== id && (q.title || '').trim().toLowerCase() === t);
    return dup ? `A quiz named "${dup.title}" already exists.` : null;
  };

  const updateQuiz = (id, patch) => {
    setLib((l) => l.map((q) => q.id === id ? { ...q, ...patch } : q));
  };
  const removeQuiz = (id) => {
    if (!confirm('Delete this quiz? This cannot be undone.')) return;
    setLib((l) => l.filter((q) => q.id !== id));
    setView({ kind: 'home' });
  };
  const createQuiz = () => {
    const q = emptyQuiz();
    // Ensure the seeded "Untitled Quiz" title is unique on first save.
    const baseTitle = q.title;
    let n = 1, candidate = baseTitle;
    while (lib.some((x) => x.title.toLowerCase() === candidate.toLowerCase())) {
      n += 1; candidate = `${baseTitle} ${n}`;
    }
    q.title = candidate;
    setLib((l) => [q, ...l]);
    setView({ kind: 'edit', id: q.id });
  };
  const duplicateQuiz = (id) => {
    const orig = lib.find((q) => q.id === id);
    if (!orig) return;
    // Generate a non-clashing title for the copy.
    let base = `${orig.title} (copy)`, candidate = base, n = 1;
    while (lib.some((x) => x.title.toLowerCase() === candidate.toLowerCase())) {
      n += 1; candidate = `${base} ${n}`;
    }
    const copy = { ...orig, id: `q-${Date.now()}`, title: candidate, roomCode: newRoomCode(), status: 'draft', scheduledFor: null, createdAt: new Date().toISOString().slice(0, 10) };
    setLib((l) => [copy, ...l]);
    setView({ kind: 'edit', id: copy.id });
  };

  const editing = view.kind === 'edit' || view.kind === 'view' ? lib.find((q) => q.id === view.id) : null;
  const launching = view.kind === 'launch' ? lib.find((q) => q.id === view.id) : null;
  const showingResults = view.kind === 'results' ? lib.find((q) => q.id === view.id) : null;

  return (
    <div style={{
      minHeight: '100%', background: theme.bg, color: theme.text,
      backgroundImage: `radial-gradient(60% 40% at 0% 0%, ${theme.accent}15, transparent 70%), radial-gradient(60% 40% at 100% 100%, ${theme.accent2}12, transparent 70%)`,
      paddingBottom: 60,
    }}>
      <ConsoleHeader theme={theme} view={view} onHome={() => setView({ kind: 'home' })}
        editing={editing || showingResults}
        user={user}
        onSignOut={handleSignOut}
        onChangePassword={() => setShowChangePw(true)}
      />

      {view.kind === 'home' && (
        <QuizLibrary
          theme={theme} lib={lib}
          onNew={createQuiz}
          onEdit={(id) => setView({ kind: 'edit', id })}
          onView={(id) => setView({ kind: 'view', id })}
          onResults={(id) => setView({ kind: 'results', id })}
          onLaunch={(id) => setView({ kind: 'launch', id })}
          onDuplicate={duplicateQuiz}
          onDelete={removeQuiz}
        />
      )}

      {(view.kind === 'edit' || view.kind === 'view') && editing && (
        <QuizEditor
          theme={theme} quiz={editing}
          readOnly={view.kind === 'view' || editing.status === 'finished'}
          titleError={titleConflict(editing.id, editing.title)}
          onChange={(patch) => updateQuiz(editing.id, patch)}
          onDelete={() => removeQuiz(editing.id)}
          onLaunch={() => setView({ kind: 'launch', id: editing.id })}
          onBack={() => setView({ kind: 'home' })}
        />
      )}

      {view.kind === 'results' && showingResults && (
        <QuizResults
          theme={theme} quiz={showingResults}
          onBack={() => setView({ kind: 'home' })}
        />
      )}

      {view.kind === 'launch' && launching && (
        <LaunchModal
          theme={theme} quiz={launching}
          onClose={() => setView({ kind: 'home' })}
          onRegenerate={() => updateQuiz(launching.id, { roomCode: newRoomCode() })}
          onGoLive={() => {
            updateQuiz(launching.id, { status: 'live' });
            onLaunchGame && onLaunchGame(launching);
          }}
        />
      )}

      {showChangePw && <ChangePasswordModal theme={theme} onClose={() => setShowChangePw(false)} />}
    </div>
  );
}

// ── Header / breadcrumb ─────────────────────────────────────────────────────
function ConsoleHeader({ theme, view, onHome, editing, user, onSignOut, onChangePassword }) {
  return (
    <div style={{
      padding: '24px 40px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 13 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 30, height: 30, borderRadius: 8,
            background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: '"Space Grotesk", system-ui', fontWeight: 800, color: '#0A0B12',
            boxShadow: `0 6px 18px ${theme.accent}55`,
          }}>Q</div>
          <span style={{ fontFamily: '"Space Grotesk", system-ui', fontWeight: 700, fontSize: 15, letterSpacing: '-.01em' }}>
            Quiz<span style={{ color: theme.accent }}>.</span>Live <span style={{ color: theme.dim, fontWeight: 500 }}>· Admin</span>
          </span>
        </div>
        <span style={{ color: theme.dim }}>/</span>
        <button onClick={onHome} style={{
          background: 'transparent', border: 0, padding: 0, color: view.kind === 'home' ? theme.text : theme.dim,
          fontFamily: 'inherit', fontSize: 13, fontWeight: 600, cursor: 'pointer',
        }}>My quizzes</button>
        {(view.kind === 'edit' || view.kind === 'view') && editing && (
          <>
            <span style={{ color: theme.dim }}>/</span>
            <span style={{ color: theme.text, fontWeight: 600, maxWidth: 380, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{editing.title || 'Untitled'}</span>
            {view.kind === 'view' && (
              <span style={{
                fontSize: 10, fontWeight: 700, letterSpacing: '.16em', color: theme.dim,
                padding: '3px 7px', borderRadius: 5, border: `1px solid ${theme.panelLine}`, marginLeft: 4,
              }}>READ-ONLY</span>
            )}
          </>
        )}
        {view.kind === 'results' && editing && (
          <>
            <span style={{ color: theme.dim }}>/</span>
            <span style={{ color: theme.text, fontWeight: 600, maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{editing.title || 'Untitled'}</span>
            <span style={{ color: theme.dim }}>/</span>
            <span style={{ color: theme.accent, fontWeight: 600 }}>Results</span>
          </>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {user && (
          <AccountMenu theme={theme} user={user}
            onSignOut={onSignOut}
            onChangePassword={onChangePassword}
          />
        )}
      </div>
    </div>
  );
}

// ── Library list ────────────────────────────────────────────────────────────
function QuizLibrary({ theme, lib, onNew, onEdit, onView, onResults, onLaunch, onDuplicate, onDelete }) {
  const [filter, setFilter] = ahUseState('all');
  const [query, setQuery] = ahUseState('');

  const filtered = ahUseMemo(() => {
    return lib.filter((q) => {
      if (filter !== 'all' && q.status !== filter) return false;
      if (query && !q.title.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
  }, [lib, filter, query]);

  return (
    <div style={{ padding: '32px 40px 0', maxWidth: 1240, margin: '0 auto' }}>
      {/* Hero */}
      <div style={{
        display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between',
        gap: 16, marginBottom: 28, flexWrap: 'wrap',
      }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.2em', color: theme.accent, textTransform: 'uppercase' }}>
            Welcome back
          </div>
          <h1 style={{
            fontFamily: '"Space Grotesk", system-ui', fontWeight: 700,
            fontSize: 38, color: theme.text, margin: '6px 0 6px', letterSpacing: '-.02em',
          }}>My quizzes</h1>
          <div style={{ fontSize: 14, color: theme.dim, maxWidth: 540 }}>
            Build a quiz, schedule it for the next session, and launch a live room when you're ready.
          </div>
        </div>
        <button onClick={onNew} style={{
          height: 46, padding: '0 22px', borderRadius: 12, border: 0,
          background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
          color: '#0A0B12', fontSize: 13, fontWeight: 700, cursor: 'pointer',
          fontFamily: '"Space Grotesk", system-ui', letterSpacing: '.04em',
          boxShadow: `0 12px 30px ${theme.accent}44`,
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span style={{ fontSize: 16, lineHeight: 1 }}>+</span> NEW QUIZ
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 22 }}>
        <StatCard theme={theme} label="Total quizzes" value={lib.length} />
        <StatCard theme={theme} label="Drafts" value={lib.filter((q) => q.status === 'draft').length} />
        <StatCard theme={theme} label="Scheduled" value={lib.filter((q) => q.status === 'scheduled').length} />
        <StatCard theme={theme} label="Total questions" value={lib.reduce((n, q) => n + q.questions.length, 0)} />
      </div>

      {/* Filters */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14,
        padding: '10px 12px', borderRadius: 12,
        background: 'rgba(255,255,255,.025)', border: `1px solid ${theme.panelLine}`,
      }}>
        <input
          value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="Search quizzes…"
          style={{
            flex: 1, height: 34, padding: '0 12px', borderRadius: 8, border: 0,
            background: 'transparent', color: theme.text, fontSize: 13, outline: 'none',
            fontFamily: 'inherit',
          }}
        />
        <div style={{ display: 'flex', gap: 4 }}>
          {['all', 'draft', 'scheduled', 'live', 'finished'].map((s) => (
            <button key={s} onClick={() => setFilter(s)} style={{
              height: 30, padding: '0 12px', borderRadius: 7, border: 0, cursor: 'pointer',
              background: filter === s ? `${theme.accent}22` : 'transparent',
              color: filter === s ? theme.accent : theme.dim,
              fontSize: 12, fontWeight: 600, fontFamily: 'inherit', textTransform: 'capitalize',
            }}>{s}</button>
          ))}
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <EmptyState theme={theme} onNew={onNew} isFresh={lib.length === 0} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map((q) => (
            <QuizRow key={q.id} theme={theme} quiz={q}
              onEdit={() => onEdit(q.id)}
              onView={() => onView(q.id)}
              onResults={() => onResults(q.id)}
              onLaunch={() => onLaunch(q.id)}
              onDuplicate={() => onDuplicate(q.id)}
              onDelete={() => onDelete(q.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ theme, label, value }) {
  return (
    <div style={{
      padding: 16, borderRadius: 12,
      background: 'rgba(255,255,255,.025)', border: `1px solid ${theme.panelLine}`,
    }}>
      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.18em', color: theme.dim, textTransform: 'uppercase' }}>{label}</div>
      <div style={{
        fontFamily: '"Space Grotesk", system-ui', fontWeight: 700,
        fontSize: 32, color: theme.text, marginTop: 4, letterSpacing: '-.02em',
      }}>{value}</div>
    </div>
  );
}

function QuizRow({ theme, quiz, onEdit, onView, onResults, onLaunch, onDuplicate, onDelete }) {
  const st = STATUS[quiz.status];
  const isFinished = quiz.status === 'finished';
  return (
    <AHM.div layout
      whileHover={{ y: -2 }}
      style={{
        display: 'grid', gridTemplateColumns: '1.5fr 120px 110px 130px auto', gap: 14,
        alignItems: 'center', padding: '16px 18px', borderRadius: 14,
        background: 'rgba(255,255,255,.025)', border: `1px solid ${theme.panelLine}`,
      }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: theme.text, marginBottom: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {quiz.title || 'Untitled'}
        </div>
        <div style={{ fontSize: 12, color: theme.dim, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {quiz.description || '—'}
        </div>
      </div>

      <div>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 7,
          padding: '4px 10px', borderRadius: 999, background: st.bg,
        }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: st.dot, boxShadow: `0 0 6px ${st.dot}` }} />
          <span style={{ fontSize: 11, fontWeight: 700, color: theme.text, letterSpacing: '.04em' }}>{st.label}</span>
        </div>
      </div>

      <div style={{ fontSize: 12, color: theme.dim }}>
        <div style={{ fontFamily: '"JetBrains Mono", monospace', color: theme.text, fontSize: 13, fontWeight: 700 }}>
          {quiz.questions.length} <span style={{ color: theme.dim, fontWeight: 500 }}>questions</span>
        </div>
        <div style={{ marginTop: 2 }}>~{Math.round(quiz.questions.reduce((s, q) => s + (q.duration || 20), 0) / 60) || '<1'} min</div>
      </div>

      <div>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.18em', color: theme.dim, textTransform: 'uppercase', marginBottom: 2 }}>Room</div>
        <div style={{
          fontFamily: '"JetBrains Mono", monospace', fontSize: 14, fontWeight: 700, color: theme.accent,
          letterSpacing: '.08em',
        }}>{quiz.roomCode}</div>
      </div>

      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', alignItems: 'center' }}>
        {/* Primary action — depends on status. Same chrome as the other row buttons. */}
        {isFinished ? (
          <RowBtn theme={theme} onClick={onResults} icon="📊" label="Results" />
        ) : (
          <RowBtn theme={theme} onClick={onEdit} icon="✎" label="Edit" />
        )}
        <RowBtn theme={theme} onClick={onDuplicate} icon="⎘" label="Duplicate" />
        <RowBtn theme={theme} onClick={onDelete} icon="✕" label="Delete" danger />

        <button onClick={onLaunch} disabled={quiz.questions.length === 0 || isFinished} style={{
          height: 36, padding: '0 16px', borderRadius: 9, border: 0,
          background: (quiz.questions.length === 0 || isFinished) ? 'rgba(255,255,255,.05)' :
            `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
          color: (quiz.questions.length === 0 || isFinished) ? theme.dim : '#0A0B12',
          fontSize: 12, fontWeight: 700,
          cursor: (quiz.questions.length === 0 || isFinished) ? 'default' : 'pointer',
          fontFamily: '"Space Grotesk", system-ui', letterSpacing: '.04em',
          boxShadow: (quiz.questions.length === 0 || isFinished) ? 'none' : `0 6px 16px ${theme.accent}44`,
          marginLeft: 4,
        }}>LAUNCH ▸</button>
      </div>
    </AHM.div>
  );
}

function PillBtn({ theme, onClick, icon, label, tone }) {
  const accent = tone === 'emerald' ? '#1ED760' : theme.accent;
  return (
    <button onClick={onClick} style={{
      height: 36, padding: '0 14px', borderRadius: 9,
      background: `${accent}14`, border: `1px solid ${accent}55`,
      color: accent, cursor: 'pointer',
      fontSize: 12, fontWeight: 700, fontFamily: '"Space Grotesk", system-ui',
      display: 'flex', alignItems: 'center', gap: 6, letterSpacing: '.04em',
    }}>
      <span style={{ fontSize: 13 }}>{icon}</span>{label}
    </button>
  );
}

function RowBtn({ theme, onClick, icon, label, danger }) {
  return (
    <button onClick={onClick} title={label} style={{
      width: 36, height: 36, borderRadius: 9,
      background: 'transparent', border: `1px solid ${theme.panelLine}`,
      color: danger ? '#FF6B7A' : theme.dim, cursor: 'pointer',
      fontSize: 14, fontFamily: 'inherit',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>{icon}</button>
  );
}

function EmptyState({ theme, onNew, isFresh }) {
  return (
    <div style={{
      padding: '56px 24px', borderRadius: 16, textAlign: 'center',
      background: 'rgba(255,255,255,.02)', border: `1px dashed ${theme.panelLine}`,
    }}>
      <div style={{ fontSize: 44, marginBottom: 10 }}>{isFresh ? '👋' : '🎯'}</div>
      <div style={{ fontFamily: '"Space Grotesk", system-ui', fontWeight: 700, fontSize: 20, marginBottom: 6, letterSpacing: '-.01em' }}>
        {isFresh ? 'Welcome to Quiz.Live' : 'No quizzes match your filter'}
      </div>
      <div style={{ fontSize: 13, color: theme.dim, marginBottom: 22, maxWidth: 380, margin: '0 auto 22px' }}>
        {isFresh
          ? 'You don’t have any quizzes yet. Create your first one — add questions, share the room code, and play live with your team.'
          : 'Try clearing the search or create a new one to get started.'}
      </div>
      <button onClick={onNew} style={{
        height: 44, padding: '0 26px', borderRadius: 11, border: 0,
        background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
        color: '#0A0B12', fontSize: 13, fontWeight: 700, cursor: 'pointer',
        fontFamily: '"Space Grotesk", system-ui', letterSpacing: '.04em',
        boxShadow: `0 8px 22px ${theme.accent}44`,
      }}>+ {isFresh ? 'CREATE YOUR FIRST QUIZ' : 'NEW QUIZ'}</button>
    </div>
  );
}

// ── Editor ──────────────────────────────────────────────────────────────────
function QuizEditor({ theme, quiz, onChange, onDelete, onLaunch, onBack, readOnly, titleError }) {
  const [activeQ, setActiveQ] = ahUseState(0);
  const q = quiz.questions[activeQ];
  const totalSec = quiz.questions.reduce((s, q) => s + (q.duration || 20), 0);

  const isValid = !titleError && quiz.questions.length > 0 && quiz.questions.every((q) =>
    q.text.trim() && q.options.every((o) => o.trim())
  );

  // No-op handlers when read-only
  const updateQuestion = (idx, patch) => {
    if (readOnly) return;
    const next = quiz.questions.map((qq, i) => i === idx ? { ...qq, ...patch } : qq);
    onChange({ questions: next });
  };
  const updateOption = (qIdx, oIdx, val) => {
    if (readOnly) return;
    const next = quiz.questions.map((qq, i) => {
      if (i !== qIdx) return qq;
      const opts = qq.options.slice();
      opts[oIdx] = val;
      return { ...qq, options: opts };
    });
    onChange({ questions: next });
  };
  const addQuestion = () => {
    if (readOnly) return;
    const next = [...quiz.questions, emptyQuestion(quiz.questions.length + 1)];
    onChange({ questions: next });
    setActiveQ(next.length - 1);
  };
  const removeQuestion = (idx) => {
    if (readOnly) return;
    if (quiz.questions.length <= 1) return;
    const next = quiz.questions.filter((_, i) => i !== idx);
    onChange({ questions: next });
    setActiveQ(Math.max(0, Math.min(activeQ, next.length - 1)));
  };

  return (
    <div style={{ padding: '24px 40px', maxWidth: 1240, margin: '0 auto' }}>
      {/* Read-only banner */}
      {readOnly && (
        <div style={{
          marginBottom: 16, padding: '12px 16px', borderRadius: 10,
          background: 'rgba(91,208,255,.10)', border: '1px solid rgba(91,208,255,.35)',
          fontSize: 12, color: '#5BD0FF', display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <span style={{ fontSize: 16 }}>👁</span>
          <span>
            <strong style={{ color: '#9FE3FF' }}>View mode</strong>
            {quiz.status === 'finished'
              ? ' — this quiz is finished and locked. Duplicate it to create an editable copy.'
              : ' — read-only. Use the Edit action from the library to modify this quiz.'}
          </span>
        </div>
      )}

      {/* Toolbar */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: 12, marginBottom: 20, flexWrap: 'wrap',
      }}>
        <button onClick={onBack} style={{
          background: 'transparent', border: 0, color: theme.dim, fontSize: 13, fontWeight: 600,
          fontFamily: 'inherit', cursor: 'pointer', padding: '6px 0',
        }}>← Back to library</button>

        {!readOnly && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={onDelete} style={{
              height: 38, padding: '0 14px', borderRadius: 10, border: `1px solid ${theme.panelLine}`,
              background: 'transparent', color: '#FF6B7A', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
            }}>Delete</button>
            <button disabled={!isValid} onClick={onLaunch} style={{
              height: 38, padding: '0 22px', borderRadius: 10, border: 0,
              background: isValid
                ? `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`
                : 'rgba(255,255,255,.05)',
              color: isValid ? '#0A0B12' : theme.dim,
              fontSize: 12, fontWeight: 700, cursor: isValid ? 'pointer' : 'default',
              fontFamily: '"Space Grotesk", system-ui', letterSpacing: '.04em',
              boxShadow: isValid ? `0 8px 22px ${theme.accent}44` : 'none',
            }}>LAUNCH GAME ▸</button>
          </div>
        )}

        {/* In Details (view) mode for non-finished quizzes, still expose Launch. */}
        {readOnly && quiz.status !== 'finished' && (
          <button disabled={!isValid} onClick={onLaunch} style={{
            height: 38, padding: '0 22px', borderRadius: 10, border: 0,
            background: isValid
              ? `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`
              : 'rgba(255,255,255,.05)',
            color: isValid ? '#0A0B12' : theme.dim,
            fontSize: 12, fontWeight: 700, cursor: isValid ? 'pointer' : 'default',
            fontFamily: '"Space Grotesk", system-ui', letterSpacing: '.04em',
            boxShadow: isValid ? `0 8px 22px ${theme.accent}44` : 'none',
          }}>LAUNCH GAME ▸</button>
        )}
      </div>

      {/* Title block */}
      <div style={{
        padding: 22, borderRadius: 14,
        background: 'rgba(255,255,255,.025)', border: `1px solid ${theme.panelLine}`,
        marginBottom: 18,
      }}>
        <input
          value={quiz.title}
          onChange={(e) => onChange({ title: e.target.value })}
          readOnly={readOnly}
          placeholder="Untitled Quiz"
          style={{
            width: '100%', background: 'transparent',
            border: titleError ? '1px solid rgba(255,107,122,.45)' : 0,
            borderRadius: titleError ? 8 : 0,
            padding: titleError ? '6px 10px' : 0,
            color: theme.text,
            fontFamily: '"Space Grotesk", system-ui', fontWeight: 700, fontSize: 30,
            letterSpacing: '-.02em', outline: 'none', marginBottom: titleError ? 8 : 6,
          }}
        />
        {titleError && !readOnly && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6,
            fontSize: 12, color: '#FF8E9A', marginBottom: 8,
          }}>
            <span style={{ fontSize: 13 }}>⚠</span>{titleError}
          </div>
        )}
        <input
          value={quiz.description}
          onChange={(e) => onChange({ description: e.target.value })}
          readOnly={readOnly}
          placeholder="Add a short description (optional)"
          style={{
            width: '100%', background: 'transparent', border: 0, color: theme.dim,
            fontSize: 14, outline: 'none', padding: 0, fontFamily: 'inherit',
          }}
        />

        <div style={{ display: 'flex', gap: 24, marginTop: 18, flexWrap: 'wrap' }}>
          <Field theme={theme} label="Schedule for">
            <input
              type="datetime-local"
              value={quiz.scheduledFor || ''}
              onChange={(e) => onChange({ scheduledFor: e.target.value || null, status: e.target.value ? 'scheduled' : 'draft' })}
              readOnly={readOnly} disabled={readOnly}
              style={editorInputStyle(theme)}
            />
          </Field>
          <Field theme={theme} label="Room code">
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <div style={{
                fontFamily: '"JetBrains Mono", monospace', fontSize: 18, fontWeight: 700,
                color: theme.accent, letterSpacing: '.12em',
                padding: '8px 12px', borderRadius: 8,
                background: `${theme.accent}15`, border: `1px solid ${theme.accent}33`,
              }}>{quiz.roomCode}</div>
              {!readOnly && (<button onClick={() => onChange({ roomCode: newRoomCode() })} title="Regenerate" style={{
                width: 36, height: 36, borderRadius: 8, border: `1px solid ${theme.panelLine}`,
                background: 'transparent', color: theme.dim, cursor: 'pointer', fontSize: 14, fontFamily: 'inherit',
              }}>↻</button>)}
            </div>
          </Field>
          <Field theme={theme} label="Total duration">
            <div style={{
              fontFamily: '"JetBrains Mono", monospace', fontSize: 18, fontWeight: 700, color: theme.text,
              padding: '8px 12px', borderRadius: 8,
              background: 'rgba(255,255,255,.04)', border: `1px solid ${theme.panelLine}`,
            }}>{Math.floor(totalSec / 60)}:{String(totalSec % 60).padStart(2, '0')}</div>
          </Field>
          <Field theme={theme} label="Questions">
            <div style={{
              fontFamily: '"JetBrains Mono", monospace', fontSize: 18, fontWeight: 700, color: theme.text,
              padding: '8px 12px', borderRadius: 8,
              background: 'rgba(255,255,255,.04)', border: `1px solid ${theme.panelLine}`,
            }}>{quiz.questions.length}</div>
          </Field>
        </div>
      </div>

      {/* Two-column editor */}
      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 18, alignItems: 'start' }}>
        {/* Question list */}
        <div style={{
          padding: 12, borderRadius: 14,
          background: 'rgba(255,255,255,.025)', border: `1px solid ${theme.panelLine}`,
          position: 'sticky', top: 16,
        }}>
          <div style={{
            fontSize: 10, fontWeight: 700, letterSpacing: '.2em', color: theme.dim,
            textTransform: 'uppercase', padding: '4px 8px 10px',
          }}>Questions</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxHeight: 480, overflowY: 'auto' }}>
            {quiz.questions.map((qq, i) => (
              <button key={i} onClick={() => setActiveQ(i)} style={{
                display: 'flex', gap: 10, padding: '10px 12px', borderRadius: 9,
                background: activeQ === i ? `${theme.accent}18` : 'transparent',
                border: activeQ === i ? `1px solid ${theme.accent}55` : '1px solid transparent',
                cursor: 'pointer', textAlign: 'left', alignItems: 'center',
                fontFamily: 'inherit',
              }}>
                <div style={{
                  width: 24, height: 24, borderRadius: 6, flexShrink: 0,
                  background: activeQ === i ? theme.accent : 'rgba(255,255,255,.06)',
                  color: activeQ === i ? '#0A0B12' : theme.dim,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontFamily: '"JetBrains Mono", monospace', fontSize: 11, fontWeight: 700,
                }}>{i + 1}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 12, color: activeQ === i ? theme.text : theme.dim, fontWeight: 600,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>{qq.text || <span style={{ fontStyle: 'italic' }}>Empty question…</span>}</div>
                  <div style={{ fontSize: 10, color: theme.dim, fontFamily: '"JetBrains Mono", monospace', marginTop: 2 }}>
                    {qq.duration}s
                  </div>
                </div>
              </button>
            ))}
          </div>
          {!readOnly && (<button onClick={addQuestion} style={{
            width: '100%', marginTop: 8, height: 40, borderRadius: 9, border: `1px dashed ${theme.panelLine}`,
            background: 'transparent', color: theme.accent, fontWeight: 700, fontSize: 12, cursor: 'pointer',
            fontFamily: '"Space Grotesk", system-ui', letterSpacing: '.04em',
          }}>+ ADD QUESTION</button>)}
        </div>

        {/* Editor pane */}
        <div style={{
          padding: 24, borderRadius: 14,
          background: 'rgba(255,255,255,.025)', border: `1px solid ${theme.panelLine}`,
        }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            marginBottom: 16, paddingBottom: 14, borderBottom: `1px solid ${theme.panelLine}`,
          }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.2em', color: theme.dim, textTransform: 'uppercase' }}>
              Question {activeQ + 1} of {quiz.questions.length}
            </div>
            {quiz.questions.length > 1 && !readOnly && (
              <button onClick={() => removeQuestion(activeQ)} style={{
                background: 'transparent', border: 0, color: '#FF6B7A',
                fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
              }}>Remove this question</button>
            )}
          </div>

          <Field theme={theme} label="Question text" big>
            <textarea
              value={q.text}
              onChange={(e) => updateQuestion(activeQ, { text: e.target.value })}
              readOnly={readOnly}
              placeholder="Type the question players will see…"
              rows={2}
              style={{ ...editorInputStyle(theme), padding: 14, fontSize: 16, fontWeight: 600, lineHeight: 1.4, resize: 'vertical', minHeight: 70 }}
            />
          </Field>

          <Field theme={theme} label="Options · click the radio to mark the correct one">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {q.options.map((opt, i) => {
                const labels = ['A', 'B', 'C', 'D'];
                const colors = ['#FF4D6D', '#5BD0FF', '#FFB23F', '#1ED760'];
                const isCorrect = q.correct === i;
                return (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'center', gap: 12, padding: 10,
                    borderRadius: 10,
                    background: isCorrect ? `${colors[i]}14` : 'rgba(255,255,255,.025)',
                    border: `1px solid ${isCorrect ? `${colors[i]}66` : theme.panelLine}`,
                  }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: 8, background: colors[i],
                      color: '#0A0B12', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontWeight: 800, fontSize: 13, flexShrink: 0,
                      boxShadow: `0 0 12px ${colors[i]}66`,
                    }}>{labels[i]}</div>
                    <input
                      value={opt}
                      onChange={(e) => updateOption(activeQ, i, e.target.value)}
                      readOnly={readOnly}
                      placeholder={`Option ${labels[i]}`}
                      style={{ ...editorInputStyle(theme), border: 0, background: 'transparent', flex: 1 }}
                    />
                    <button onClick={() => updateQuestion(activeQ, { correct: i })} disabled={readOnly} title="Mark as correct" style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '6px 12px', borderRadius: 8, cursor: 'pointer', fontFamily: 'inherit',
                      background: isCorrect ? '#1ED76022' : 'transparent',
                      border: `1px solid ${isCorrect ? '#1ED76066' : theme.panelLine}`,
                      color: isCorrect ? '#1ED760' : theme.dim,
                      fontSize: 11, fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase',
                    }}>
                      <div style={{
                        width: 14, height: 14, borderRadius: '50%',
                        border: `2px solid ${isCorrect ? '#1ED760' : theme.dim}`,
                        background: isCorrect ? '#1ED760' : 'transparent',
                        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                      }}>{isCorrect && <div style={{ color: '#0A0B12', fontSize: 9, fontWeight: 800 }}>✓</div>}</div>
                      {isCorrect ? 'Correct' : 'Set correct'}
                    </button>
                  </div>
                );
              })}
            </div>
          </Field>

          <Field theme={theme} label={`Time limit · ${q.duration}s`}>
            <input
              type="range" min={5} max={60} step={5}
              value={q.duration}
              onChange={(e) => updateQuestion(activeQ, { duration: +e.target.value })}
              disabled={readOnly}
              style={{ width: '100%', accentColor: theme.accent }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: theme.dim, fontFamily: '"JetBrains Mono", monospace', marginTop: 4 }}>
              <span>5s</span><span>30s</span><span>60s</span>
            </div>
          </Field>
        </div>
      </div>
    </div>
  );
}

function Field({ theme, label, children, big }) {
  return (
    <div style={{ marginBottom: big ? 22 : 16 }}>
      <div style={{
        fontSize: 10, fontWeight: 700, letterSpacing: '.2em', color: theme.dim,
        textTransform: 'uppercase', marginBottom: 7,
      }}>{label}</div>
      {children}
    </div>
  );
}

function editorInputStyle(theme) {
  return {
    width: '100%', height: 40, padding: '0 12px', borderRadius: 8,
    background: 'rgba(255,255,255,.04)', border: `1px solid ${theme.panelLine}`,
    color: theme.text, fontSize: 14, outline: 'none', fontFamily: 'inherit',
  };
}

// ── Launch modal ─────────────────────────────────────────────────────────────
function LaunchModal({ theme, quiz, onClose, onRegenerate, onGoLive }) {
  const url = `quiz.live/join/${quiz.roomCode.toLowerCase()}`;
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(6,7,13,.85)', backdropFilter: 'blur(12px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 24,
    }} onClick={onClose}>
      <AHM.div
        onClick={(e) => e.stopPropagation()}
        initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 280, damping: 24 }}
        style={{
          width: 720, maxWidth: '100%', borderRadius: 20,
          background: theme.bg, border: `1px solid ${theme.panelLine}`,
          padding: 36, color: theme.text,
          backgroundImage: `radial-gradient(80% 60% at 50% 0%, ${theme.accent}33, transparent 70%)`,
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.2em', color: theme.accent, textTransform: 'uppercase' }}>
            Ready to launch
          </div>
          <h2 style={{
            fontFamily: '"Space Grotesk", system-ui', fontWeight: 700,
            fontSize: 28, margin: '6px 0 4px', letterSpacing: '-.02em',
          }}>{quiz.title}</h2>
          <div style={{ fontSize: 13, color: theme.dim }}>
            {quiz.questions.length} questions · ~{Math.max(1, Math.round(quiz.questions.reduce((s, q) => s + q.duration, 0) / 60))} min
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '200px 1fr', gap: 28, alignItems: 'center' }}>
          {/* QR placeholder */}
          <div style={{
            width: 200, height: 200, borderRadius: 16, padding: 12,
            background: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <LiveQR code={quiz.roomCode} />
          </div>

          <div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.2em', color: theme.dim, textTransform: 'uppercase', marginBottom: 6 }}>Room code</div>
            <div style={{
              fontFamily: '"Space Grotesk", system-ui', fontWeight: 800,
              fontSize: 56, color: theme.accent, letterSpacing: '.18em',
              textShadow: `0 0 30px ${theme.accent}66`, marginBottom: 6, lineHeight: 1,
            }}>{quiz.roomCode}</div>
            <div style={{ fontSize: 13, color: theme.dim, marginBottom: 14 }}>
              Share this code or the QR. Players join at <span style={{ color: theme.text, fontFamily: '"JetBrains Mono", monospace' }}>{url}</span>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={onRegenerate} style={{
                height: 40, padding: '0 14px', borderRadius: 10, border: `1px solid ${theme.panelLine}`,
                background: 'transparent', color: theme.text, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 6,
              }}>↻ Regenerate</button>
              <button onClick={() => navigator.clipboard?.writeText(url).catch(() => {})} style={{
                height: 40, padding: '0 14px', borderRadius: 10, border: `1px solid ${theme.panelLine}`,
                background: 'transparent', color: theme.text, fontSize: 12, fontWeight: 600, cursor: 'pointer',
                fontFamily: 'inherit',
              }}>📋 Copy link</button>
            </div>
          </div>
        </div>

        <div style={{
          marginTop: 28, padding: '14px 16px', borderRadius: 10,
          background: `${theme.accent}10`, border: `1px solid ${theme.accent}33`,
          fontSize: 12, color: theme.text, lineHeight: 1.5,
        }}>
          <strong style={{ color: theme.accent }}>Tip:</strong> the room code can be shared the day before — players who scan early will land in a "starting soon" lobby until you go live.
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 24, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{
            height: 46, padding: '0 22px', borderRadius: 11, border: `1px solid ${theme.panelLine}`,
            background: 'transparent', color: theme.text, fontSize: 13, fontWeight: 600, cursor: 'pointer',
            fontFamily: 'inherit',
          }}>Save & close</button>
          <button onClick={onGoLive} style={{
            height: 46, padding: '0 26px', borderRadius: 11, border: 0,
            background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
            color: '#0A0B12', fontSize: 13, fontWeight: 700, cursor: 'pointer',
            fontFamily: '"Space Grotesk", system-ui', letterSpacing: '.04em',
            boxShadow: `0 12px 30px ${theme.accent}44`,
          }}>GO LIVE NOW ▶</button>
        </div>
      </AHM.div>
    </div>
  );
}

function LiveQR({ code }) {
  const [src, setSrc] = ahUseState2('');

  ahUseEffect2(() => {
    let mounted = true;
    const run = async () => {
      if (!window.QRCode || !window.QRCode.toDataURL) {
        setSrc('');
        return;
      }
      try {
        const url = `${location.origin}${location.pathname}?route=live&mode=player&room=${encodeURIComponent((code || '').toUpperCase())}`;
        const dataUrl = await window.QRCode.toDataURL(url, { width: 176, margin: 1 });
        if (mounted) setSrc(dataUrl);
      } catch (e) {
        if (mounted) setSrc('');
      }
    };
    run();
    return () => { mounted = false; };
  }, [code]);

  if (src) {
    return <img src={src} alt={`Join room ${code}`} width="176" height="176" style={{ display: 'block' }} />;
  }
  return <FakeQR code={code} />;
}

// Deterministic fake QR — visual placeholder; production uses `qrcode` lib
function FakeQR({ code }) {
  const N = 21;
  const seed = (code || '').split('').reduce((s, c) => s * 31 + c.charCodeAt(0), 7) >>> 0;
  let s = seed;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 0xFFFFFFFF; };
  const cells = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) cells.push({ x, y, on: rnd() > 0.5 });
  // finder squares
  const finder = (cx, cy) => {
    for (let y = cy; y < cy + 7; y++) for (let x = cx; x < cx + 7; x++) {
      const i = y * N + x;
      const ring = (x === cx || x === cx + 6 || y === cy || y === cy + 6);
      const inner = (x >= cx + 2 && x <= cx + 4 && y >= cy + 2 && y <= cy + 4);
      cells[i].on = ring || inner;
      cells[i].finder = true;
    }
  };
  finder(0, 0); finder(N - 7, 0); finder(0, N - 7);
  return (
    <svg viewBox={`0 0 ${N} ${N}`} width="100%" height="100%" shapeRendering="crispEdges">
      {cells.map((c, i) => c.on && <rect key={i} x={c.x} y={c.y} width={1.05} height={1.05} fill="#0A0B12" />)}
    </svg>
  );
}

window.AdminConsole = AdminConsole;
