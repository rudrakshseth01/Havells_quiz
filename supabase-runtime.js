(function () {
  var state = {
    client: null,
    config: null,
    readyPromise: null,
  };

  function readWindowConfig() {
    var url = window.__QUIZLIVE_SUPABASE_URL || '';
    var anon = window.__QUIZLIVE_SUPABASE_ANON_KEY || '';
    if (!url || !anon) return null;
    return { url: url, anon: anon };
  }

  async function readApiConfig() {
    try {
      var res = await fetch('/api/runtime-config', { credentials: 'same-origin' });
      if (!res.ok) return null;
      var json = await res.json();
      if (!json || !json.supabaseUrl || !json.supabaseAnonKey) return null;
      return { url: json.supabaseUrl, anon: json.supabaseAnonKey };
    } catch (e) {
      return null;
    }
  }

  async function init() {
    var cfg = readWindowConfig() || (await readApiConfig());
    state.config = cfg;

    if (!cfg || !window.supabase || !window.supabase.createClient) {
      state.client = null;
      return null;
    }

    state.client = window.supabase.createClient(cfg.url, cfg.anon);
    return state.client;
  }

  state.readyPromise = init();

  window.QuizLiveSupabase = {
    ready: function () {
      return state.readyPromise;
    },
    getClient: function () {
      return state.client;
    },
    getConfig: function () {
      return state.config;
    },
    isConfigured: function () {
      return !!state.client;
    },
  };
})();
