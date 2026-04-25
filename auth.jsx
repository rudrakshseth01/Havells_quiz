/* global React */
const auUseState = React.useState;
const auUseEffect = React.useEffect;
const auUseRef = React.useRef;

const USERS_KEY = 'quiz-live-users';
const SESSION_KEY = 'quiz-live-current-user';

function getSupabaseClient() {
  return window.QuizLiveSupabase && window.QuizLiveSupabase.getClient
    ? window.QuizLiveSupabase.getClient()
    : null;
}

async function ensureSupabaseClient() {
  if (!window.QuizLiveSupabase || !window.QuizLiveSupabase.ready) return null;
  try {
    return await window.QuizLiveSupabase.ready();
  } catch (e) {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Storage helpers — plain text (per spec). NOT for production.
// ─────────────────────────────────────────────────────────────────────────────
function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  // Seed one demo account so the prototype is usable straight away.
  const seed = [{ name: 'Rohit Agarwal', password: 'havells123', designation: 'IT Admin' }];
  try { localStorage.setItem(USERS_KEY, JSON.stringify(seed)); } catch (e) {}
  return seed;
}
function saveUsers(list) {
  try { localStorage.setItem(USERS_KEY, JSON.stringify(list)); } catch (e) {}
}
function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;

    // New format: serialized user object
    if (raw[0] === '{') {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.name) return parsed;
    }

    // Backward compatible format: name string
    const name = raw;
    return loadUsers().find((u) => u.name === name) || null;
  } catch (e) { return null; }
}
function saveSession(user) {
  try {
    if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    else localStorage.removeItem(SESSION_KEY);
  } catch (e) {}
}

