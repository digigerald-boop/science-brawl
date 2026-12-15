(function (global) {
  'use strict';

  const loadedScripts = new Set();
  const types = {};
  const generators = [];

  // 既有機制相容表：即使舊版 bank/*.json 沒寫 "modules" 欄位，也能自動載入對應模組
  const DEFAULT_BANK_MODULES = {
    g5_s1_math: ['math_g5_s1'],
    g5_s1_science: ['sci_lab_g5_s1'],
    g5_s1_history: ['tw_map', 'timeline_order']
  };

  function injectStyle(id, cssText) {
    const domId = 'brawl-mod-css-' + id;
    if (document.getElementById(domId)) return;
    const st = document.createElement('style');
    st.id = domId;
    st.textContent = cssText;
    document.head.appendChild(st);
  }

  function loadScript(src) {
    if (loadedScripts.has(src)) return Promise.resolve();
    return new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = () => { loadedScripts.add(src); resolve(); };
      s.onerror = () => { console.warn('[BrawlModules] 載入模組失敗:', src); resolve(); };
      document.head.appendChild(s);
    });
  }

  function registerType(typeName, def) {
    types[typeName] = def;
  }

  function registerGenerator(def) {
    generators.push(def);
  }

  async function loadModules(names) {
    const uniq = Array.from(new Set((names || []).filter(Boolean)));
    await Promise.all(uniq.map(name => loadScript(`modules/${name}.js`)));
  }

  async function loadForBank(bankName, data) {
    const needed = new Set();
    // 1. 優先讀取題庫 JSON 內宣告的 modules（未來五下／六年級新題庫建議直接寫在 JSON 裡）
    if (data && Array.isArray(data.modules)) {
      data.modules.forEach(m => needed.add(m));
    }
    // 2. 兼容既有五上題庫預設模組
    if (DEFAULT_BANK_MODULES[bankName]) {
      DEFAULT_BANK_MODULES[bankName].forEach(m => needed.add(m));
    }
    // 3. 自動偵測題庫內是否含 map 或 order 題型
    if (data && data.questions) {
      Object.values(data.questions).forEach(topic => {
        if (topic && Array.isArray(topic.map) && topic.map.length) needed.add('tw_map');
        if (topic && Array.isArray(topic.order) && topic.order.length) needed.add('timeline_order');
      });
    }
    await loadModules(Array.from(needed));
  }

  function hasType(typeName) {
    return !!types[typeName];
  }

  function getText(q) {
    if (types[q.type] && typeof types[q.type].getText === 'function') {
      return types[q.type].getText(q);
    }
    return q.d && q.d.q ? q.d.q : String(q.d && q.d[0] || '');
  }

  function formatBook(entry) {
    if (types[entry.type] && typeof types[entry.type].formatBook === 'function') {
      return types[entry.type].formatBook(entry);
    }
    return { q: getText(entry), ans: '' };
  }

  function renderType(typeName, ctx) {
    const def = types[typeName];
    if (!def || typeof def.render !== 'function') return false;
    def.render(ctx);
    return true;
  }

  function tryGenerate(bankName, topicKey, helpers) {
    for (const g of generators) {
      if (g.match(bankName, topicKey) && Math.random() < (g.chance || 0.35)) {
        const res = g.generate(topicKey, helpers);
        if (res) return res;
      }
    }
    return null;
  }

  function generateDirect(genId, topicKey, helpers) {
    const g = generators.find(x => x.id === genId);
    return g ? g.generate(topicKey, helpers) : null;
  }

  global.BrawlModules = {
    injectStyle,
    registerType,
    registerGenerator,
    loadModules,
    loadForBank,
    hasType,
    getText,
    formatBook,
    renderType,
    tryGenerate,
    generateDirect
  };
})(window);
