/* global React */
const qrUseMemo = React.useMemo;
const qrUseState = React.useState;

// ─────────────────────────────────────────────────────────────────────────────
// Deterministic PRNG so each finished quiz always shows the same fake report.
// ─────────────────────────────────────────────────────────────────────────────
function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const FIRST = ['Aarav', 'Priya', 'Rohit', 'Neha', 'Vikram', 'Ananya', 'Karan', 'Isha', 'Arjun', 'Meera', 'Siddharth', 'Pooja', 'Rahul', 'Divya', 'Aditya', 'Sneha', 'Manish', 'Riya', 'Nikhil', 'Tanvi', 'Yash', 'Kavya', 'Varun', 'Shreya', 'Akash', 'Nidhi', 'Harsh', 'Anjali', 'Tarun', 'Pallavi', 'Saurabh', 'Megha'];
const LAST = ['Sharma', 'Verma', 'Iyer', 'Nair', 'Patel', 'Singh', 'Kumar', 'Rao', 'Joshi', 'Reddy', 'Gupta', 'Mehta', 'Shah', 'Banerjee', 'Chopra', 'Malhotra'];

function buildReport(quiz) {
  const seed = hashStr(quiz.id || quiz.roomCode || 'x');
  const rand = mulberry32(seed);

  const playerCount = 24 + Math.floor(rand() * 32); // 24-55
  const players = [];
  for (let i = 0; i < playerCount; i++) {
    const name = `${FIRST[Math.floor(rand() * FIRST.length)]} ${LAST[Math.floor(rand() * LAST.length)][0]}.`;
    players.push({ id: `p${i}`, name, score: 0, correctCount: 0, answers: [], totalMs: 0 });
  }

  // Per-question distribution: correct option gets the largest share, but
  // we vary it so the report feels realistic.
  const perQ = quiz.questions.map((q, qi) => {
    const dur = (q.duration || 20) * 1000;
    const correctRate = 0.35 + rand() * 0.45; // 35–80% get it right
    const dist = [0, 0, 0, 0];
    let answeredHere = 0;
    for (let i = 0; i < playerCount; i++) {
      // 4–18% drop-off / didn't answer
      if (rand() < 0.04 + rand() * 0.14) {
        players[i].answers.push({ choice: -1, correct: false, ms: dur });
        continue;
      }
      let choice;
      if (rand() < correctRate) {
        choice = q.correct;
      } else {
        // pick a wrong option, weighted unevenly
        const wrongs = [0, 1, 2, 3].filter((x) => x !== q.correct);
        choice = wrongs[Math.floor(rand() * wrongs.length)];
      }
      const ms = 1500 + rand() * (dur - 1500);
      const correct = choice === q.correct;
      const speedBonus = correct ? Math.max(0, 1 - ms / dur) : 0;
      const points = correct ? Math.round(700 + 300 * speedBonus) : 0;
      players[i].answers.push({ choice, correct, ms });
      players[i].score += points;
      players[i].totalMs += ms;
      if (correct) players[i].correctCount += 1;
      dist[choice] += 1;
      answeredHere += 1;
    }
    const fastestMs = Math.min(...players.filter((p) => p.answers[qi]?.correct).map((p) => p.answers[qi].ms), Infinity);
    return { dist, answered: answeredHere, fastestMs: fastestMs === Infinity ? null : fastestMs };
  });

  players.sort((a, b) => b.score - a.score || a.totalMs - b.totalMs);
  return { players, perQ, playerCount };
}