// CRUD helpers exposed to other modules
window.QuizLiveAuth = {
  loadSession,
  signOut: () => { saveSession(null); },
  changePassword: async (current, next) => {
    const me = loadSession();
    if (!me) return { ok: false, error: 'Not signed in.' };
    if (me.password !== current) return { ok: false, error: 'Current password is incorrect.' };
    if (!next || next.length < 4) return { ok: false, error: 'New password must be at least 4 characters.' };

    const client = await ensureSupabaseClient();
    if (client) {
      const { error } = await client
        .from('app_users')
        .update({ plaintext_password: next })
        .eq('name', me.name)
        .eq('plaintext_password', current);
      if (error) return { ok: false, error: error.message || 'Unable to update password.' };
    }

    const users = loadUsers().map((u) => u.name === me.name ? { ...u, password: next } : u);
    saveUsers(users);
    saveSession({ ...me, password: next });
    return { ok: true };
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// AuthScreen — Sign in / Sign up gate
// ─────────────────────────────────────────────────────────────────────────────
function AuthScreen({ theme, onAuthed }) {
  const [mode, setMode] = auUseState('signin'); // 'signin' | 'signup'
  const [name, setName] = auUseState('');
  const [password, setPassword] = auUseState('');
  const [designation, setDesignation] = auUseState('');
  const [error, setError] = auUseState('');
  const [showPw, setShowPw] = auUseState(false);

  // Reset errors when switching tabs
  auUseEffect(() => { setError(''); }, [mode]);

  const submit = async (e) => {
    e && e.preventDefault();
    setError('');
    const trimmed = name.trim();
    if (!trimmed) return setError('Name is required.');
    if (!password) return setError('Password is required.');

    const client = await ensureSupabaseClient();
    const users = loadUsers();
    if (mode === 'signup') {
      if (!designation.trim()) return setError('Designation is required.');
      if (password.length < 4) return setError('Password must be at least 4 characters.');

      if (client) {
        const { data: existing, error: existingErr } = await client
          .from('app_users')
          .select('id,name')
          .ilike('name', trimmed)
          .limit(1);
        if (existingErr) return setError(existingErr.message || 'Could not validate account name.');
        if (existing && existing.length > 0) {
          return setError('An account with that name already exists. Try signing in instead.');
        }

        const { error: insertErr } = await client
          .from('app_users')
          .insert([{ name: trimmed, designation: designation.trim(), plaintext_password: password }]);
        if (insertErr) return setError(insertErr.message || 'Sign up failed.');
      }

      if (users.some((u) => u.name.toLowerCase() === trimmed.toLowerCase())) {
        return setError('An account with that name already exists. Try signing in instead.');
      }
      const user = { name: trimmed, password, designation: designation.trim() };
      saveUsers([...users, user]);
      saveSession(user);
      onAuthed(user);
    } else {
      if (client) {
        const { data, error: fetchErr } = await client
          .from('app_users')
          .select('name,designation,plaintext_password')
          .ilike('name', trimmed)
          .limit(1);
        if (fetchErr) return setError(fetchErr.message || 'Sign in failed.');
        const dbUser = data && data[0];
        if (!dbUser) return setError('No account found with that name.');
        if (dbUser.plaintext_password !== password) return setError('Incorrect password.');

        const user = { name: dbUser.name, password: dbUser.plaintext_password, designation: dbUser.designation || '' };
        saveSession(user);
        onAuthed(user);
        return;
      }

      const found = users.find((u) => u.name.toLowerCase() === trimmed.toLowerCase());
      if (!found) return setError('No account found with that name.');
      if (found.password !== password) return setError('Incorrect password.');
      saveSession(found);
      onAuthed(found);
    }
  };

  return (
    <div style={{
      minHeight: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 32, color: theme.text, background: theme.bg,
      backgroundImage: `radial-gradient(60% 50% at 20% 0%, ${theme.accent}22, transparent 65%), radial-gradient(60% 60% at 100% 100%, ${theme.accent2}1c, transparent 70%)`,
    }}>
      <div style={{
        width: 'min(440px, 100%)',
        background: 'rgba(255,255,255,.025)', border: `1px solid ${theme.panelLine}`,
        borderRadius: 18, padding: 32,
        boxShadow: '0 30px 80px rgba(0,0,0,.4)',
      }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <div style={{
            width: 38, height: 38, borderRadius: 10,
            background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: '"Space Grotesk", system-ui', fontWeight: 800, color: '#0A0B12', fontSize: 18,
            boxShadow: `0 8px 22px ${theme.accent}55`,
          }}>Q</div>
          <div>
            <div style={{ fontFamily: '"Space Grotesk", system-ui', fontWeight: 700, fontSize: 17, letterSpacing: '-.01em' }}>
              Quiz<span style={{ color: theme.accent }}>.</span>Live <span style={{ color: theme.dim, fontWeight: 500 }}>· Admin</span>
            </div>
            <div style={{ fontSize: 11, color: theme.dim, marginTop: 2 }}>Run live trivia for your team</div>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, padding: 4, borderRadius: 10, background: 'rgba(255,255,255,.04)', marginBottom: 22 }}>
          {[
            { k: 'signin', label: 'Sign in' },
            { k: 'signup', label: 'Sign up' },
          ].map((t) => (
            <button key={t.k} onClick={() => setMode(t.k)} style={{
              flex: 1, height: 34, borderRadius: 7, border: 0, cursor: 'pointer',
              background: mode === t.k ? theme.bg : 'transparent',
              color: mode === t.k ? theme.text : theme.dim,
              fontWeight: 700, fontSize: 12, fontFamily: 'inherit',
              boxShadow: mode === t.k ? `inset 0 0 0 1px ${theme.panelLine}` : 'none',
            }}>{t.label}</button>
          ))}
        </div>

        <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <AuthField theme={theme} label="Name" value={name} onChange={setName} autoFocus placeholder="e.g. Rohit Agarwal" />

          {mode === 'signup' && (
            <AuthField theme={theme} label="Designation" value={designation} onChange={setDesignation} placeholder="e.g. IT Admin · Havells" />
          )}

          <div>
            <AuthLabel theme={theme}>Password</AuthLabel>
            <div style={{ position: 'relative' }}>
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? 'Create a password (min 4 chars)' : 'Enter your password'}
                style={authInputStyle(theme)}
              />
              <button type="button" onClick={() => setShowPw((s) => !s)} style={{
                position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                height: 28, padding: '0 10px', borderRadius: 6,
                background: 'transparent', border: 0, color: theme.dim, cursor: 'pointer',
                fontSize: 11, fontFamily: 'inherit', fontWeight: 600,
              }}>{showPw ? 'Hide' : 'Show'}</button>
            </div>
          </div>

          {error && (
            <div style={{
              padding: '10px 12px', borderRadius: 8, fontSize: 12,
              background: 'rgba(255,107,122,.1)', border: '1px solid rgba(255,107,122,.3)',
              color: '#FF8E9A',
            }}>{error}</div>
          )}

          <button type="submit" style={{
            height: 44, marginTop: 4, borderRadius: 10, border: 0,
            background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
            color: '#0A0B12', fontWeight: 700, fontSize: 13, cursor: 'pointer',
            fontFamily: '"Space Grotesk", system-ui', letterSpacing: '.06em',
            boxShadow: `0 10px 24px ${theme.accent}44`,
          }}>{mode === 'signup' ? 'CREATE ACCOUNT' : 'SIGN IN'}</button>
        </form>

        {mode === 'signin' && (
          <div style={{ fontSize: 11, color: theme.dim, marginTop: 18, lineHeight: 1.5 }}>
            <strong style={{ color: theme.text, fontWeight: 600 }}>Demo account:</strong>
            <br />Name: <span style={{ fontFamily: '"JetBrains Mono", monospace', color: theme.text }}>Rohit Agarwal</span>
            &nbsp;· Password: <span style={{ fontFamily: '"JetBrains Mono", monospace', color: theme.text }}>havells123</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Account menu — drop-down in the console header
// ─────────────────────────────────────────────────────────────────────────────
function AccountMenu({ theme, user, onSignOut, onChangePassword }) {
  const [open, setOpen] = auUseState(false);
  const ref = auUseRef(null);

  auUseEffect(() => {
    if (!open) return;
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const initials = (user.name || '').split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase() || 'U';

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button onClick={() => setOpen((s) => !s)} style={{
        background: 'transparent', border: 0, padding: 4, cursor: 'pointer',
        display: 'flex', alignItems: 'center', gap: 10, color: theme.text, fontFamily: 'inherit',
      }}>
        <div style={{
          width: 32, height: 32, borderRadius: '50%',
          background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
          color: '#0A0B12', fontWeight: 800, fontSize: 12,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>{initials}</div>
        <div style={{ fontSize: 12, textAlign: 'left' }}>
          <div style={{ color: theme.text, fontWeight: 600, lineHeight: 1.1 }}>{user.name}</div>
          <div style={{ color: theme.dim, marginTop: 2 }}>{user.designation || '—'}</div>
        </div>
        <span style={{ color: theme.dim, fontSize: 10, marginLeft: 4 }}>▾</span>
      </button>

      {open && (
        <div style={{
          position: 'absolute', right: 0, top: 'calc(100% + 8px)', zIndex: 50,
          minWidth: 200,
          background: theme.bg, border: `1px solid ${theme.panelLine}`,
          borderRadius: 10, padding: 6,
          boxShadow: '0 20px 50px rgba(0,0,0,.5)',
        }}>
          <MenuItem theme={theme} onClick={() => { setOpen(false); onChangePassword(); }} icon="🔑">
            Change password
          </MenuItem>
          <MenuItem theme={theme} onClick={() => { setOpen(false); onSignOut(); }} icon="↗" danger>
            Sign out
          </MenuItem>
        </div>
      )}
    </div>
  );
}

function MenuItem({ theme, onClick, icon, danger, children }) {
  return (
    <button onClick={onClick} style={{
      width: '100%', display: 'flex', alignItems: 'center', gap: 10,
      padding: '9px 11px', borderRadius: 7, border: 0,
      background: 'transparent', cursor: 'pointer',
      color: danger ? '#FF8E9A' : theme.text, fontFamily: 'inherit', fontSize: 13, fontWeight: 500,
      textAlign: 'left',
    }}
      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(255,255,255,.05)'}
      onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
    >
      <span style={{ width: 16, textAlign: 'center', opacity: .8 }}>{icon}</span>
      <span>{children}</span>
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ChangePasswordModal
// ─────────────────────────────────────────────────────────────────────────────
function ChangePasswordModal({ theme, onClose }) {
  const [current, setCurrent] = auUseState('');
  const [next, setNext] = auUseState('');
  const [confirm, setConfirm] = auUseState('');
  const [error, setError] = auUseState('');
  const [done, setDone] = auUseState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (next !== confirm) return setError('New passwords do not match.');
    const r = await window.QuizLiveAuth.changePassword(current, next);
    if (!r.ok) return setError(r.error);
    setDone(true);
    setTimeout(onClose, 1200);
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      background: 'rgba(0,0,0,.55)', backdropFilter: 'blur(6px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
    }} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} style={{
        width: 'min(420px, 100%)',
        background: theme.bg, border: `1px solid ${theme.panelLine}`,
        borderRadius: 16, padding: 26, color: theme.text,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 }}>
          <div>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.18em', color: theme.dim, textTransform: 'uppercase', marginBottom: 4 }}>Account</div>
            <h2 style={{ margin: 0, fontFamily: '"Space Grotesk", system-ui', fontSize: 22, fontWeight: 700, letterSpacing: '-.02em' }}>Change password</h2>
          </div>
          <button onClick={onClose} aria-label="Close" style={{
            width: 30, height: 30, borderRadius: 7, border: `1px solid ${theme.panelLine}`,
            background: 'transparent', color: theme.dim, cursor: 'pointer', fontSize: 14, fontFamily: 'inherit',
          }}>✕</button>
        </div>

        {done ? (
          <div style={{
            padding: 14, borderRadius: 10, fontSize: 13,
            background: 'rgba(30,215,96,.10)', border: '1px solid rgba(30,215,96,.35)', color: '#5FE1A0',
            display: 'flex', alignItems: 'center', gap: 10,
          }}><span style={{ fontSize: 16 }}>✓</span> Password updated.</div>
        ) : (
          <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <AuthField theme={theme} label="Current password" type="password" value={current} onChange={setCurrent} autoFocus />
            <AuthField theme={theme} label="New password" type="password" value={next} onChange={setNext} placeholder="At least 4 characters" />
            <AuthField theme={theme} label="Confirm new password" type="password" value={confirm} onChange={setConfirm} />

            {error && (
              <div style={{
                padding: '10px 12px', borderRadius: 8, fontSize: 12,
                background: 'rgba(255,107,122,.1)', border: '1px solid rgba(255,107,122,.3)',
                color: '#FF8E9A',
              }}>{error}</div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
              <button type="button" onClick={onClose} style={{
                height: 38, padding: '0 14px', borderRadius: 9, border: `1px solid ${theme.panelLine}`,
                background: 'transparent', color: theme.dim, cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: 'inherit',
              }}>Cancel</button>
              <button type="submit" style={{
                height: 38, padding: '0 18px', borderRadius: 9, border: 0,
                background: `linear-gradient(135deg, ${theme.accent}, ${theme.accent2})`,
                color: '#0A0B12', fontWeight: 700, fontSize: 12, cursor: 'pointer',
                fontFamily: '"Space Grotesk", system-ui', letterSpacing: '.04em',
                boxShadow: `0 6px 16px ${theme.accent}44`,
              }}>UPDATE</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared form bits
// ─────────────────────────────────────────────────────────────────────────────
function AuthLabel({ theme, children }) {
  return (
    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.14em', color: theme.dim, textTransform: 'uppercase', marginBottom: 6 }}>
      {children}
    </div>
  );
}
function AuthField({ theme, label, value, onChange, type = 'text', placeholder, autoFocus }) {
  return (
    <div>
      <AuthLabel theme={theme}>{label}</AuthLabel>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoFocus={autoFocus}
        style={authInputStyle(theme)}
      />
    </div>
  );
}
function authInputStyle(theme) {
  return {
    width: '100%', height: 42, padding: '0 12px',
    borderRadius: 9, border: `1px solid ${theme.panelLine}`,
    background: 'rgba(0,0,0,.25)', color: theme.text,
    fontSize: 14, fontFamily: 'inherit', outline: 'none',
  };
}

window.AuthScreen = AuthScreen;
window.AccountMenu = AccountMenu;
window.ChangePasswordModal = ChangePasswordModal;