// ─────────────────────────────────────────────────────────────────────────────
// QuizResults — read-only post-game report for finished quizzes
// ─────────────────────────────────────────────────────────────────────────────
function QuizResults({ theme, quiz, onBack }) {
  const report = qrUseMemo(() => buildReport(quiz), [quiz.id]);
  const [tab, setTab] = qrUseState('overview'); // overview | questions | players

  const totalAnswers = report.perQ.reduce((s, q) => s + q.answered, 0);
  const totalCorrect = report.players.reduce((s, p) => s + p.correctCount, 0);
  const accuracy = totalAnswers ? Math.round((totalCorrect / totalAnswers) * 100) : 0;
  const avgScore = Math.round(report.players.reduce((s, p) => s + p.score, 0) / report.players.length);

  return (
    <div style={{ padding: '24px 40px 40px', maxWidth: 1240, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, gap: 12, flexWrap: 'wrap' }}>
        <button onClick={onBack} style={{
          background: 'transparent', border: 0, color: theme.dim, fontSize: 13, fontWeight: 600,
          fontFamily: 'inherit', cursor: 'pointer', padding: '6px 0',
        }}>← Back to library</button>

        <button onClick={() => exportCSV(quiz, report)} style={{
          height: 36, padding: '0 14px', borderRadius: 9, border: `1px solid ${theme.panelLine}`,
          background: 'transparent', color: theme.text, cursor: 'pointer',
          fontSize: 12, fontWeight: 600, fontFamily: 'inherit',
        }}>⬇ Export CSV</button>
      </div>

      {/* Title block */}
      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.2em', color: '#1ED760', textTransform: 'uppercase', marginBottom: 6 }}>
          Game Report · Finished
        </div>
        <h1 style={{ fontFamily: '"Space Grotesk", system-ui', fontSize: 32, fontWeight: 700, margin: 0, letterSpacing: '-.02em' }}>
          {quiz.title}
        </h1>
        <div style={{ color: theme.dim, fontSize: 13, marginTop: 6 }}>
          {quiz.description || '—'} · Played {fmtDate(quiz.scheduledFor || quiz.createdAt)} · Room <span style={{ fontFamily: '"JetBrains Mono", monospace', color: theme.accent, fontWeight: 700 }}>{quiz.roomCode}</span>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 22 }}>
        <ResultStat theme={theme} label="Players" value={report.playerCount} />
        <ResultStat theme={theme} label="Questions" value={quiz.questions.length} />
        <ResultStat theme={theme} label="Overall accuracy" value={`${accuracy}%`} accent />
        <ResultStat theme={theme} label="Avg. score" value={avgScore.toLocaleString()} />
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16, borderBottom: `1px solid ${theme.panelLine}` }}>
        {[
          { k: 'overview',  label: 'Podium' },
          { k: 'questions', label: 'Questions' },
          { k: 'players',   label: 'All players' },
        ].map((t) => (
          <button key={t.k} onClick={() => setTab(t.k)} style={{
            background: 'transparent', border: 0,
            padding: '10px 14px', cursor: 'pointer',
            color: tab === t.k ? theme.text : theme.dim,
            borderBottom: tab === t.k ? `2px solid ${theme.accent}` : '2px solid transparent',
            fontWeight: 700, fontSize: 13, fontFamily: 'inherit',
            marginBottom: -1,
          }}>{t.label}</button>
        ))}
      </div>

      {tab === 'overview'  && <PodiumTab  theme={theme} report={report} />}
      {tab === 'questions' && <QuestionsTab theme={theme} quiz={quiz} report={report} />}
      {tab === 'players'   && <PlayersTab theme={theme} quiz={quiz} report={report} />}
    </div>
  );
}

function ResultStat({ theme, label, value, accent }) {
  return (
    <div style={{
      padding: 16, borderRadius: 12,
      background: 'rgba(255,255,255,.025)', border: `1px solid ${theme.panelLine}`,
    }}>
      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.18em', color: theme.dim, textTransform: 'uppercase' }}>{label}</div>
      <div style={{
        fontFamily: '"Space Grotesk", system-ui', fontSize: 28, fontWeight: 700,
        color: accent ? theme.accent : theme.text, marginTop: 6, letterSpacing: '-.02em',
      }}>{value}</div>
    </div>
  );
}

// Podium tab ─────────────────────────────────────────────────────────────────
function PodiumTab({ theme, report }) {
  const [first, second, third, ...rest] = report.players;
  const medals = [
    { p: second, place: 2, h: 130, color: '#C0C5D4' },
    { p: first,  place: 1, h: 170, color: '#FFD45E' },
    { p: third,  place: 3, h: 100, color: '#E89B6B' },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: 16, padding: '24px 0 30px' }}>
        {medals.map(({ p, place, h, color }) => p && (
          <div key={place} style={{ width: 200, textAlign: 'center' }}>
            <div style={{
              width: 72, height: 72, borderRadius: '50%', margin: '0 auto 10px',
              background: `linear-gradient(135deg, ${color}, ${color}99)`,
              color: '#1A1A22', fontFamily: '"Space Grotesk", system-ui', fontWeight: 800, fontSize: 28,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: `0 10px 30px ${color}55`,
            }}>{place}</div>
            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 2 }}>{p.name}</div>
            <div style={{ color: theme.accent, fontWeight: 700, fontFamily: '"JetBrains Mono", monospace', fontSize: 14 }}>
              {p.score.toLocaleString()} pts
            </div>
            <div style={{ color: theme.dim, fontSize: 11, marginTop: 2 }}>
              {p.correctCount}/{p.answers.length} correct
            </div>
            <div style={{
              height: h, marginTop: 12, borderRadius: '10px 10px 0 0',
              background: `linear-gradient(180deg, ${color}, ${color}33)`,
              border: `1px solid ${color}66`, borderBottom: 0,
            }} />
          </div>
        ))}
      </div>

      {rest.length > 0 && (
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.2em', color: theme.dim, textTransform: 'uppercase', marginBottom: 10 }}>
            Runners-up
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            {rest.slice(0, 12).map((p, i) => (
              <div key={p.id} style={{
                display: 'grid', gridTemplateColumns: '32px 1fr auto auto', gap: 12, alignItems: 'center',
                padding: '10px 14px', borderRadius: 9,
                background: 'rgba(255,255,255,.02)', border: `1px solid ${theme.panelLine}`,
              }}>
                <span style={{ color: theme.dim, fontFamily: '"JetBrains Mono", monospace', fontSize: 12 }}>#{i + 4}</span>
                <span style={{ fontWeight: 600, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
                <span style={{ color: theme.dim, fontSize: 11 }}>{p.correctCount}/{p.answers.length}</span>
                <span style={{ color: theme.accent, fontFamily: '"JetBrains Mono", monospace', fontWeight: 700, fontSize: 13 }}>
                  {p.score.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Questions tab ──────────────────────────────────────────────────────────────
function QuestionsTab({ theme, quiz, report }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {quiz.questions.map((q, qi) => {
        const stats = report.perQ[qi];
        const total = stats.dist.reduce((s, n) => s + n, 0) || 1;
        const correctPct = Math.round((stats.dist[q.correct] / total) * 100);
        const labels = ['A', 'B', 'C', 'D'];
        return (
          <div key={qi} style={{
            padding: 18, borderRadius: 12,
            background: 'rgba(255,255,255,.025)', border: `1px solid ${theme.panelLine}`,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginBottom: 12 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.18em', color: theme.dim, textTransform: 'uppercase' }}>
                  Question {qi + 1}
                </div>
                <div style={{ fontSize: 16, fontWeight: 600, marginTop: 4, lineHeight: 1.35 }}>{q.text}</div>
              </div>
              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{
                  fontFamily: '"Space Grotesk", system-ui', fontSize: 24, fontWeight: 700,
                  color: correctPct >= 60 ? '#1ED760' : correctPct >= 35 ? '#FFD45E' : '#FF6B7A',
                  letterSpacing: '-.02em',
                }}>{correctPct}%</div>
                <div style={{ fontSize: 11, color: theme.dim, marginTop: 2 }}>got it right</div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {q.options.map((opt, i) => {
                const count = stats.dist[i];
                const pct = Math.round((count / total) * 100);
                const isCorrect = i === q.correct;
                return (
                  <div key={i} style={{
                    display: 'grid', gridTemplateColumns: '24px 1fr 50px 50px', gap: 10, alignItems: 'center',
                    padding: '8px 12px', borderRadius: 8,
                    background: isCorrect ? 'rgba(30,215,96,.07)' : 'rgba(255,255,255,.02)',
                    border: `1px solid ${isCorrect ? 'rgba(30,215,96,.30)' : theme.panelLine}`,
                  }}>
                    <span style={{
                      fontFamily: '"JetBrains Mono", monospace', fontSize: 12, fontWeight: 700,
                      color: isCorrect ? '#1ED760' : theme.dim,
                    }}>{labels[i]}{isCorrect ? ' ✓' : ''}</span>
                    <span style={{ fontSize: 13, color: isCorrect ? theme.text : theme.dim, fontWeight: isCorrect ? 600 : 500 }}>{opt}</span>
                    <div style={{ position: 'relative', height: 6, background: 'rgba(255,255,255,.05)', borderRadius: 3, overflow: 'hidden' }}>
                      <div style={{
                        position: 'absolute', inset: 0, width: `${pct}%`,
                        background: isCorrect ? '#1ED760' : 'rgba(255,255,255,.30)',
                        borderRadius: 3,
                      }} />
                    </div>
                    <span style={{
                      fontFamily: '"JetBrains Mono", monospace', fontSize: 12, color: theme.text, textAlign: 'right',
                    }}>{count} <span style={{ color: theme.dim }}>({pct}%)</span></span>
                  </div>
                );
              })}
            </div>

            {stats.fastestMs && (
              <div style={{ marginTop: 10, fontSize: 11, color: theme.dim }}>
                Fastest correct response: <span style={{ color: theme.text, fontFamily: '"JetBrains Mono", monospace' }}>{(stats.fastestMs / 1000).toFixed(2)}s</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Players tab ────────────────────────────────────────────────────────────────
function PlayersTab({ theme, quiz, report }) {
  const total = quiz.questions.length;
  return (
    <div style={{
      borderRadius: 12, overflow: 'hidden',
      background: 'rgba(255,255,255,.025)', border: `1px solid ${theme.panelLine}`,
    }}>
      <div style={{
        display: 'grid', gridTemplateColumns: '50px 1fr 90px 90px 90px',
        padding: '10px 16px', fontSize: 10, fontWeight: 700, letterSpacing: '.16em',
        color: theme.dim, textTransform: 'uppercase', borderBottom: `1px solid ${theme.panelLine}`,
      }}>
        <span>Rank</span>
        <span>Player</span>
        <span style={{ textAlign: 'right' }}>Correct</span>
        <span style={{ textAlign: 'right' }}>Avg time</span>
        <span style={{ textAlign: 'right' }}>Score</span>
      </div>
      {report.players.map((p, i) => (
        <div key={p.id} style={{
          display: 'grid', gridTemplateColumns: '50px 1fr 90px 90px 90px',
          padding: '10px 16px', fontSize: 13, alignItems: 'center',
          borderBottom: i === report.players.length - 1 ? 0 : `1px solid ${theme.panelLine}`,
          background: i < 3 ? 'rgba(255,212,94,.04)' : 'transparent',
        }}>
          <span style={{ color: theme.dim, fontFamily: '"JetBrains Mono", monospace', fontSize: 12 }}>#{i + 1}</span>
          <span style={{ fontWeight: i < 3 ? 700 : 500 }}>{p.name}</span>
          <span style={{ textAlign: 'right', color: theme.dim, fontFamily: '"JetBrains Mono", monospace', fontSize: 12 }}>
            {p.correctCount}/{total}
          </span>
          <span style={{ textAlign: 'right', color: theme.dim, fontFamily: '"JetBrains Mono", monospace', fontSize: 12 }}>
            {(p.totalMs / total / 1000).toFixed(1)}s
          </span>
          <span style={{ textAlign: 'right', color: theme.accent, fontFamily: '"JetBrains Mono", monospace', fontWeight: 700 }}>
            {p.score.toLocaleString()}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────
function fmtDate(s) {
  if (!s) return '—';
  try {
    const d = new Date(s);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch (e) { return s; }
}

function exportCSV(quiz, report) {
  const lines = [];
  lines.push(`Quiz,${csvEsc(quiz.title)}`);
  lines.push(`Room,${quiz.roomCode}`);
  lines.push('');
  lines.push('Rank,Player,Correct,Total,Score');
  report.players.forEach((p, i) => {
    lines.push(`${i + 1},${csvEsc(p.name)},${p.correctCount},${p.answers.length},${p.score}`);
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `${quiz.roomCode}-results.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function csvEsc(s) {
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

window.QuizResults = QuizResults;
