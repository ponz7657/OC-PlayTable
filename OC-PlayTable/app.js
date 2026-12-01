(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const app = $('#app');
  const overlay = document.createElement('div');
  overlay.id = 'overlay';
  document.body.appendChild(overlay);
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);
  const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const deepClone = value => JSON.parse(JSON.stringify(value));
  const defaultKeys = { prev: 'A', next: 'D', play: 'SPACE', faster: 'W', slower: 'S', addFrame: 'E', deleteFrame: 'Q' };
  const speedSteps = [
    { ms: 250, label: '4.0x' }, { ms: 400, label: '2.5x' }, { ms: 600, label: '1.7x' }, { ms: 800, label: '1.3x' },
    { ms: 1000, label: '1.0x' }, { ms: 1500, label: '0.7x' }, { ms: 2000, label: '0.5x' }, { ms: 3000, label: '0.3x' },
  ];
  const CARD_BACK_URL = new URL('card%20back.jpg', document.baseURI).href;
  const GAME_CATALOG = [
    { id: 'cards', name: 'かんたんカードゲーム', subtitle: 'カード・手札・ステータスを自由に編集', description: ['カードや画像を並べて、遊びの場面を組み立てます。', 'コマ送りで流れを残し、いつでも見返せます。'], features: ['カード／山札／手札', 'プレイヤー別ステータス', 'コマ送り・操作ログ'], available: true },
    { id: 'coming-1', name: 'Coming Soon…', subtitle: '新しい遊び方を準備中', description: ['新しいゲームのテーブルを準備しています。', '公開まで、もうしばらくお待ちください。'], features: ['新しいゲーム', '準備中'], available: false },
    { id: 'coming-2', name: 'Coming Soon…', subtitle: '新しい遊び方を準備中', description: ['遊べるテーブルを少しずつ増やしていきます。', '次のゲームもお楽しみに。'], features: ['新しいゲーム', '準備中'], available: false },
    { id: 'coming-3', name: 'Coming Soon…', subtitle: '新しい遊び方を準備中', description: ['みんなで遊べる新しい形式を考えています。', 'ゲームの種類は今後も増えていきます。'], features: ['新しいゲーム', '準備中'], available: false },
    { id: 'coming-4', name: 'Coming Soon…', subtitle: '新しい遊び方を準備中', description: ['ここには今後追加されるゲームが並びます。', '気になるゲームを選んでご覧ください。'], features: ['新しいゲーム', '準備中'], available: false },
    { id: 'coming-5', name: 'Coming Soon…', subtitle: '新しい遊び方を準備中', description: ['次のゲームはただいま準備中です。', '続報をお待ちください。'], features: ['新しいゲーム', '準備中'], available: false },
  ];
  const DEFAULT_PACKS = [
    { id: 'kana-basic', name: 'あいう（簡易）', description: '「あいう～わをん」まで揃った基本的なカードパック。', cards: 'あいうえお かきくけこ さしすせそ たちつてと なにぬねの はひふへほ まみむめも やゆよ らりるれろ わをん'.split(' ').join('').split('') },
    { id: 'kana-full', name: 'あいう（詳細）', description: 'あいうに加えて、濁点や半濁点、小書き文字と伸ばし棒まで入ったカードパック。', cards: 'あいうえお かきくけこ さしすせそ たちつてと なにぬねの はひふへほ まみむめも やゆよ らりるれろ わをん'.split(' ').join('').split('').concat('がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽぁぃぅぇぉっゃゅょゎゕゖー'.split('')) },
    { id: 'numbers-1-100', name: '1から100', description: '「１～１００」までの数字が入ったカードパック。', cards: Array.from({ length: 100 }, (_, i) => String(i + 1).replace(/[0-9]/g, digit => String.fromCharCode(digit.charCodeAt(0) + 0xFEE0))) },
    { id: 'playing-cards', name: 'トランプ', description: 'スペード・ハート・ダイヤ・クラブの通常カード52枚とジョーカー2枚。', cards: [] },
  ];
  for (const suit of ['♠', '♥', '♦', '♣']) for (const rank of ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']) {
    DEFAULT_PACKS[3].cards.push({ name: `${suit}${rank}`, type: 'playing', suit, rank, color: suit === '♥' || suit === '♦' ? 'red' : 'black' });
  }
  DEFAULT_PACKS[3].cards.push({ name: 'JOKER 1', type: 'playing', suit: '★', rank: 'JOKER', color: 'red' }, { name: 'JOKER 2', type: 'playing', suit: '★', rank: 'JOKER', color: 'black' });
  const nowLabel = date => new Date(date).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });

  function makeDefaultState() {
    const players = Array.from({ length: 4 }, (_, i) => ({ id: uid(), name: `プレイヤー${i + 1}` }));
    const statusDefs = [
      { id: uid(), name: 'HP', initial: 100 },
      { id: uid(), name: 'ポイント', initial: 0 },
    ];
    return {
      schemaVersion: 1,
      projectName: '新しいゲーム',
      players,
      statusDefs,
      cards: [],
      cases: [],
      frames: [],
      settings: { maxFrames: 500, speed: 1000, shortcuts: { ...defaultKeys }, handViews: {}, tableScale: 1, tablePan: { x: 0, y: 0 } },
      logs: [],
      diceLogs: [],
      notes: [],
    };
  }

  let data = makeDefaultState();
  let screen = 'title';
  let selectedCardId = null;
  let selectedPlayerId = null;
  let caseFilter = 'all';
  let locationFilter = 'all';
  let selectedGameIndex = 0;
  let latestDiceResult = null;
  let isPlaying = false;
  let playbackTimer = null;
  let saveTimer = null;
  let dbPromise = null;
  let saveLabel = 'この端末に保存';
  let cropContext = null;
  let pendingImport = null;
  let projectedHand = null;
  let boardWide = false;
  let collectTargetId = null;
  let rightPanelTab = 'library';
  let memoDraft = null;
  let editingNoteId = null;
  let editingNoteDraft = null;
  let frameClipboard = null;
  let logTab = 'operations';
  let deleteChordStep = 0;
  let boardPointerDrag = null;
  let tablePanDrag = null;
  let libraryPointerDrag = null;
  let suppressLibraryClick = null;
  let suppressBoardClick = null;
  const committedNameBlur = new Set();
  const contextMenuHost = document.createElement('div');
  contextMenuHost.id = 'card-context-menu-host';
  document.body.appendChild(contextMenuHost);

  function currentFrame() {
    if (!data.frames.length) return null;
    const index = Math.max(0, Math.min(data.frames.length - 1, Number(data.currentFrameIndex) || 0));
    data.currentFrameIndex = index;
    return data.frames[index];
  }

  function frameIndex() { return Math.max(0, Number(data.currentFrameIndex) || 0); }

  function ensureFrame() {
    if (!data.frames.length) {
      const statuses = {};
      for (const player of data.players) {
        statuses[player.id] = {};
        for (const def of data.statusDefs) statuses[player.id][def.id] = def.initial;
      }
      data.frames = [{ id: uid(), name: 'コマ 1', createdAt: new Date().toISOString(), board: [], hands: Object.fromEntries(data.players.map(p => [p.id, []])), statuses }];
      data.currentFrameIndex = 0;
    }
    const frame = currentFrame();
    frame.board ||= [];
    frame.hands ||= {};
    frame.statuses ||= {};
    for (const player of data.players) {
      frame.hands[player.id] ||= [];
      frame.statuses[player.id] ||= {};
      for (const def of data.statusDefs) if (frame.statuses[player.id][def.id] == null) frame.statuses[player.id][def.id] = def.initial;
    }
    return frame;
  }

  function openDatabase() {
    if (!('indexedDB' in window)) return Promise.resolve(null);
    if (!dbPromise) dbPromise = new Promise(resolve => {
      try {
        const request = indexedDB.open('OC-PlayTable', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('projects');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
    return dbPromise;
  }

  async function loadLocal() {
    const db = await openDatabase();
    if (db) {
      const result = await new Promise(resolve => {
        try {
          const request = db.transaction('projects', 'readonly').objectStore('projects').get('current');
          request.onsuccess = () => resolve(request.result || null);
          request.onerror = () => resolve(null);
        } catch { resolve(null); }
      });
      if (isValidProject(result)) return normalizeProject(result);
    }
    try {
      const saved = JSON.parse(localStorage.getItem('oc-playtable-project') || 'null');
      if (isValidProject(saved)) return normalizeProject(saved);
    } catch { /* local storage may be unavailable or full */ }
    return makeDefaultState();
  }

  function isValidProject(value) {
    return !!value && typeof value === 'object' && Array.isArray(value.players) && Array.isArray(value.cards) && Array.isArray(value.frames) && Array.isArray(value.statusDefs) && Array.isArray(value.cases);
  }

  function normalizeProject(project) {
    const normalized = { ...makeDefaultState(), ...project };
    normalized.settings = { maxFrames: 500, speed: 1000, shortcuts: { ...defaultKeys }, handViews: {}, tableScale: 1, tablePan: { x: 0, y: 0 }, ...(project.settings || {}) };
    normalized.settings.shortcuts = { ...defaultKeys, ...(project.settings?.shortcuts || {}) };
    normalized.settings.handViews ||= {};
    normalized.settings.tableScale = Math.max(.15, Math.min(1.5, Number(normalized.settings.tableScale) || 1));
    normalized.settings.tablePan = {
      x: Number.isFinite(Number(normalized.settings.tablePan?.x)) ? Number(normalized.settings.tablePan.x) : 0,
      y: Number.isFinite(Number(normalized.settings.tablePan?.y)) ? Number(normalized.settings.tablePan.y) : 0,
    };
    normalized.currentFrameIndex = Math.max(0, Math.min((normalized.frames?.length || 1) - 1, Number(project.currentFrameIndex) || 0));
    normalized.logs = Array.isArray(project.logs) ? project.logs.slice(-1000) : [];
    normalized.diceLogs = Array.isArray(project.diceLogs) ? project.diceLogs.slice(-1000) : [];
    const frameLimit = Math.max(1, Number(normalized.settings.maxFrames) || 500);
    normalized.notes = (Array.isArray(project.notes) ? project.notes : []).map(note => ({
      id: note.id || uid(), text: String(note.text || ''), title: String(note.title || 'メモ').slice(0, 10),
      startMode: ['now', 'first', 'custom'].includes(note.startMode) ? note.startMode : 'now',
      endMode: ['now', 'last', 'custom'].includes(note.endMode) ? note.endMode : 'last',
      startIndex: Math.max(0, Math.min(frameLimit - 1, Number(note.startIndex) || 0)),
      endIndex: Math.max(0, Math.min(frameLimit - 1, Number(note.endIndex ?? normalized.frames.length - 1) || 0)),
      createdAt: note.createdAt || new Date().toISOString(),
    }));
    for (const frame of normalized.frames) {
      frame.board ||= [];
      for (const item of frame.board) {
        item.cardIds ||= [item.cardId].filter(Boolean);
        item.orientations ||= item.cardIds.map((_, index) => index === 0 ? (Number(item.rotation) || 0) : 0);
        item.faceDown = !!item.faceDown;
      }
    }
    return normalized;
  }

  function scheduleSave() {
    saveLabel = '保存中…';
    updateSaveIndicator();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveLocal(false), 400);
  }

  function updateSaveIndicator() {
    const label = $('.save-state span');
    if (label) label.textContent = saveLabel;
  }

  async function saveLocal(showNotice = true) {
    clearTimeout(saveTimer);
    saveLabel = '保存中…';
    updateSaveIndicator();
    let success = false;
    const db = await openDatabase();
    if (db) success = await new Promise(resolve => {
      try {
        const tx = db.transaction('projects', 'readwrite');
        tx.objectStore('projects').put(data, 'current');
        tx.oncomplete = () => resolve(true);
        tx.onerror = tx.onabort = () => resolve(false);
      } catch { resolve(false); }
    });
    if (!success) {
      try { localStorage.setItem('oc-playtable-project', JSON.stringify(data)); success = true; } catch { success = false; }
    }
    saveLabel = success ? '保存済み' : 'ファイルに書き出してください';
    updateSaveIndicator();
    if (showNotice) toast(success ? 'この端末に保存しました' : '端末内保存に失敗しました。JSONを書き出してください');
    return success;
  }

  function logAction(text) {
    data.logs.push({ id: uid(), at: new Date().toISOString(), frameId: currentFrame()?.id || null, text });
    if (data.logs.length > 1000) data.logs.splice(0, data.logs.length - 1000);
  }

  function commit(message, options = {}) {
    if (message) logAction(message);
    scheduleSave();
    if (!options.silent) toast(options.notice || message || '更新しました');
  }

  function toast(message) {
    const region = $('#toast-region');
    region.innerHTML = `<div class="toast show">${escapeHtml(message)}</div>`;
    setTimeout(() => { const el = $('.toast', region); if (el) el.classList.remove('show'); }, 2200);
  }

  function cardById(id) { return data.cards.find(card => card.id === id); }
  function caseById(id) { return data.cases.find(item => item.id === id); }
  function playerById(id) { return data.players.find(player => player.id === id); }

  function cardFace(card, small = false, faceDown = false, zoom = false) {
    const compact = small ? ' compact' : '';
    if (!card) return `<div class="card-artwork${compact}"><div class="text-face">?</div></div>`;
    if (faceDown) return `<div class="card-artwork card-artwork-back${compact}"><img class="card-back" src="${CARD_BACK_URL}" alt="裏向きのカード" draggable="false"></div>`;
    if (card.type === 'image' && card.content) return `<div class="card-artwork card-artwork-image${compact}"><img src="${card.content}" alt="${escapeHtml(card.name)}" draggable="false"></div>`;
    if (card.type === 'playing') return `<div class="card-artwork card-artwork-playing${compact}"><div class="playing-card-face ${card.color === 'red' ? 'red' : 'black'}"><span class="playing-corner">${escapeHtml(card.suit)}<br>${escapeHtml(card.rank)}</span><strong>${escapeHtml(card.suit)}</strong><span class="playing-rank">${escapeHtml(card.rank)}</span></div></div>`;
    const text = String(card.text ?? card.name);
    const divisor = Math.max(text.length + 2, 4);
    const size = small ? Math.max(8, Math.min(11, 105 / divisor)) : zoom ? Math.max(20, Math.min(48, 840 / divisor)) : Math.max(11, Math.min(24, 470 / divisor));
    return `<div class="card-artwork card-artwork-text${compact}"><div class="text-face" style="font-size:${size}px">${escapeHtml(text)}</div><div class="card-label">${escapeHtml(card.name)}</div></div>`;
  }

  function thumbnail(card) {
    return `<div class="library-thumb">${cardFace(card, true)}</div>`;
  }

  function isCardOnTable(cardId, frame = currentFrame()) {
    return !!frame?.board.some(item => (item.cardIds || [item.cardId]).includes(cardId));
  }

  function filteredCards() {
    const frame = currentFrame();
    return data.cards.filter(card => {
      const inCase = caseFilter === 'all' || (caseFilter === 'none' ? !card.caseId : card.caseId === caseFilter);
      const onTable = isCardOnTable(card.id, frame);
      const inLocation = locationFilter === 'all' || (locationFilter === 'table' ? onTable : !onTable);
      return inCase && inLocation;
    });
  }

  function renderHome() {
    stopPlayback();
    const previousGameScroll = $('[data-game-scroller]')?.scrollLeft || 0;
    app.innerHTML = `
      <div class="landing">
        <header class="landing-nav">
          <div class="brand"><span class="brand-mark">✳</span><span class="brand-name">OC-PlayTable</span></div>
          <span class="nav-note">A CREATIVE TABLETOP STUDIO</span>
        </header>
        <main class="landing-main">
          ${screen === 'title' ? `
            <section class="hero-copy">
              <span class="eyebrow">A PLAYFUL CREATIVE TOOL</span>
              <h1>OC-<br>PlayTable</h1>
              <div class="hero-jp">オリキャラプレイテーブル</div>
              <p class="hero-desc">キャラクターたちが遊ぶゲームの世界を、カードとコマで自由に組み立てる。ひとつずつ記録して、いつでも再生できる創作テーブルです。</p>
              <button class="btn btn-primary" data-action="go-select">テーブルをひらく　→</button>
              <div class="creator">製作者：9dariZaka＆ChatGPT＆Codex</div>
            </section>
            <section class="hero-visual" aria-hidden="true">
              <div class="hero-orbit"></div>
              <div class="hero-table">
                <div class="hero-card c1"><div class="card-art">✦</div></div>
                <div class="hero-card c2"><div class="card-art">♧</div></div>
                <div class="hero-card c3"><div class="card-art">◈</div></div>
                <div class="table-label">A STORY IN EVERY TURN<strong>FRAME BY FRAME</strong></div>
              </div>
            </section>` : `
            ${renderGameSelect()}`}
        </main>
      </div>`;
    const strip = $('[data-game-scroller]');
    if (strip) {
      strip.scrollLeft = previousGameScroll;
      const selected = $(`[data-game-index="${selectedGameIndex}"]`, strip);
      if (selected) {
        const viewport = strip.getBoundingClientRect();
        const tile = selected.getBoundingClientRect();
        if (tile.left < viewport.left) strip.scrollLeft += tile.left - viewport.left - 8;
        else if (tile.right > viewport.right) strip.scrollLeft += tile.right - viewport.right + 8;
      }
    }
  }

  function gameIcon(game) {
    return game.available
      ? '<span class="game-suit-grid" aria-hidden="true"><i>♥</i><i>♠</i><i>♦</i><i>♣</i></span>'
      : '<span class="game-question" aria-hidden="true">?</span>';
  }

  function gamePreview(game) {
    if (!game.available) return `<div class="game-preview-coming"><span class="coming-mark">?</span><strong>Coming Soon…</strong><small>新しいテーブルを準備しています</small></div>`;
    return `<div class="game-preview-window" aria-label="かんたんカードゲームの画面イメージ">
      <div class="preview-topbar"><span class="preview-brand-dot">✳</span><strong>OC-PlayTable</strong><span class="preview-topline"></span><i></i><i></i><i></i></div>
      <div class="preview-workspace"><div class="preview-players"><b>プレイヤー</b><span>● プレイヤー1</span><span>● プレイヤー2</span><span class="preview-stat">HP　100</span></div>
        <div class="preview-table"><div class="preview-table-mark"></div><div class="preview-playing-card red">♥<small>A</small></div><div class="preview-playing-card black">♠<small>7</small></div><div class="preview-note-card">俺だぜ！</div></div>
        <div class="preview-library"><b>カード</b><i></i><i></i><i></i><i></i></div></div>
      <div class="preview-timeline"><span>◀</span><i></i><i></i><b>コマ 1 / 4</b><i></i><i></i><span>▶</span></div>
    </div>`;
  }

  function renderGameSelect() {
    const game = GAME_CATALOG[selectedGameIndex] || GAME_CATALOG[0];
    return `<section class="game-browser">
      <div class="game-browser-heading"><div><span class="eyebrow">CHOOSE YOUR TABLE</span><h2>遊ぶテーブルを選ぶ</h2><p>想像したい場面を思い浮かべてください。<br>ゲームの種類は今後も増えていきます。</p></div><button class="btn btn-quiet btn-small" data-action="go-title">← タイトルへ戻る</button></div>
      <div class="game-app-strip-wrap"><div class="game-app-strip" data-game-scroller aria-label="ゲーム一覧">${GAME_CATALOG.map((item, index) => `<button class="game-app-tile ${index === selectedGameIndex ? 'active' : ''} ${item.available ? '' : 'upcoming'}" data-action="select-game-item" data-game-index="${index}" aria-pressed="${index === selectedGameIndex}"><span class="game-app-icon">${gameIcon(item)}</span><span class="game-app-label">${item.available ? 'カードゲーム' : 'Coming Soon…'}</span></button>`).join('')}</div></div>
      <div class="game-detail">
        <button class="game-detail-arrow left" data-action="cycle-game" data-direction="-1" aria-label="前のゲーム">＜</button>
        <div class="game-preview">${gamePreview(game)}<span class="preview-caption">${game.available ? '画面イメージ' : '追加予定'}</span></div>
        <section class="game-detail-copy"><span class="game-detail-kicker">${game.available ? 'PLAYABLE TABLE' : 'COMING SOON'}</span><h3>${escapeHtml(game.name)}</h3><p class="game-detail-subtitle">${escapeHtml(game.subtitle)}</p><div class="game-detail-description">${game.description.map(line => `<p>${escapeHtml(line)}</p>`).join('')}</div><ul>${game.features.map(feature => `<li>${escapeHtml(feature)}</li>`).join('')}</ul><button class="btn btn-primary game-start-button" data-action="start-game" ${game.available ? '' : 'disabled'}>${game.available ? 'このテーブルにする　→' : '準備中'}</button></section>
        <button class="game-detail-arrow right" data-action="cycle-game" data-direction="1" aria-label="次のゲーム">＞</button>
      </div>
    </section>`;
  }

  function renderPlayers(frame) {
    const players = data.players.map((player, index) => {
      const hand = frame.hands[player.id] || [];
      const values = data.statusDefs.map(def => `
        <div class="status-row">
          <span class="status-name" title="${escapeHtml(def.name)}">${escapeHtml(def.name)}</span>
          <input class="status-value mono" type="number" value="${Number(frame.statuses[player.id]?.[def.id] ?? def.initial)}" data-action="status-value" data-player="${player.id}" data-status="${def.id}" aria-label="${escapeHtml(def.name)}の値">
          <button class="status-step" data-action="status-step" data-delta="1" data-player="${player.id}" data-status="${def.id}" aria-label="${escapeHtml(def.name)}を1増やす">＋</button>
          <button class="status-step" data-action="status-step" data-delta="-1" data-player="${player.id}" data-status="${def.id}" aria-label="${escapeHtml(def.name)}を1減らす">−</button>
        </div>`).join('');
      return `
        <article class="player-card" data-player-drop="${player.id}">
          <div class="player-row">
            <span class="player-avatar">${index + 1}</span>
            <input class="player-name" value="${escapeHtml(player.name)}" maxlength="32" data-action="rename-player" data-player="${player.id}" aria-label="プレイヤー名">
            <button class="hand-open" data-action="open-hand" data-player="${player.id}">手札 ${hand.length}</button>
          </div>
          ${values || '<div class="status-row"><span class="status-name">ステータスなし</span></div>'}
        </article>`;
    }).join('');
    return `
      <section class="panel left-panel">
        <div class="panel-head"><div><h2 class="panel-title">プレイヤー</h2><span class="panel-subtitle">${data.players.length}人が参加中</span></div><button class="btn btn-light btn-small" data-action="manage-players">管理</button></div>
        <div class="player-list">${players}</div>
        <div class="players-footer"><button class="btn btn-quiet btn-small" data-action="add-player" ${data.players.length >= 20 ? 'disabled' : ''}>＋ プレイヤーを追加</button><button class="btn btn-quiet btn-small" data-action="manage-statuses">ステータス管理</button><span class="player-count">1〜20人</span></div>
      </section>`;
  }

  function renderTable(frame) {
    const board = frame.board.map((item, index) => {
      const card = cardById(item.cardIds?.[0] || item.cardId);
      if (!card) return '';
      const count = item.cardIds?.length || 1;
      const rotation = Number(item.orientations?.[0] ?? item.rotation) || 0;
      const faceDown = !!item.faceDown;
      const scale = Number(data.settings.tableScale) || 1;
      const x = 50 + (Number(item.x) - 50) * scale;
      const y = 50 + (Number(item.y) - 50) * scale;
      const pan = data.settings.tablePan || { x: 0, y: 0 };
      return `<div class="table-card ${selectedCardId === item.id ? 'selected' : ''}" draggable="false" data-board-id="${item.id}" data-action="select-board-card" style="left:calc(${x}% + ${pan.x}px);top:calc(${y}% + ${pan.y}px);z-index:${10 + index};transform:translate(-50%,-50%) rotate(${rotation}deg) scale(${scale})" title="${faceDown ? '裏向きのカード' : escapeHtml(card.name)}">
        ${cardFace(card, false, faceDown)}${count > 1 ? `<span class="stack-count">${count}</span>` : ''}
      </div>`;
    }).join('');
    const projected = renderProjectedHand(frame);
    return `
      <section class="panel board-panel">
        <div class="board-toolbar">
          <span class="panel-title">テーブル</span>
          <span class="board-hint">カードをドラッグして配置 · 中ボタン／矢印キーでテーブル移動</span>
          <span class="spacer"></span>
          <button class="btn btn-primary btn-small" data-action="create-card">＋カード作成</button>
          <button class="btn btn-quiet btn-small" data-action="open-library">カード一覧</button>
          <button class="btn btn-quiet btn-small" data-action="default-packs">パック</button>
          <select class="player-selector" data-action="selected-player" aria-label="手札へ移すプレイヤー"><option value="">手札へ移動…</option>${data.players.map(player => `<option value="${player.id}">${escapeHtml(player.name)}</option>`).join('')}</select>
          <button class="btn btn-light btn-small" data-action="send-selected-hand" ${!selectedCardId ? 'disabled' : ''}>渡す</button>
          <button class="btn btn-light btn-small dice-open-button" data-action="open-dice">ダイス</button>
          <label class="table-zoom-control" title="ホイールでもテーブルの表示倍率を変更できます">表示<input type="range" min="0.15" max="1.5" step="0.05" value="${data.settings.tableScale || 1}" data-action="table-scale"><span class="table-zoom-label">${Math.round((data.settings.tableScale || 1) * 100)}%</span></label>
          <button class="btn btn-quiet btn-small" data-action="toggle-board-wide">${boardWide ? '通常表示' : '広く表示'}</button>
        </div>
        <div class="table-surface" data-table-surface style="--table-scale:${data.settings.tableScale || 1};--table-pan-x:${data.settings.tablePan?.x || 0}px;--table-pan-y:${data.settings.tablePan?.y || 0}px">
          ${board || '<div class="table-empty"><div class="empty-icon">✳</div><strong>テーブルから物語をはじめましょう</strong><span>カード一覧やパックからカードを追加できます</span></div>'}${projected}
        </div>
      </section>`;
  }

  function renderProjectedHand(frame) {
    if (!projectedHand) return '';
    const player = playerById(projectedHand.playerId);
    if (!player) return '';
    const saved = data.settings.handViews?.[player.id] || {};
    const x = Number(saved.x ?? projectedHand.x ?? 5);
    const y = Number(saved.y ?? projectedHand.y ?? 5);
    const scale = Number(saved.scale ?? projectedHand.scale ?? 1);
    const tableScale = Number(data.settings.tableScale) || 1;
    const visualX = 50 + (x - 50) * tableScale;
    const visualY = 50 + (y - 50) * tableScale;
    const pan = data.settings.tablePan || { x: 0, y: 0 };
    const cards = (frame.hands[player.id] || []).map(cardId => {
      const card = cardById(cardId); if (!card) return '';
      return `<div class="projected-hand-card" draggable="true" data-hand-card="${card.id}" data-hand-player="${player.id}" title="ドラッグしてテーブルへ">${cardFace(card, true)}</div>`;
    }).join('');
    return `<aside class="projected-hand" data-projected-hand="${player.id}" style="left:calc(${visualX}% + ${pan.x}px);top:calc(${visualY}% + ${pan.y}px);--hand-scale:${scale};transform:scale(${tableScale})"><div class="projected-hand-head" data-hand-move="${player.id}"><strong>${escapeHtml(player.name)}の手札（${(frame.hands[player.id] || []).length}）</strong><input type="range" min="0.5" max="1.7" step="0.05" value="${scale}" data-hand-size="${player.id}" aria-label="手札カードの表示サイズ"><button data-action="close-projected-hand" aria-label="手札表示を閉じる">×</button></div><div class="projected-hand-cards">${cards || '<small style="padding:8px;color:#d2d9cb;font-size:10px">手札はありません</small>'}</div></aside>`;
  }

  function syncTableScaleVisuals() {
    const scale = Math.max(.15, Math.min(1.5, Number(data.settings.tableScale) || 1));
    const surface = $('[data-table-surface]');
    if (!surface) return;
    const pan = clampTablePan(data.settings.tablePan || { x: 0, y: 0 }, surface.getBoundingClientRect(), scale);
    surface.style.setProperty('--table-scale', scale);
    surface.style.setProperty('--table-pan-x', `${pan.x}px`);
    surface.style.setProperty('--table-pan-y', `${pan.y}px`);
    const rect = surface.getBoundingClientRect();
    let movedIntoBounds = false;
    const cardElements = new Map([...surface.querySelectorAll('[data-board-id]')].map(node => [node.dataset.boardId, node]));
    for (const item of currentFrame()?.board || []) {
      const element = cardElements.get(item.id);
      if (!element) continue;
      const safePoint = clampTablePoint(item, rect, element);
      if (safePoint.x !== Number(item.x) || safePoint.y !== Number(item.y)) {
        item.x = safePoint.x; item.y = safePoint.y; movedIntoBounds = true;
      }
      const x = 50 + (Number(item.x) - 50) * scale;
      const y = 50 + (Number(item.y) - 50) * scale;
      const rotation = Number(item.orientations?.[0] ?? item.rotation) || 0;
      element.style.left = `calc(${x}% + ${pan.x}px)`; element.style.top = `calc(${y}% + ${pan.y}px)`;
      element.style.transform = `translate(-50%,-50%) rotate(${rotation}deg) scale(${scale})`;
    }
    if (movedIntoBounds) scheduleSave();
    const panel = surface.querySelector('.projected-hand');
    if (panel) {
      const playerId = panel.dataset.projectedHand;
      const saved = data.settings.handViews?.[playerId] || {};
      const x = Number(saved.x ?? projectedHand?.x ?? 5);
      const y = Number(saved.y ?? projectedHand?.y ?? 5);
      panel.style.left = `calc(${50 + (x - 50) * scale}% + ${pan.x}px)`;
      panel.style.top = `calc(${50 + (y - 50) * scale}% + ${pan.y}px)`;
      panel.style.transform = `scale(${scale})`;
    }
    const slider = $('[data-action="table-scale"]'); if (slider) slider.value = String(scale);
    const label = $('.table-zoom-label'); if (label) label.textContent = `${Math.round(scale * 100)}%`;
  }

  function tablePointFromScreen(clientX, clientY, rect) {
    const scale = Math.max(.15, Number(data.settings.tableScale) || 1);
    const pan = data.settings.tablePan || { x: 0, y: 0 };
    const screenX = (clientX - rect.left) / rect.width * 100;
    const screenY = (clientY - rect.top) / rect.height * 100;
    const point = {
      x: 50 + (screenX - 50 - pan.x / rect.width * 100) / scale,
      y: 50 + (screenY - 50 - pan.y / rect.height * 100) / scale,
    };
    return clampTablePoint(point, rect);
  }

  function clampTablePoint(point, rect, cardElement = null) {
    const defaultSize = window.innerWidth <= 720 ? 108 : 154;
    const width = cardElement ? Math.max(Number(cardElement.offsetWidth) || 0, Number(cardElement.offsetHeight) || 0) || defaultSize : (window.innerWidth <= 720 ? 77 : 110);
    const height = cardElement ? width : defaultSize;
    const halfWidth = rect.width > 0 ? width / rect.width * 50 : 0;
    const halfHeight = rect.height > 0 ? height / rect.height * 50 : 0;
    const worldHalfWidth = Math.max(0, 50 / .15 - halfWidth);
    const worldHalfHeight = Math.max(0, 50 / .15 - halfHeight);
    return {
      x: Math.max(50 - worldHalfWidth, Math.min(50 + worldHalfWidth, Number(point.x) || 0)),
      y: Math.max(50 - worldHalfHeight, Math.min(50 + worldHalfHeight, Number(point.y) || 0)),
    };
  }

  function clampTablePan(pan, rect, scale = Number(data.settings.tableScale) || 1) {
    if (!(rect.width > 0 && rect.height > 0)) return pan;
    const cardEdge = window.innerWidth <= 720 ? 108 : 154;
    const worldHalfX = 50 / .15 - cardEdge / rect.width * 50;
    const worldHalfY = 50 / .15 - cardEdge / rect.height * 50;
    const maxX = rect.width * Math.max(0, scale * worldHalfX - 50) / 100;
    const maxY = rect.height * Math.max(0, scale * worldHalfY - 50) / 100;
    data.settings.tablePan = {
      x: Math.max(-maxX, Math.min(maxX, Number(pan.x) || 0)),
      y: Math.max(-maxY, Math.min(maxY, Number(pan.y) || 0)),
    };
    return data.settings.tablePan;
  }

  function selectedBoard() { return currentFrame()?.board.find(item => item.id === selectedCardId) || null; }

  function renderCardLibrary() {
    const visibleCards = filteredCards();
    const list = visibleCards.map(card => `
      <div class="library-card" draggable="false" data-library-card="${card.id}" title="ドラッグしてテーブルに置く">
        ${thumbnail(card)}<div class="library-card-name">${escapeHtml(card.name)}</div>
      </div>`).join('');
    const select = `<select data-action="case-filter" aria-label="ケースで絞り込む"><option value="all" ${caseFilter === 'all' ? 'selected' : ''}>すべてのカード</option><option value="none" ${caseFilter === 'none' ? 'selected' : ''}>ケース未登録</option>${data.cases.map(item => `<option value="${item.id}" ${caseFilter === item.id ? 'selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}</select>`;
    const location = `<select data-action="location-filter" aria-label="テーブル上の位置で絞り込む"><option value="all" ${locationFilter === 'all' ? 'selected' : ''}>テーブル状況：すべて</option><option value="table" ${locationFilter === 'table' ? 'selected' : ''}>テーブルにある</option><option value="not-table" ${locationFilter === 'not-table' ? 'selected' : ''}>テーブルにない</option></select>`;
    return `
      <section class="panel right-panel">
        <div class="panel-head"><div><h2 class="panel-title">カードライブラリ</h2><span class="panel-subtitle">${visibleCards.length} / ${data.cards.length}枚</span></div><button class="btn btn-primary btn-small" data-action="create-card">＋ 作成</button></div>
        <div class="library-controls">${select}${location}</div>
        <div class="library-grid">${list || `<div class="library-empty">カードがありません。<br>「＋ 作成」から文字や画像でカードを作りましょう。</div>`}</div>
        <div class="library-footer"><button class="btn btn-quiet btn-small" data-action="manage-cases">ケース</button><button class="btn btn-quiet btn-small" data-action="manage-cards">カードを管理</button></div>
      </section>`;
  }

  function noteRange(note) {
    const frameLimit = Math.max(1, Number(data.settings.maxFrames) || 500);
    return {
      start: note.startMode === 'first' ? 0 : Math.max(0, Math.min(frameLimit - 1, Number(note.startIndex) || 0)),
      end: note.endMode === 'last' ? Math.max(0, data.frames.length - 1) : Math.max(0, Math.min(frameLimit - 1, Number(note.endIndex) || 0)),
    };
  }

  function currentMemoDraft() {
    const max = Math.max(1, Number(data.settings.maxFrames) || 500);
    if (!memoDraft) memoDraft = { title: '', text: '', startMode: 'now', startIndex: frameIndex(), endMode: 'last', endIndex: Math.min(max - 1, Math.max(0, data.frames.length - 1)) };
    if (memoDraft.startMode === 'now' && !memoDraft.title && !memoDraft.text) memoDraft.startIndex = frameIndex();
    if (memoDraft.endMode === 'last') memoDraft.endIndex = Math.min(max - 1, Math.max(0, data.frames.length - 1));
    return memoDraft;
  }

  function renderMemoPanel() {
    const totalFrames = Math.max(1, Number(data.settings.maxFrames) || 500);
    const draft = currentMemoDraft();
    const visibleNotes = (data.notes || []).filter(note => {
      const range = noteRange(note);
      return frameIndex() >= range.start && frameIndex() <= range.end;
    });
    const notes = visibleNotes.map(note => {
      const range = noteRange(note);
      const editing = editingNoteId === note.id;
      const content = editing
        ? `<div class="memo-edit-fields"><input id="memo-edit-title" maxlength="10" value="${escapeHtml(editingNoteDraft?.title ?? note.title ?? '')}" placeholder="タイトル（10文字まで）" aria-label="タイトルを編集"><textarea id="memo-edit-text" rows="4" aria-label="メモの内容を編集">${escapeHtml(editingNoteDraft?.text ?? note.text)}</textarea></div>`
        : `<div class="memo-card-text">${escapeHtml(note.text)}</div>`;
      const editActions = editing
        ? `<button class="memo-edit-save" data-action="save-note-edit" data-note-id="${note.id}" title="変更を保存">保存</button><button class="memo-edit-cancel" data-action="cancel-note-edit" data-note-id="${note.id}" title="編集をやめる">×</button>`
        : `<button class="memo-edit" data-action="edit-note" data-note-id="${note.id}" aria-label="このメモを編集" title="編集">✎</button>`;
      return `<article class="memo-card ${editing ? 'editing' : ''}" data-note-card="${note.id}">
        <header class="memo-card-head"><span class="memo-start-number">${range.start + 1}</span><strong>${escapeHtml(note.title || 'メモ')}</strong><button class="memo-delete" data-action="delete-note" data-note-id="${note.id}" aria-label="このメモを削除">×</button></header>
        ${content}
        <div class="memo-card-footer">
          <div class="memo-card-actions">${editActions}</div>
          <div class="memo-range-control"><select data-action="note-start-mode" data-note-id="${note.id}" aria-label="開始コマ"><option value="now" ${note.startMode === 'now' ? 'selected' : ''}>今のコマ</option><option value="first" ${note.startMode === 'first' ? 'selected' : ''}>最初</option><option value="custom" ${note.startMode === 'custom' ? 'selected' : ''}>指定</option></select><input type="number" min="1" max="${totalFrames}" value="${range.start + 1}" data-action="note-start-index" data-note-id="${note.id}" aria-label="表示開始コマ" ${note.startMode === 'first' ? 'disabled' : ''}></div>
          <span class="memo-range-separator" aria-hidden="true">〜</span>
          <div class="memo-range-control"><select data-action="note-end-mode" data-note-id="${note.id}" aria-label="終了コマ"><option value="now" ${note.endMode === 'now' ? 'selected' : ''}>今のコマ</option><option value="last" ${note.endMode === 'last' ? 'selected' : ''}>最後</option><option value="custom" ${note.endMode === 'custom' ? 'selected' : ''}>指定</option></select><input type="number" min="1" max="${totalFrames}" value="${range.end + 1}" data-action="note-end-index" data-note-id="${note.id}" aria-label="表示終了コマ" ${note.endMode === 'last' ? 'disabled' : ''}></div>
        </div>
      </article>`;
    }).join('');
    return `<div class="memo-panel-content">
      <div class="panel-head memo-panel-head"><div><h2 class="panel-title">メモ</h2><span class="panel-subtitle">コマ ${frameIndex() + 1} に表示中 · ${visibleNotes.length}件</span></div></div>
      <div class="memo-board" data-memo-board>${notes || '<div class="memo-empty"><span>✎</span><strong>このコマにメモはありません</strong><small>下の欄から、場面のアイデアを残せます。</small></div>'}</div>
      <div class="memo-compose"><input id="memo-title" maxlength="10" value="${escapeHtml(draft.title)}" placeholder="タイトル（10文字まで）" aria-label="メモのタイトル"><textarea id="memo-compose" rows="3" placeholder="メモを書く…\nEnterで貼る · Shift+Enterで改行" aria-label="メモを書く">${escapeHtml(draft.text)}</textarea>
        <div class="memo-compose-range"><span>開始</span><div class="memo-range-control"><select id="memo-start-mode" data-action="composer-note-start-mode" aria-label="新しいメモの開始コマ"><option value="now" ${draft.startMode === 'now' ? 'selected' : ''}>今のコマ</option><option value="first" ${draft.startMode === 'first' ? 'selected' : ''}>最初</option><option value="custom" ${draft.startMode === 'custom' ? 'selected' : ''}>指定</option></select><input id="memo-start-index" type="number" min="1" max="${totalFrames}" value="${draft.startIndex + 1}" data-action="composer-note-start-index" aria-label="新しいメモの開始番号" ${draft.startMode === 'first' ? 'disabled' : ''}></div><span class="memo-range-separator" aria-hidden="true">〜</span><span>終了</span><div class="memo-range-control"><select id="memo-end-mode" data-action="composer-note-end-mode" aria-label="新しいメモの終了コマ"><option value="now" ${draft.endMode === 'now' ? 'selected' : ''}>今のコマ</option><option value="last" ${draft.endMode === 'last' ? 'selected' : ''}>最後</option><option value="custom" ${draft.endMode === 'custom' ? 'selected' : ''}>指定</option></select><input id="memo-end-index" type="number" min="1" max="${totalFrames}" value="${draft.endMode === 'last' ? Math.max(1, data.frames.length) : draft.endIndex + 1}" data-action="composer-note-end-index" aria-label="新しいメモの終了番号" ${draft.endMode === 'last' ? 'disabled' : ''}></div></div>
      </div>
    </div>`;
  }

  function renderLibrary() {
    const tabs = `<div class="right-panel-tabs" role="tablist" aria-label="サイドパネル"><button class="right-panel-tab ${rightPanelTab === 'library' ? 'active' : ''}" role="tab" aria-selected="${rightPanelTab === 'library'}" data-action="right-panel-tab" data-tab="library">カードライブラリ</button><button class="right-panel-tab ${rightPanelTab === 'memo' ? 'active' : ''}" role="tab" aria-selected="${rightPanelTab === 'memo'}" data-action="right-panel-tab" data-tab="memo">メモ</button></div>`;
    const body = rightPanelTab === 'memo' ? renderMemoPanel() : renderCardLibrary().replace(/^\s*<section class="panel right-panel">|<\/section>\s*$/g, '');
    return `<section class="panel right-panel right-panel-with-tabs">${tabs}${body}</section>`;
  }

  function postNote() {
    const draft = currentMemoDraft();
    const text = $('#memo-compose')?.value ?? draft.text;
    const title = $('#memo-title')?.value ?? draft.title;
    if (!text.trim()) { $('#memo-compose')?.blur(); return; }
    data.notes ||= [];
    data.notes.push({
      id: uid(), text: text.trim(), title: title.trim().slice(0, 10) || 'メモ',
      startMode: draft.startMode, startIndex: draft.startIndex, endMode: draft.endMode, endIndex: draft.endIndex, createdAt: new Date().toISOString(),
    });
    memoDraft = null;
    renderLibraryPanel();
    const board = $('[data-memo-board]'); if (board) board.scrollTop = board.scrollHeight;
    $('#memo-compose')?.focus();
    scheduleSave(); toast('メモを貼りました');
  }

  function updateComposerRange(target) {
    const draft = currentMemoDraft();
    const max = Math.max(1, Number(data.settings.maxFrames) || 500);
    if (target.matches('[data-action="composer-note-start-mode"]')) {
      draft.startMode = target.value;
      if (target.value === 'now') draft.startIndex = frameIndex();
      if (target.value === 'first') draft.startIndex = 0;
    } else if (target.matches('[data-action="composer-note-end-mode"]')) {
      draft.endMode = target.value;
      if (target.value === 'now') draft.endIndex = frameIndex();
      if (target.value === 'last') draft.endIndex = max - 1;
    } else if (target.matches('[data-action="composer-note-start-index"]')) {
      draft.startMode = 'custom'; draft.startIndex = Math.max(0, Math.min(max - 1, (Number(target.value) || 1) - 1));
    } else if (target.matches('[data-action="composer-note-end-index"]')) {
      draft.endMode = 'custom'; draft.endIndex = Math.max(0, Math.min(max - 1, (Number(target.value) || 1) - 1));
    }
    const startMode = $('#memo-start-mode'); const startIndex = $('#memo-start-index');
    const endMode = $('#memo-end-mode'); const endIndex = $('#memo-end-index');
    if (startMode) startMode.value = draft.startMode;
    if (startIndex) { startIndex.value = String(draft.startIndex + 1); startIndex.disabled = draft.startMode === 'first'; }
    if (endMode) endMode.value = draft.endMode;
    if (endIndex) { endIndex.value = String(draft.endMode === 'last' ? Math.max(1, data.frames.length) : draft.endIndex + 1); endIndex.disabled = draft.endMode === 'last'; }
  }

  function updateNoteRange(target) {
    const note = data.notes?.find(item => item.id === target.dataset.noteId);
    if (!note) return;
    const max = Math.max(1, Number(data.settings.maxFrames) || 500);
    if (target.matches('[data-action="note-start-mode"]')) {
      note.startMode = target.value;
      if (target.value === 'now') note.startIndex = frameIndex();
      if (target.value === 'first') note.startIndex = 0;
    } else if (target.matches('[data-action="note-end-mode"]')) {
      note.endMode = target.value;
      if (target.value === 'now') note.endIndex = frameIndex();
      if (target.value === 'last') note.endIndex = max - 1;
    } else if (target.matches('[data-action="note-start-index"]')) {
      note.startMode = 'custom'; note.startIndex = Math.max(0, Math.min(max - 1, (Number(target.value) || 1) - 1));
    } else if (target.matches('[data-action="note-end-index"]')) {
      note.endMode = 'custom'; note.endIndex = Math.max(0, Math.min(max - 1, (Number(target.value) || 1) - 1));
    }
    renderLibraryPanel(); scheduleSave();
  }

  function saveNoteEdit(noteId) {
    const note = data.notes?.find(item => item.id === noteId);
    if (!note) return;
    const text = $('#memo-edit-text')?.value ?? note.text;
    if (!text.trim()) return toast('メモの内容を入力してください');
    note.title = ($('#memo-edit-title')?.value ?? note.title).trim().slice(0, 10) || 'メモ';
    note.text = text.trim(); editingNoteId = null; editingNoteDraft = null;
    renderLibraryPanel(); scheduleSave(); toast('メモを更新しました');
  }

  function openLibraryModal() {
    const visible = filteredCards();
    const cards = visible.map(card => `<div class="library-card" data-library-card="${card.id}" draggable="true" title="クリックでテーブルに置く">${thumbnail(card)}<div class="library-card-name">${escapeHtml(card.name)}</div></div>`).join('');
    const filters = `<select data-action="library-filter" aria-label="ケースで絞り込む"><option value="all" ${caseFilter === 'all' ? 'selected' : ''}>すべてのカード</option><option value="none" ${caseFilter === 'none' ? 'selected' : ''}>ケース未登録</option>${data.cases.map(item => `<option value="${item.id}" ${caseFilter === item.id ? 'selected' : ''}>${escapeHtml(item.name)}</option>`).join('')}</select>`;
    const position = `<select data-action="library-location-filter" aria-label="テーブル状況で絞り込む"><option value="all" ${locationFilter === 'all' ? 'selected' : ''}>テーブル状況：すべて</option><option value="table" ${locationFilter === 'table' ? 'selected' : ''}>テーブルにある</option><option value="not-table" ${locationFilter === 'not-table' ? 'selected' : ''}>テーブルにない</option></select>`;
    const body = `<div class="library-modal-tools"><button class="btn btn-primary btn-small" data-action="create-card">＋カード作成</button><button class="btn btn-light btn-small" data-action="default-packs">デフォルトパック</button><button class="btn btn-light btn-small" data-action="manage-cases">ケース</button><button class="btn btn-light btn-small" data-action="manage-cards">カード管理</button>${filters}${position}</div><div class="selected-grid">${cards || '<div class="library-empty">条件に合うカードがありません。</div>'}</div>`;
    openModal('カード一覧', body, `<button class="btn btn-quiet" data-action="close-modal">閉じる</button>`, { wide: true });
  }

  function renderTimeline() {
    const frame = currentFrame();
    const chips = data.frames.map((item, index) => `<button class="frame-chip ${index === frameIndex() ? 'active' : ''} ${frameClipboard?.mode === 'cut' && frameClipboard.frameId === item.id ? 'cut-pending' : ''}" data-action="go-frame" data-index="${index}" data-frame-context-index="${index}" title="右クリックで切り取り・コピー・貼り付け · ${escapeHtml(item.name || `コマ ${index + 1}`)}">${String(index + 1).padStart(3, '0')}</button>`).join('');
    return `
      <footer class="timeline">
        <div class="timeline-top">
          <button class="btn btn-quiet btn-small" data-action="first-frame" ${frameIndex() === 0 ? 'disabled' : ''}>|◀ 最初</button>
          <button class="btn btn-light btn-small" data-action="prev-frame" ${frameIndex() === 0 ? 'disabled' : ''}>◀</button>
          <div class="frame-readout">コマ <strong>${frameIndex() + 1}</strong> / ${data.frames.length}</div>
          <button class="btn btn-light btn-small" data-action="next-frame" ${frameIndex() >= data.frames.length - 1 ? 'disabled' : ''}>▶</button>
          <label class="field-label" for="goto-frame">移動</label><input id="goto-frame" class="number-input mono" style="width:58px;min-height:29px" type="number" min="1" max="${data.frames.length}" value="${frameIndex() + 1}" aria-label="移動するコマ番号">
          <span class="spacer"></span>
          <label class="speed-control">速度<select data-action="speed-select">${speedSteps.map(step => `<option value="${step.ms}" ${data.settings.speed === step.ms ? 'selected' : ''}>${step.label}</option>`).join('')}</select></label>
          <button class="btn ${isPlaying ? 'btn-danger' : 'btn-primary'} btn-small" data-action="toggle-play">${isPlaying ? '■ 停止' : '▶ 再生'}</button>
          <button class="btn btn-lime btn-small" data-action="new-frame" ${data.frames.length >= data.settings.maxFrames ? 'disabled' : ''}>＋ コマ</button>
          <button class="btn btn-quiet btn-small" data-action="delete-frame-ask" ${data.frames.length <= 1 ? 'disabled' : ''} title="現在のコマを削除（Qでも開始）">− コマ</button>
        </div>
        <div class="frame-strip">${chips}</div>
        <div class="timeline-caption">A 前へ　D 次へ　SPACE 再生/停止　W/S 速度変更　E コマ追加　Q コマ削除（W→Eで確認）　·　コマを右クリックで移動・複製</div>
      </footer>`;
  }

  function renderWorkspace() {
    if (!data.frames.length) ensureFrame();
    const frame = currentFrame();
    app.innerHTML = `
      <main class="workspace">
        <header class="topbar">
          <button class="brand" style="border:0;background:none;padding:0" data-action="go-title" title="タイトルへ戻る"><span class="brand-mark">✳</span><span class="brand-name">OC-PlayTable</span></button>
          <span class="top-divider"></span>
          <input class="project-name" value="${escapeHtml(data.projectName)}" data-action="project-name" aria-label="プロジェクト名" maxlength="60">
          <div class="top-actions">
            <span class="save-state"><i class="save-dot"></i><span>${escapeHtml(saveLabel)}</span></span>
            <button class="btn btn-quiet btn-small" data-action="new-project">新規</button>
            <button class="btn btn-light btn-small" data-action="save">保存</button>
            <button class="btn btn-quiet btn-small" data-action="export-json">JSON書き出し</button>
            <button class="btn btn-quiet btn-small" data-action="import-json">読み込み</button>
            <button type="button" class="btn btn-quiet btn-small" data-action="manage-settings">設定</button>
            <button class="btn btn-quiet btn-small" data-action="show-logs">ログ</button>
            <input id="import-file" type="file" accept="application/json,.json" class="hidden">
          </div>
        </header>
        <div class="workspace-body ${boardWide ? 'board-wide' : ''} ${!boardWide && window.innerWidth > 720 && window.innerWidth <= 1100 ? 'library-open' : ''}">
          ${renderPlayers(frame)}
          ${renderTable(frame)}
          ${renderLibrary()}
        </div>
        ${renderTimeline()}
      </main>`;
    syncTableScaleVisuals();
    const settingsButton = $('[data-action="manage-settings"]');
    settingsButton?.addEventListener('click', event => {
      event.preventDefault(); event.stopPropagation(); hideCardMenu(); openSettings();
    });
  }

  function renderWorkspacePanels() {
    if (!data.frames.length) ensureFrame();
    const body = $('.workspace-body');
    if (!body) return renderWorkspace();
    body.className = `workspace-body ${boardWide ? 'board-wide' : ''} ${!boardWide && window.innerWidth > 720 && window.innerWidth <= 1100 ? 'library-open' : ''}`;
    const frame = currentFrame();
    body.innerHTML = `${renderPlayers(frame)}${renderTable(frame)}${renderLibrary()}`;
    syncTableScaleVisuals();
    const timeline = $('.timeline');
    if (timeline) {
      const readout = $('.frame-readout', timeline);
      if (readout) readout.innerHTML = `コマ <strong>${frameIndex() + 1}</strong> / ${data.frames.length}`;
      const goto = $('#goto-frame', timeline);
      if (goto) { goto.max = String(data.frames.length); goto.value = String(frameIndex() + 1); }
      $$('[data-action="go-frame"]', timeline).forEach((chip, index) => chip.classList.toggle('active', index === frameIndex()));
      const first = $('[data-action="first-frame"]', timeline); if (first) first.disabled = frameIndex() === 0;
      const previous = $('[data-action="prev-frame"]', timeline); if (previous) previous.disabled = frameIndex() === 0;
      const next = $('[data-action="next-frame"]', timeline); if (next) next.disabled = frameIndex() >= data.frames.length - 1;
      const remove = $('[data-action="delete-frame-ask"]', timeline); if (remove) remove.disabled = data.frames.length <= 1;
    }
    updateSaveIndicator();
  }

  function renderLibraryPanel() {
    const current = $('.right-panel');
    if (!current) return;
    const holder = document.createElement('div');
    holder.innerHTML = renderLibrary();
    current.replaceWith(holder.firstElementChild);
  }

  function render() {
    if (screen === 'workspace') renderWorkspace();
    else renderHome();
  }

  function openModal(title, body, footer = '', options = {}) {
    overlay.innerHTML = `
      <div class="modal-backdrop" data-action="backdrop-close">
        <section class="modal ${options.wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
          <header class="modal-head"><div><h2>${escapeHtml(title)}</h2>${options.subtitle ? `<p>${escapeHtml(options.subtitle)}</p>` : ''}</div><button class="modal-close" data-action="close-modal" aria-label="閉じる">×</button></header>
          <div class="modal-body">${body}</div>${footer ? `<footer class="modal-foot">${footer}</footer>` : ''}
        </section>
      </div>`;
    const first = $('input:not([type=hidden]),button,select,textarea', overlay);
    if (first) setTimeout(() => first.focus(), 20);
  }

  function closeModal() { overlay.innerHTML = ''; cropContext = null; }

  function startGame() {
    ensureFrame();
    screen = 'workspace';
    saveLabel = '保存済み';
    scheduleSave();
    renderWorkspace();
  }

  function goFrame(index, preserveTopbar = false) {
    const target = Number(index);
    if (!Number.isInteger(target) || target < 0 || target >= data.frames.length) return;
    data.currentFrameIndex = target;
    selectedCardId = null; collectTargetId = null;
    if (preserveTopbar) renderWorkspacePanels(); else renderWorkspace();
    scheduleSave();
  }

  function addFrame() {
    if (data.frames.length >= Number(data.settings.maxFrames || 500)) return toast(`設定上限の${data.settings.maxFrames}コマに達しました`);
    const previous = currentFrame();
    const next = { ...deepClone(previous), id: uid(), name: `コマ ${data.frames.length + 1}`, createdAt: new Date().toISOString() };
    data.frames.push(next);
    data.currentFrameIndex = data.frames.length - 1;
    selectedCardId = null; collectTargetId = null;
    logAction(`${next.name}を作成（${previous.name}の状態を引き継ぎ）`);
    renderWorkspace();
    scheduleSave();
    toast(`${next.name}を追加しました`);
  }

  function openFrameDeleteChord() {
    if (data.frames.length <= 1) return toast('最後の1コマは削除できません');
    if (isPlaying) { stopPlayback(); renderWorkspace(); }
    deleteChordStep = 1;
    openModal('コマを削除', `<div class="confirm-box"><strong>本当にこのコマを消したい場合は「we」と入力してください。</strong><br><span class="delete-frame-step">入力欄はありません。キーボードでW、Eの順に続けて押してください。ほかのキーを押すと元の画面に戻ります。</span></div>`, `<button class="btn btn-quiet" data-action="cancel-frame-delete">やめる</button>`);
  }

  function deleteCurrentFrame() {
    if (data.frames.length <= 1) { deleteChordStep = 0; closeModal(); return toast('最後の1コマは削除できません'); }
    const removed = currentFrame();
    const index = frameIndex();
    data.frames.splice(index, 1);
    data.currentFrameIndex = Math.min(index, data.frames.length - 1);
    deleteChordStep = 0; selectedCardId = null; collectTargetId = null;
    logAction(`${removed.name}を削除`);
    closeModal(); renderWorkspace(); scheduleSave(); toast(`${removed.name}を削除しました`);
  }

  function pasteCutFrame(targetIndex) {
    if (frameClipboard?.mode !== 'cut') return;
    const sourceIndex = data.frames.findIndex(frame => frame.id === frameClipboard.frameId);
    if (sourceIndex < 0) { frameClipboard = null; return toast('切り取ったコマが見つかりません'); }
    const [moving] = data.frames.splice(sourceIndex, 1);
    const insertionIndex = Math.max(0, Math.min(data.frames.length, Number(targetIndex) || 0));
    data.frames.splice(insertionIndex, 0, moving);
    data.currentFrameIndex = insertionIndex;
    frameClipboard = null; selectedCardId = null; collectTargetId = null;
    logAction(`${moving.name}をコマ${insertionIndex + 1}へ移動`);
    hideCardMenu(); renderWorkspace(); scheduleSave(); toast(`コマを${insertionIndex + 1}番目へ移動しました`);
  }

  function pasteCopiedFrameRight(targetIndex) {
    if (frameClipboard?.mode !== 'copy') return;
    if (data.frames.length >= Number(data.settings.maxFrames || 500)) return toast(`設定上限の${data.settings.maxFrames}コマに達しました`);
    const source = deepClone(frameClipboard.frame);
    source.id = uid(); source.name = `${frameClipboard.frame.name || 'コマ'} コピー`; source.createdAt = new Date().toISOString();
    const insertionIndex = Math.max(0, Math.min(data.frames.length, Number(targetIndex) + 1));
    data.frames.splice(insertionIndex, 0, source);
    data.currentFrameIndex = insertionIndex;
    selectedCardId = null; collectTargetId = null;
    logAction(`${source.name}をコマ${insertionIndex + 1}に挿入`);
    hideCardMenu(); renderWorkspace(); scheduleSave(); toast('コピーしたコマを右に挿入しました');
  }

  function moveSelectedToHand(playerId) {
    const frame = currentFrame();
    const item = frame?.board.find(row => row.id === selectedCardId);
    const player = playerById(playerId);
    if (!item || !player) return toast('場のカードを選択してください');
    transferBoardStackToHand(item, playerId);
  }

  function transferBoardStackToHand(item, playerId) {
    const frame = currentFrame();
    const player = playerById(playerId);
    if (!frame || !item || !player) return;
    normalizeStack(item);
    const cardIds = [...item.cardIds];
    frame.hands[playerId].push(...cardIds);
    frame.board = frame.board.filter(row => row.id !== item.id);
    selectedCardId = null;
    if (collectTargetId === item.id) collectTargetId = null;
    logAction(`${player.name}の手札に${cardIds.length}枚のカードを移動`);
    renderWorkspace(); scheduleSave();
  }

  function addToTable(cardIds, position = null, name = '') {
    const frame = currentFrame();
    if (!frame) return;
    const ids = cardIds.filter(id => cardById(id) && !frame.board.some(row => row.cardIds?.includes(id) || row.cardId === id) && !Object.values(frame.hands).some(hand => hand.includes(id)));
    if (!ids.length) return toast('選んだカードはすでにテーブルか手札にあります');
    const item = { id: uid(), cardIds: ids, orientations: ids.map(() => 0), x: position?.x ?? 50 + Math.round(Math.random() * 10 - 5), y: position?.y ?? 45 + Math.round(Math.random() * 10 - 5), rotation: 0, faceDown: false, label: name };
    frame.board.push(item);
    selectedCardId = item.id;
    renderWorkspace(); scheduleSave();
    return item;
  }

  function setCardCase(cardId, caseId) {
    const card = cardById(cardId);
    if (card) card.caseId = caseId || null;
  }

  function openCardCreator() {
    const cases = `<option value="">ケースに登録しない</option>${data.cases.map(item => `<option value="${item.id}">${escapeHtml(item.name)}</option>`).join('')}`;
    openModal('カードを作成', `
      <div class="inline-fields" style="margin-bottom:14px"><button class="btn btn-primary btn-small" data-action="creator-tab" data-tab="text">文字から作成</button><button class="btn btn-light btn-small" data-action="creator-tab" data-tab="image">画像から作成</button></div>
      <div data-creator-panel="text">
        <div class="field"><label for="card-text">カードの文字</label><textarea id="card-text" placeholder="1行ずつ別のカードになります&#10;村人&#10;人狼&#10;占い師&#10;怪盗"></textarea><span class="field-help">空行を除き、改行ごとに1枚作成します。長い文章はカード内で自動改行されます。</span></div>
        <div class="field"><label for="text-name-prefix">カード名（任意）</label><input id="text-name-prefix" class="text-input" placeholder="未入力ならカードの文字を名前にします"><span class="field-help">名前を入力した場合、複数枚には末尾に番号を付けます。</span></div>
        <div class="field"><label for="text-case">登録するケース</label><select id="text-case">${cases}</select></div>
        <button class="btn btn-primary" data-action="create-text-cards">カードを作成</button>
      </div>
      <div data-creator-panel="image" class="hidden">
        <div class="field"><label for="image-files">画像ファイル（複数選択可）</label><input id="image-files" type="file" accept="image/*" multiple class="text-input"><span id="image-file-label" class="field-help">選んだ画像はファイル選択画面の順序で読み込みます。</span></div>
        <div class="field"><label for="image-card-name">カード名（任意）</label><input id="image-card-name" class="text-input" placeholder="入力しない場合の名前を下から選べます"></div>
        <div class="field"><label for="image-name-fallback">カード名が未入力の場合</label><select id="image-name-fallback"><option value="filename">画像ファイル名</option><option value="number">連番（1、2、3…）</option></select></div>
        <label class="check-row" style="margin:12px 0 17px"><input id="manual-crop" type="checkbox"> 手動で画像をトリミングする</label>
        <div class="field"><label for="image-case">登録するケース</label><select id="image-case">${cases}</select></div>
        <div class="field-help" style="margin-bottom:15px">トリミングをしない場合は画像全体をカードに収めます。トリミングをする場合は、カード枠内で画像を移動・拡大できます。</div>
        <button class="btn btn-primary" data-action="create-image-cards">選択した画像を作成</button>
      </div>`, '', { wide: false });
  }

  function fileToDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error(`${file.name}を読み込めませんでした`));
      reader.readAsDataURL(file);
    });
  }

  function makeCard(name, type, content, caseId, cropExport = false) {
    const card = { id: uid(), name: name || 'カード', type, content, caseId: caseId || null, cropExport, createdAt: new Date().toISOString() };
    data.cards.push(card);
    return card;
  }

  function getImageCardName(entry, index, context) {
    const prefix = context.namePrefix?.trim();
    if (prefix) return context.files.length > 1 ? `${prefix} ${index + 1}` : prefix;
    return context.nameFallback === 'number' ? String(index + 1) : entry.file.name.replace(/\.[^.]+$/, '');
  }

  async function createImageCards() {
    const files = [...($('#image-files')?.files || [])].filter(file => file.type.startsWith('image/'));
    if (!files.length) return toast('画像を選択してください');
    const caseId = $('#image-case')?.value || null;
    const manual = $('#manual-crop')?.checked || false;
    const namePrefix = $('#image-card-name')?.value.trim() || '';
    const nameFallback = $('#image-name-fallback')?.value || 'filename';
    const fileList = await Promise.all(files.map(async file => ({ file, dataURL: await fileToDataURL(file) })));
    if (!manual) {
      fileList.forEach((entry, index) => makeCard(getImageCardName(entry, index, { files: fileList, namePrefix, nameFallback }), 'image', entry.dataURL, caseId, false));
      closeModal(); renderWorkspace(); commit(`${fileList.length}枚の画像カードを作成`, { notice: `${fileList.length}枚の画像カードを作成しました` });
      return;
    }
    cropContext = { files: fileList, index: 0, caseId, createdIds: [], namePrefix, nameFallback, zoom: 1, offsetX: 0, offsetY: 0 };
    showCropModal();
  }

  function showCropModal() {
    const context = cropContext;
    if (!context) return;
    const entry = context.files[context.index];
    const img = new Image();
    img.onload = () => {
      context.naturalWidth = img.naturalWidth; context.naturalHeight = img.naturalHeight;
      openModal('画像をトリミング', `
        <div style="display:flex;justify-content:space-between;align-items:center;color:#76837a;font-size:11px"><span>${context.index + 1} / ${context.files.length}　${escapeHtml(entry.file.name)}</span><span>カード比率 5 : 7</span></div>
        <div class="crop-stage" id="crop-stage"><img id="crop-image" src="${entry.dataURL}" alt="トリミング対象"></div>
        <label class="crop-slider">拡大縮小<input id="crop-zoom" type="range" min="0.2" max="10" step="0.01" value="1"><span id="crop-zoom-label">100%</span></label>
        <p class="field-help" style="text-align:center;margin:12px 0 0">画像をドラッグして位置を調整、ホイールかスライダーで拡大縮小します。</p>
      `, `
        <button class="btn btn-quiet" data-action="cancel-crop">やめる</button><span style="flex:1"></span><button class="btn btn-primary" data-action="crop-done">${context.index + 1 < context.files.length ? 'できた　次の画像へ →' : 'できた　カードを完成'}</button>
      `, { wide: true });
      setupCropControls();
    };
    img.src = entry.dataURL;
  }

  function setupCropControls() {
    const stage = $('#crop-stage');
    const img = $('#crop-image');
    const slider = $('#crop-zoom');
    if (!stage || !img || !slider) return;
    const context = cropContext;
    if (context.initializedIndex !== context.index) {
      context.fit = Math.max((stage.clientWidth - 12) / context.naturalWidth, (stage.clientHeight - 12) / context.naturalHeight);
      context.zoom = 1; context.offsetX = 0; context.offsetY = 0;
      context.initializedIndex = context.index;
    }
    slider.value = String(context.zoom);
    const update = () => {
      const width = context.naturalWidth * context.fit * context.zoom;
      img.style.width = `${width}px`;
      img.style.height = `${context.naturalHeight * context.fit * context.zoom}px`;
      img.style.left = `calc(50% + ${context.offsetX}px)`;
      img.style.top = `calc(50% + ${context.offsetY}px)`;
      $('#crop-zoom-label').textContent = `${Math.round(context.zoom * 100)}%`;
    };
    update();
    slider.addEventListener('input', () => { context.zoom = Number(slider.value); update(); });
    stage.addEventListener('wheel', event => {
      event.preventDefault();
      context.zoom = Math.max(.2, Math.min(10, context.zoom + (event.deltaY < 0 ? .16 : -.16)));
      slider.value = String(context.zoom); update();
    }, { passive: false });
    let pointer = null;
    stage.addEventListener('pointerdown', event => { pointer = { x: event.clientX, y: event.clientY, ox: context.offsetX, oy: context.offsetY }; stage.setPointerCapture(event.pointerId); });
    stage.addEventListener('pointermove', event => { if (!pointer) return; context.offsetX = pointer.ox + event.clientX - pointer.x; context.offsetY = pointer.oy + event.clientY - pointer.y; update(); });
    stage.addEventListener('pointerup', () => { pointer = null; });
    stage.addEventListener('pointercancel', () => { pointer = null; });
    context.updateCrop = update;
  }

  function finishCrop() {
    const context = cropContext;
    const stage = $('#crop-stage');
    const image = $('#crop-image');
    if (!context || !stage || !image) return;
    const innerW = stage.clientWidth - 12;
    const innerH = stage.clientHeight - 12;
    const width = context.naturalWidth * context.fit * context.zoom;
    const height = context.naturalHeight * context.fit * context.zoom;
    const canvas = document.createElement('canvas');
    canvas.width = 500; canvas.height = 700;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f7f4eb'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    const sx = canvas.width / innerW;
    const sy = canvas.height / innerH;
    const dx = (innerW / 2 + context.offsetX - width / 2) * sx;
    const dy = (innerH / 2 + context.offsetY - height / 2) * sy;
    ctx.drawImage(image, dx, dy, width * sx, height * sy);
    const entry = context.files[context.index];
    const card = makeCard(getImageCardName(entry, context.index, context), 'image', canvas.toDataURL('image/jpeg', .92), context.caseId, true);
    context.createdIds.push(card.id);
    scheduleSave();
    context.index++;
    if (context.index < context.files.length) showCropModal();
    else {
      const count = context.createdIds.length;
      cropContext = null; closeModal(); renderWorkspace(); commit(`${count}枚のトリミング済みカードを作成`, { notice: `${count}枚のカードを作成しました` });
    }
  }

  function showCropCancel() {
    const body = `<div class="confirm-box"><strong>トリミング編集をやめますか？</strong><br>「途中まで反映」は、すでに「できた」で確定したカードを残します。「編集をなかったことにする」は、今回作ったカードをすべて取り消します。</div>`;
    openModal('トリミング編集をやめますか？', body, `
      <button class="btn btn-light" data-action="crop-cancel-keep">途中まで反映させてやめる</button>
      <button class="btn btn-danger" data-action="crop-cancel-discard">編集をなかったことにする</button>
      <button class="btn btn-quiet" data-action="crop-cancel-stay">やめない</button>
    `);
  }

  function exportProject() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `${safeName(data.projectName)}.ocplaytable.json`);
    toast('JSONプロジェクトを書き出しました');
  }

  function safeName(value) { return String(value || 'OC-PlayTable').replace(/[\\/:*?"<>|]/g, '_').slice(0, 80); }

  function downloadBlob(blob, filename) {
    const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = filename; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href), 2000);
  }

  function bytesFromDataURL(dataURL) {
    const base64 = dataURL.split(',')[1] || '';
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  const crcTable = (() => { const table = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; table[n] = c >>> 0; } return table; })();
  function crc32(bytes) { let c = 0xffffffff; for (const byte of bytes) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }

  function zipStored(entries) {
    const encoder = new TextEncoder();
    const localParts = []; const centralParts = [];
    let offset = 0;
    for (const entry of entries) {
      const name = encoder.encode(entry.name);
      const bytes = entry.bytes;
      const crc = crc32(bytes);
      const local = new Uint8Array(30 + name.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x0800, true); lv.setUint16(8, 0, true);
      lv.setUint32(14, crc, true); lv.setUint32(18, bytes.length, true); lv.setUint32(22, bytes.length, true); lv.setUint16(26, name.length, true); local.set(name, 30);
      localParts.push(local, bytes);
      const central = new Uint8Array(46 + name.length); const cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, bytes.length, true); cv.setUint32(24, bytes.length, true); cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true); central.set(name, 46);
      centralParts.push(central); offset += local.length + bytes.length;
    }
    const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
    const end = new Uint8Array(22); const ev = new DataView(end.buffer); ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, entries.length, true); ev.setUint16(10, entries.length, true); ev.setUint32(12, centralSize, true); ev.setUint32(16, offset, true);
    return new Blob([...localParts, ...centralParts, end], { type: 'application/zip' });
  }

  function exportCroppedZip() {
    const cards = data.cards.filter(card => card.cropExport && card.type === 'image');
    if (!cards.length) return toast('書き出せるトリミング済み画像がありません');
    const entries = cards.map((card, index) => ({ name: `${String(index + 1).padStart(3, '0')}_${safeName(card.name)}.jpg`, bytes: bytesFromDataURL(card.content) }));
    downloadBlob(zipStored(entries), `${safeName(data.projectName)}_cards.zip`);
    toast(`${cards.length}枚のJPEGをZIPにまとめました`);
  }

  function imageForCanvas(url) {
    return new Promise((resolve, reject) => {
      const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = url;
    });
  }

  async function cardJpegBytes(card) {
    const canvas = document.createElement('canvas'); canvas.width = 500; canvas.height = 700;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fbf8ee'; ctx.fillRect(0, 0, 500, 700);
    ctx.strokeStyle = '#d9d2c0'; ctx.lineWidth = 6; ctx.strokeRect(12, 12, 476, 676);
    if (card.type === 'image' && card.content) {
      const image = await imageForCanvas(card.content);
      const scale = Math.min(440 / image.naturalWidth, 640 / image.naturalHeight);
      const w = image.naturalWidth * scale, h = image.naturalHeight * scale;
      ctx.drawImage(image, (500 - w) / 2, (700 - h) / 2, w, h);
    } else if (card.type === 'playing') {
      const color = card.color === 'red' ? '#c34442' : '#253b32';
      ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = 'bold 36px Georgia'; ctx.fillText(`${card.suit} ${card.rank}`, 250, 98);
      ctx.font = '150px Georgia'; ctx.fillText(card.suit, 250, 345);
      ctx.font = 'bold 46px Georgia'; ctx.fillText(card.rank, 250, 560);
    } else {
      const text = String(card.text ?? card.name ?? '');
      const lines = [];
      const maxChars = 12;
      for (let i = 0; i < text.length; i += maxChars) lines.push(text.slice(i, i + maxChars));
      const lineHeight = Math.min(82, 580 / Math.max(lines.length, 1));
      const fontSize = Math.max(22, Math.min(58, lineHeight * .78));
      ctx.fillStyle = '#30483c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 ${fontSize}px sans-serif`;
      const startY = 350 - ((lines.length - 1) * lineHeight) / 2;
      lines.forEach((line, index) => ctx.fillText(line, 250, startY + index * lineHeight, 430));
    }
    const jpeg = canvas.toDataURL('image/jpeg', .94);
    canvas.width = 1; canvas.height = 1;
    return bytesFromDataURL(jpeg);
  }

  async function exportCardImages(cards, baseName) {
    if (!cards.length) return toast('画像を書き出すカードを選択してください');
    try {
      const entries = [];
      for (const card of cards) entries.push({ name: `${safeName(card.name)}.jpg`, bytes: await cardJpegBytes(card) });
      if (entries.length === 1) downloadBlob(new Blob([entries[0].bytes], { type: 'image/jpeg' }), entries[0].name);
      else downloadBlob(zipStored(entries), `${safeName(baseName || 'cards')}_images.zip`);
      toast(entries.length === 1 ? 'JPEG画像を書き出しました' : `${entries.length}枚のJPEGをZIPにまとめました`);
    } catch { toast('画像を書き出せませんでした'); }
  }

  function importProjectFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      let candidate;
      try { candidate = JSON.parse(String(reader.result)); } catch { return toast('JSONを読み取れません。ファイルを確認してください'); }
      if (!isValidProject(candidate)) return toast('OC-PlayTableのプロジェクト形式ではありません');
      openModal('プロジェクトを読み込み', `<div class="confirm-box">現在のプロジェクトを、読み込むデータに置き換えます。読み込む前に現在の内容をJSONとして保存しますか？</div>`, `
        <button class="btn btn-quiet" data-action="close-modal">キャンセル</button>
        <button class="btn btn-light" data-action="export-json">現在の内容を保存</button>
        <button class="btn btn-primary" data-action="confirm-import">読み込む</button>
      `);
      pendingImport = candidate;
    };
    reader.readAsText(file);
  }

  function managePlayers() {
    const body = `<p class="modal-note">プレイヤーは1〜20人まで。名前の変更はすべてのコマに反映されます。削除すると各コマの手札とステータスも削除されます。</p><div class="case-list">${data.players.map((player, index) => `<div class="case-row"><span class="player-avatar">${index + 1}</span><input class="text-input" value="${escapeHtml(player.name)}" data-player-name-edit="${player.id}" maxlength="32"><span class="case-count">手札 ${currentFrame().hands[player.id]?.length || 0}枚</span><button class="btn btn-quiet btn-small" data-action="delete-player" data-player="${player.id}" ${data.players.length <= 1 ? 'disabled' : ''}>削除</button></div>`).join('')}</div>`;
    openModal('プレイヤー管理', body, `<button class="btn btn-quiet" data-action="close-modal">閉じる</button><button class="btn btn-primary" data-action="modal-add-player" ${data.players.length >= 20 ? 'disabled' : ''}>＋ プレイヤーを追加</button>`);
  }

  function manageCases() {
    const body = `<p class="modal-note">ケースごとにカードを整理できます。ケースの「テーブルへ」で未配置カードをまとめて置き、「一括収納」で登録カードを場・手札からケースへ戻します。ケース単位でJSONを持ち出し、複製できます。</p><div class="case-list">${data.cases.map(item => `<div class="case-row"><input class="text-input" value="${escapeHtml(item.name)}" data-case-name="${item.id}" maxlength="40"><span class="case-count">${data.cards.filter(card => card.caseId === item.id).length}枚</span><button class="btn btn-light btn-small" data-action="case-to-table" data-case="${item.id}">テーブルへ</button><button class="btn btn-light btn-small" data-action="store-case" data-case="${item.id}">一括収納</button><button class="btn btn-light btn-small" data-action="export-case-json" data-case="${item.id}">JSON保存</button><button class="btn btn-light btn-small" data-action="export-case-images" data-case="${item.id}">画像ZIP</button><button class="btn btn-quiet btn-small" data-action="duplicate-case" data-case="${item.id}">複製</button><button class="btn btn-danger btn-small" data-action="delete-case" data-case="${item.id}">削除</button></div>`).join('') || '<div class="library-empty">ケースはまだありません。</div>'}</div><input id="case-import-file" type="file" accept="application/json,.json" class="hidden">`;
    openModal('カードケース', body, `<button class="btn btn-quiet" data-action="close-modal">閉じる</button><button class="btn btn-light" data-action="default-packs">デフォルトパック</button><button class="btn btn-light" data-action="import-case">ケースを読み込む</button><button class="btn btn-primary" data-action="new-case">＋ ケースを作成</button>`);
  }

  function openDefaultPacks() {
    const body = `<p class="modal-note">パックを使うと、カードとケースが追加されます。追加後は通常のケースと同じように、カードを場へ出す、手札へ配る、収納する操作ができます。</p><div class="case-list">${DEFAULT_PACKS.map(pack => {
      const existing = data.cases.find(item => item.sourcePackId === pack.id);
      return `<div class="setting-row"><div><strong>${escapeHtml(pack.name)}</strong><small>${escapeHtml(pack.description)}<br>${pack.cards.length}枚</small></div><button class="btn ${existing ? 'btn-light' : 'btn-primary'} btn-small" data-action="use-default-pack" data-pack="${pack.id}">${existing ? 'ケースを開く' : 'このパックを使う'}</button></div>`;
    }).join('')}</div>`;
    openModal('デフォルトパック', body, `<button class="btn btn-quiet" data-action="close-modal">閉じる</button>`, { wide: true });
  }

  function useDefaultPack(packId) {
    const pack = DEFAULT_PACKS.find(item => item.id === packId); if (!pack) return;
    let item = data.cases.find(row => row.sourcePackId === pack.id);
    if (!item) {
      item = { id: uid(), name: pack.name, sourcePackId: pack.id };
      data.cases.push(item);
      for (const descriptor of pack.cards) {
        const card = typeof descriptor === 'string'
          ? makeCard(descriptor, 'text', null, item.id)
          : makeCard(descriptor.name, descriptor.type, null, item.id);
        if (typeof descriptor === 'object') Object.assign(card, { suit: descriptor.suit, rank: descriptor.rank, color: descriptor.color });
      }
      logAction(`デフォルトパック「${pack.name}」を追加（${pack.cards.length}枚）`);
      toast(`「${pack.name}」をケースに追加しました`);
    } else {
      toast(`ケース「${item.name}」をカード一覧に表示しました`);
    }
    caseFilter = item.id;
    closeModal(); renderWorkspace(); scheduleSave();
  }

  function duplicateCase(caseId) {
    const original = caseById(caseId); if (!original) return;
    const duplicate = { id: uid(), name: `${original.name} のコピー` };
    data.cases.push(duplicate);
    for (const card of data.cards.filter(item => item.caseId === caseId)) {
      const copy = { ...deepClone(card), id: uid(), caseId: duplicate.id, createdAt: new Date().toISOString() };
      data.cards.push(copy);
    }
    logAction(`ケース「${original.name}」を複製`);
    manageCases(); renderWorkspace(); scheduleSave(); toast(`「${duplicate.name}」を作成しました`);
  }

  function exportCaseJson(caseId) {
    const item = caseById(caseId); if (!item) return;
    const cards = data.cards.filter(card => card.caseId === caseId);
    const payload = { format: 'oc-playtable-case', version: 1, case: { name: item.name }, cards };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), `${safeName(item.name)}.ocplaytable-case.json`);
    toast(`ケース「${item.name}」を書き出しました`);
  }

  function importCaseFile(file) {
    const reader = new FileReader();
    reader.onload = () => {
      let payload;
      try { payload = JSON.parse(String(reader.result)); } catch { return toast('ケースJSONを読み取れません'); }
      if (payload?.format !== 'oc-playtable-case' || !Array.isArray(payload.cards) || !payload.case?.name) return toast('OC-PlayTableのケースデータではありません');
      const item = { id: uid(), name: String(payload.case.name).slice(0, 40) };
      data.cases.push(item);
      for (const source of payload.cards) {
        if (!source || !['text', 'image', 'playing'].includes(source.type)) continue;
        const copy = { ...source, id: uid(), caseId: item.id, createdAt: new Date().toISOString() };
        data.cards.push(copy);
      }
      caseFilter = item.id; logAction(`ケース「${item.name}」を読み込み`);
      closeModal(); manageCases(); renderWorkspace(); scheduleSave(); toast(`ケース「${item.name}」を読み込みました`);
    };
    reader.readAsText(file);
  }

  function confirmDeleteCase(caseId) {
    const item = caseById(caseId); if (!item) return;
    const count = data.cards.filter(card => card.caseId === caseId).length;
    openModal('ケースを削除', `
      <p class="modal-note">「${escapeHtml(item.name)}」と登録カード ${count}枚をどうしますか？削除するケース名を正確に入力してください。</p>
      <div class="field"><label for="case-delete-name">ケース名</label><input id="case-delete-name" class="text-input" placeholder="${escapeHtml(item.name)}" autocomplete="off"></div>
      <div class="field"><span class="field-label">削除方法</span><label class="check-row"><input type="radio" name="case-delete-mode" value="keep" checked> 登録カードはのこす（未登録にする）</label><label class="check-row" style="margin-top:8px"><input type="radio" name="case-delete-mode" value="delete"> 登録カードごと消す</label></div>
    `, `<button class="btn btn-quiet" data-action="manage-cases">キャンセル</button><button class="btn btn-danger" data-action="confirm-delete-case" data-case="${caseId}">入力を確認して削除</button>`);
  }

  function manageCards() {
    const cards = data.cards;
    const body = `<p class="modal-note">複数選択して、ケース登録や削除をまとめて行えます。削除したカードは、すべてのコマの場と手札からも取り除かれます。</p>
      <div class="card-image-tools"><button class="btn btn-light btn-small" data-action="store-all-cards">テーブルと手札を全部収納</button><button class="btn btn-light btn-small" data-action="bulk-export-images">選択カードをJPEG保存</button></div>
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:12px;flex-wrap:wrap"><button class="btn btn-light btn-small" data-action="select-all-cards">すべて選択</button><button class="btn btn-quiet btn-small" data-action="select-none-cards">選択解除</button><span id="selection-count" class="field-help">0枚選択</span><span style="flex:1"></span><button class="btn btn-light btn-small" data-action="bulk-to-table">選択を並べる</button><button class="btn btn-light btn-small" data-action="bulk-deck-to-table">山札として出す</button><select id="bulk-case" class="player-selector"><option value="">ケース未登録にする</option>${data.cases.map(item => `<option value="${item.id}">${escapeHtml(item.name)}</option>`).join('')}</select><button class="btn btn-light btn-small" data-action="bulk-case">ケース登録</button><button class="btn btn-danger btn-small" data-action="bulk-delete">選択を削除</button></div>
      <div class="selected-grid">${cards.map(card => `<div class="select-card" data-select-card="${card.id}"><input type="checkbox" value="${card.id}"><div>${thumbnail(card)}</div><input class="card-name-edit" type="text" value="${escapeHtml(card.name)}" data-card-name-edit="${card.id}" aria-label="${escapeHtml(card.name)}の名前"><div class="field-help" style="text-align:center">${escapeHtml(caseById(card.caseId)?.name || '未登録')}</div></div>`).join('') || '<div class="library-empty">カードがありません。</div>'}</div>`;
    openModal('カードの一括管理', body, `<button class="btn btn-quiet" data-action="close-modal">閉じる</button>`, { wide: true });
  }

  function selectedBulkCards() { return $$('input[type=checkbox]:checked', overlay).map(input => input.value); }

  function commitCardName(input) {
    const card = cardById(input.dataset.cardNameEdit); if (!card) return;
    const next = input.value.trim() || 'カード';
    if (next !== card.name) { card.name = next; logAction(`カード名を「${next}」に変更`); renderWorkspace(); scheduleSave(); }
    input.value = next;
    committedNameBlur.add(card.id);
  }

  function openHand(playerId) {
    const player = playerById(playerId); if (!player) return;
    selectedPlayerId = playerId;
    const cards = currentFrame().hands[playerId] || [];
    const content = cards.map(id => {
      const card = cardById(id); if (!card) return '';
      return `<div class="hand-card" draggable="true" data-hand-card="${id}" data-hand-player="${playerId}" title="ドラッグしてテーブルへ">${thumbnail(card)}</div>`;
    }).join('');
    const body = `<div class="hand-grid" data-hand-drop="${playerId}">${content || '<div class="library-empty" style="width:100%">手札はまだありません。<br>テーブル上のカードをプレイヤーにドラッグして配れます。</div>'}</div>`;
    openModal(`${player.name}の手札`, body, `<button class="btn btn-quiet" data-action="close-modal">閉じる</button><button class="btn btn-light" data-action="project-hand" data-player="${playerId}">テーブルに映し出す</button><button class="btn btn-light" data-action="return-hand" data-player="${playerId}" ${!cards.length ? 'disabled' : ''}>すべてテーブルへ戻す</button>`, { wide: true });
    selectedPlayerId = playerId;
  }

  function manageStatuses() {
    const definitions = data.statusDefs.map(def => `<div class="status-definition"><div><strong>${escapeHtml(def.name)}</strong><small>初期値 ${def.initial}</small></div><button class="btn btn-quiet btn-small" data-action="edit-status" data-status="${def.id}">編集</button><button class="btn btn-quiet btn-small" data-action="delete-status" data-status="${def.id}">×</button></div>`).join('');
    const body = `<div class="inline-fields"><div class="field"><label for="new-status-name">ステータス名</label><input id="new-status-name" class="text-input" placeholder="例：HP"></div><div class="field" style="max-width:130px"><label for="new-status-initial">初期値</label><input id="new-status-initial" type="number" class="number-input" value="0"></div><button class="btn btn-primary btn-small" data-action="add-status" style="margin-bottom:14px">追加</button></div>
      <h3 class="panel-title" style="margin:12px 0 6px">ステータス一覧</h3><div>${definitions || '<p class="modal-note">ステータスがありません。</p>'}</div>
      <hr style="border:0;border-top:1px solid #e8e5dc;margin:17px 0">
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-light btn-small" data-action="reset-some">一部ステータスを全員リセット</button><button class="btn btn-danger btn-small" data-action="reset-all-ask">全てステータスを全員リセット</button></div>`;
    openModal('ステータス管理', body, `<button class="btn btn-quiet" data-action="close-modal">閉じる</button>`);
  }

  function resetSomeDialog() {
    const body = `<p class="modal-note">初期値に戻すステータスを選択してください。選択した項目だけを全プレイヤー分リセットします。</p>${data.statusDefs.map(def => `<label class="check-row" style="padding:8px 0;border-bottom:1px solid #eeece5"><input type="checkbox" value="${def.id}" data-reset-status><span>${escapeHtml(def.name)}　<span class="field-help">初期値 ${def.initial}</span></span></label>`).join('') || '<p class="modal-note">リセットできるステータスはありません。</p>'}`;
    openModal('一部ステータスを全員リセット', body, `<button class="btn btn-quiet" data-action="manage-statuses">戻る</button><button class="btn btn-primary" data-action="confirm-reset-some">選択した項目をリセット</button>`);
  }

  function resetAllDialog() {
    openModal('ステータスをリセット', `<div class="confirm-box"><strong>すべて初期値に戻しますか？</strong><br>全プレイヤーの全ステータスを初期値に戻します。</div>`, `<button class="btn btn-quiet" data-action="close-modal">やっぱやめる</button><button class="btn btn-danger" data-action="confirm-reset-all">リセット</button>`);
  }

  function manageSettings() {
    const frameCount = Array.isArray(data.frames) ? data.frames.length : 0;
    const shortcutRows = [
      ['prev', '前のコマへ戻る'], ['next', '次のコマへ進む'], ['play', '再生・停止'], ['faster', '再生速度を上げる'], ['slower', '再生速度を下げる'],
      ['addFrame', 'コマを増やす'], ['deleteFrame', 'コマを削除する（確認あり）'],
    ].map(([key, title]) => `<div class="setting-row"><div><strong>${title}</strong><small>入力中の文字欄ではショートカットは動作しません。</small></div><button class="key-button" data-action="record-key" data-key="${key}">${escapeHtml(data.settings.shortcuts[key] || defaultKeys[key])}</button></div>`).join('');
    const body = `<div class="settings-list">
      <div class="setting-row"><div><strong>最大コマ数</strong><small>新しく作成できるコマの上限です。推奨上限は500コマです。現在 ${frameCount}コマを作成しています。</small></div><input id="max-frames" class="number-input" type="number" min="1" max="10000" value="${Math.max(frameCount, Number(data.settings.maxFrames) || 500)}" style="width:105px"></div>
      <div class="setting-row"><div><strong>再生速度</strong><small>次のコマへ進む間隔を設定します。</small></div><select id="setting-speed">${speedSteps.map(step => `<option value="${step.ms}" ${data.settings.speed === step.ms ? 'selected' : ''}>${step.label}　（${step.ms}ms）</option>`).join('')}</select></div>
      <h3 class="settings-section-title">コマ操作キー</h3>
      ${shortcutRows}
      <div class="setting-row"><div><strong>キー割り当てを初期状態に戻す</strong><small>変更したキーをA / D / SPACE / W / S / E / Qに戻します。</small></div><button class="btn btn-light btn-small" data-action="reset-keys-ask">初期に戻す</button></div>
      <div class="setting-row"><div><strong>カード画像を書き出す</strong><small>手動トリミングで作ったカードを、JPEG画像のZIPとして保存します。</small></div><button class="btn btn-light btn-small" data-action="export-cropped-zip">ZIPを書き出し</button></div>
    </div>`;
    openModal('設定', body, `<button class="btn btn-quiet" data-action="close-modal">閉じる</button><button class="btn btn-primary" data-action="save-settings">設定を保存</button>`);
  }

  function openSettings() {
    try {
      if (!data || typeof data !== 'object') data = makeDefaultState();
      if (!data.settings || typeof data.settings !== 'object' || Array.isArray(data.settings)) data.settings = {};
      if (!Array.isArray(data.frames)) data.frames = [];
      data.settings = {
        maxFrames: 500, speed: 1000, shortcuts: { ...defaultKeys }, handViews: {}, tableScale: 1, tablePan: { x: 0, y: 0 },
        ...data.settings,
      };
      data.settings.shortcuts = { ...defaultKeys, ...(data.settings.shortcuts && typeof data.settings.shortcuts === 'object' ? data.settings.shortcuts : {}) };
      data.settings.handViews = data.settings.handViews && typeof data.settings.handViews === 'object' ? data.settings.handViews : {};
      manageSettings();
    }
    catch (error) {
      console.error('設定画面の生成に失敗しました', error);
      const errorText = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
      const body = `<div class="settings-list"><p class="modal-note">設定の簡易表示です。コマ数・再生速度・ショートカットを変更できます。</p><small class="field-help">表示エラー: ${escapeHtml(errorText)}</small><div class="setting-row"><div><strong>最大コマ数</strong><small>現在のコマ数以上で設定してください。</small></div><input id="max-frames" class="number-input" type="number" min="1" max="10000" value="${Math.max(1, data.frames.length, Number(data.settings.maxFrames) || 500)}" style="width:105px"></div><div class="setting-row"><div><strong>再生速度</strong><small>次のコマへ進む間隔です。</small></div><select id="setting-speed">${speedSteps.map(step => `<option value="${step.ms}" ${Number(data.settings.speed) === step.ms ? 'selected' : ''}>${step.label}</option>`).join('')}</select></div><h3 class="settings-section-title">コマ操作キー</h3>${Object.entries(defaultKeys).map(([key, value]) => `<div class="setting-row"><strong>${escapeHtml(key)}</strong><button class="key-button" data-action="record-key" data-key="${escapeHtml(key)}">${escapeHtml(data.settings.shortcuts?.[key] || value)}</button></div>`).join('')}<div class="setting-row"><div><strong>キー割り当てを初期状態に戻す</strong><small>初期値に戻す前に確認します。</small></div><button class="btn btn-light btn-small" data-action="reset-keys-ask">初期に戻す</button></div></div>`;
      try { openModal('設定', body, `<button class="btn btn-quiet" data-action="close-modal">閉じる</button><button class="btn btn-primary" data-action="save-settings">設定を保存</button>`); }
      catch (fallbackError) { console.error('簡易設定画面も開けませんでした', fallbackError); toast('設定画面を開けませんでした。画面を再読み込みしてください'); }
    }
  }

  function resetShortcutsDialog() {
    openModal('キー割り当てを初期に戻す', `<div class="confirm-box">すべてのショートカットを初期設定の A / D / SPACE / W / S / E / Q に戻します。</div>`, `<button class="btn btn-quiet" data-action="manage-settings">キャンセル</button><button class="btn btn-danger" data-action="confirm-reset-keys">初期に戻す</button>`);
  }

  function showLogs(tab = logTab) {
    logTab = tab;
    const logs = [...data.logs].reverse().slice(0, 150);
    const operationBody = `<p class="modal-note">ゲーム内のカード・コマ・プレイヤーに関する操作の記録です。</p><div class="log-list">${logs.map(log => `<div class="log-row"><span class="log-time">${new Date(log.at).toLocaleString('ja-JP', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span><span class="log-text">${escapeHtml(log.text)}</span></div>`).join('') || '<div class="library-empty">操作ログはまだありません。</div>'}</div>`;
    const diceEntries = [...(data.diceLogs || [])].reverse().slice(0, 150);
    const diceBody = `<p class="modal-note">ダイスを振った結果を保存しています。各結果と合計を表示します。</p><div class="log-list">${diceEntries.map(entry => `<div class="log-row"><span class="log-time">${new Date(entry.at).toLocaleString('ja-JP', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span><span class="log-text"><strong>${entry.count}d${entry.sides}</strong>　[${entry.results.join('、')}]　合計 <strong>${entry.total}</strong></span></div>`).join('') || '<div class="library-empty">ダイス結果はまだありません。</div>'}</div>`;
    const body = `<div class="log-tabs"><button class="log-tab ${logTab === 'operations' ? 'active' : ''}" data-action="log-tab" data-tab="operations">操作ログ</button><button class="log-tab ${logTab === 'dice' ? 'active' : ''}" data-action="log-tab" data-tab="dice">ダイス結果</button></div>${logTab === 'dice' ? diceBody : operationBody}`;
    const clearButton = logTab === 'dice' ? `<button class="btn btn-light btn-small" data-action="clear-dice-logs">ダイスログを消去</button>` : `<button class="btn btn-light btn-small" data-action="clear-logs">ログを消去</button>`;
    openModal('操作ログ', body, `<button class="btn btn-quiet" data-action="close-modal">閉じる</button>${clearButton}`, { wide: true });
  }

  function deleteCardIds(ids) {
    const selected = new Set(ids);
    data.cards = data.cards.filter(card => !selected.has(card.id));
    for (const frame of data.frames) {
      frame.board = frame.board.filter(item => {
        const ids = item.cardIds || [item.cardId];
        const pairs = ids.map((id, index) => ({ id, rotation: item.orientations?.[index] ?? (index === 0 ? item.rotation : 0) })).filter(pair => !selected.has(pair.id));
        item.cardIds = pairs.map(pair => pair.id);
        item.orientations = pairs.map(pair => pair.rotation);
        item.rotation = item.orientations[0] || 0;
        return item.cardIds.length > 0;
      });
      for (const playerId of Object.keys(frame.hands || {})) frame.hands[playerId] = frame.hands[playerId].filter(id => !selected.has(id));
    }
    if (selected.has(selectedCardId)) selectedCardId = null;
  }

  function stopPlayback() {
    isPlaying = false;
    if (playbackTimer) clearInterval(playbackTimer);
    playbackTimer = null;
  }

  function advancePlayback() {
    if (frameIndex() >= data.frames.length - 1) {
      stopPlayback(); scheduleSave(); renderWorkspace(); return;
    }
    data.currentFrameIndex = frameIndex() + 1;
    selectedCardId = null;
    collectTargetId = null;
    renderWorkspace();
    scheduleSave();
  }

  function startPlaybackTimer() {
    if (playbackTimer) clearInterval(playbackTimer);
    playbackTimer = setInterval(advancePlayback, Number(data.settings.speed) || 1000);
  }

  function togglePlayback() {
    if (isPlaying) { stopPlayback(); renderWorkspace(); return; }
    if (frameIndex() >= data.frames.length - 1) return toast('最後のコマです。コマを追加してから再生してください');
    isPlaying = true; renderWorkspace();
    startPlaybackTimer();
  }

  function adjustSpeed(direction) {
    let index = speedSteps.findIndex(step => step.ms === Number(data.settings.speed));
    if (index < 0) index = speedSteps.findIndex(step => step.ms === 1000);
    index = Math.max(0, Math.min(speedSteps.length - 1, index + direction));
    data.settings.speed = speedSteps[index].ms;
    if (isPlaying) startPlaybackTimer();
    else renderWorkspace();
    scheduleSave();
  }

  function setStatus(playerId, statusId, value) {
    const frame = currentFrame();
    if (!frame || !frame.statuses[playerId]) return;
    const numeric = Number(value);
    if (!Number.isFinite(numeric)) return;
    frame.statuses[playerId][statusId] = numeric;
    const definition = data.statusDefs.find(item => item.id === statusId);
    const player = playerById(playerId);
    logAction(`${player?.name || 'プレイヤー'}の${definition?.name || 'ステータス'}を${numeric}に変更`);
    scheduleSave();
  }

  function addPlayer() {
    if (data.players.length >= 20) return toast('プレイヤーは20人までです');
    const player = { id: uid(), name: `プレイヤー${data.players.length + 1}` };
    data.players.push(player);
    for (const frame of data.frames) {
      frame.hands[player.id] = [];
      frame.statuses[player.id] = Object.fromEntries(data.statusDefs.map(def => [def.id, def.initial]));
    }
    logAction(`${player.name}を追加`);
    return player;
  }

  function deletePlayer(playerId) {
    if (data.players.length <= 1) return toast('プレイヤーは最低1人必要です');
    const player = playerById(playerId); if (!player) return;
    const playerManagerOpen = !!$('[data-player-name-edit]', overlay);
    data.players = data.players.filter(item => item.id !== playerId);
    if (projectedHand?.playerId === playerId) projectedHand = null;
    for (const frame of data.frames) { delete frame.hands[playerId]; delete frame.statuses[playerId]; }
    logAction(`${player.name}を削除`);
    renderWorkspace();
    if (playerManagerOpen) managePlayers();
    scheduleSave(); toast(`${player.name}を削除しました`);
  }

  function addStatus() {
    const name = $('#new-status-name')?.value.trim();
    const initial = Number($('#new-status-initial')?.value || 0);
    if (!name) return toast('ステータス名を入力してください');
    if (!Number.isFinite(initial)) return toast('初期値は数値で入力してください');
    const def = { id: uid(), name, initial };
    data.statusDefs.push(def);
    for (const frame of data.frames) for (const player of data.players) {
      frame.statuses[player.id] ||= {};
      frame.statuses[player.id][def.id] = initial;
    }
    logAction(`ステータス「${name}」を追加（初期値 ${initial}）`);
    manageStatuses(); scheduleSave();
  }

  function editStatus(id) {
    const def = data.statusDefs.find(item => item.id === id); if (!def) return;
    openModal('ステータスを編集', `<div class="field"><label for="edit-status-name">ステータス名</label><input id="edit-status-name" class="text-input" value="${escapeHtml(def.name)}"></div><div class="field"><label for="edit-status-initial">初期値</label><input id="edit-status-initial" class="number-input" type="number" value="${def.initial}"></div>`, `<button class="btn btn-quiet" data-action="manage-statuses">キャンセル</button><button class="btn btn-primary" data-action="save-status-edit" data-status="${id}">保存</button>`);
  }

  function resetStatuses(statusIds) {
    const selected = new Set(statusIds);
    const frame = currentFrame();
    if (!frame) return;
    for (const player of data.players) for (const def of data.statusDefs) if (selected.has(def.id)) {
      frame.statuses[player.id] ||= {};
      frame.statuses[player.id][def.id] = def.initial;
    }
    logAction(`${selected.size}種類のステータスを全員分リセット`);
    scheduleSave(); renderWorkspace(); toast('ステータスを初期値に戻しました');
  }

  function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [array[i], array[j]] = [array[j], array[i]]; }
    return array;
  }

  function normalizeStack(item) {
    item.cardIds ||= [item.cardId].filter(Boolean);
    item.orientations ||= item.cardIds.map((_, index) => index === 0 ? (Number(item.rotation) || 0) : 0);
    item.faceDown = !!item.faceDown;
    return item;
  }

  function drawFromSelectedDeck(count = 1) {
    const frame = currentFrame(); const deck = frame?.board.find(item => item.id === selectedCardId);
    if (!deck) return toast('山札を選んでください');
    normalizeStack(deck);
    if (deck.cardIds.length < 2) return toast('山札にカードがありません');
    const amount = Math.min(Math.max(1, Math.floor(Number(count) || 1)), deck.cardIds.length);
    const x = deck.x, y = deck.y, faceDown = deck.faceDown;
    for (let index = 0; index < amount; index++) {
      const cardId = deck.cardIds.shift();
      const rotation = deck.orientations.shift() ?? 0;
      frame.board.push({ id: uid(), cardIds: [cardId], orientations: [rotation], x: Math.min(92, x + 12 + (index % 5) * 2), y: Math.min(92, y + 10 + (index % 5) * 2), rotation, faceDown });
    }
    if (!deck.cardIds.length) frame.board = frame.board.filter(item => item.id !== deck.id);
    else deck.rotation = deck.orientations[0] || 0;
    selectedCardId = null;
    logAction(`山札から${amount}枚引いた`); renderWorkspace(); scheduleSave(); toast(`${amount}枚引きました`);
  }

  function rotateSelectedCard() {
    const item = selectedBoard(); if (!item) return;
    normalizeStack(item);
    item.orientations[0] = ((Number(item.orientations[0]) || 0) + 90) % 360;
    item.rotation = item.orientations[0];
    logAction(`「${cardById(item.cardIds[0])?.name || 'カード'}」を90度回転`);
    renderWorkspace(); scheduleSave();
  }

  function toggleSelectedFace() {
    const item = selectedBoard(); if (!item) return;
    item.faceDown = !item.faceDown;
    logAction(`${item.faceDown ? 'カードを裏向き' : 'カードを表向き'}にした`);
    hideCardMenu(); renderWorkspace(); scheduleSave();
  }

  function shuffleSelectedDeck(upsideDown = false) {
    const item = selectedBoard(); if (!item) return;
    normalizeStack(item);
    if (item.cardIds.length < 2) return toast('山札には2枚以上必要です');
    const paired = item.cardIds.map((id, index) => ({ id, rotation: item.orientations[index] || 0 }));
    shuffle(paired);
    item.cardIds = paired.map(pair => pair.id);
    item.orientations = paired.map(() => upsideDown && Math.random() < .5 ? 180 : 0);
    item.rotation = item.orientations[0];
    logAction(upsideDown ? `山札${item.cardIds.length}枚を上下もランダムに混ぜた` : `山札${item.cardIds.length}枚を向きを整えて混ぜた`);
    hideCardMenu(); renderWorkspace(); scheduleSave(); toast(upsideDown ? '上下もランダムに混ぜました' : '向きを整えて混ぜました');
  }

  function disbandSelectedDeck() {
    const frame = currentFrame(); const item = selectedBoard(); if (!frame || !item) return;
    normalizeStack(item);
    const ids = [...item.cardIds], angles = [...item.orientations];
    if (ids.length < 2) return toast('ばらすカードがありません');
    frame.board = frame.board.filter(row => row.id !== item.id);
    ids.forEach((id, index) => frame.board.push({ id: uid(), cardIds: [id], orientations: [angles[index] || 0], rotation: angles[index] || 0, x: Math.min(90, item.x + (index % 6) * 5), y: Math.min(90, item.y + Math.floor(index / 6) * 7), faceDown: item.faceDown }));
    selectedCardId = null; logAction(`山札を${ids.length}枚のカードにばらした`);
    hideCardMenu(); renderWorkspace(); scheduleSave();
  }

  function mergeBoardItems(targetId, sourceId) {
    const frame = currentFrame();
    const target = frame?.board.find(item => item.id === targetId);
    const source = frame?.board.find(item => item.id === sourceId);
    if (!target || !source || target === source) { collectTargetId = null; return; }
    normalizeStack(target); normalizeStack(source);
    target.cardIds.push(...source.cardIds);
    target.orientations.push(...source.orientations);
    frame.board = frame.board.filter(item => item.id !== source.id);
    selectedCardId = target.id;
    logAction(`カードを集めて${target.cardIds.length}枚の山札にした`);
    renderWorkspace(); scheduleSave(); toast('続けてカードをクリックするか、束を右クリックして「おわり」を押してください');
  }

  function showCardContextMenu(item, x, y) {
    normalizeStack(item); selectedCardId = item.id;
    const card = cardById(item.cardIds[0]); if (!card) return;
    if (collectTargetId === item.id) {
      contextMenuHost.innerHTML = '<div class="card-context-menu collect-finish-menu" id="card-context-menu"><button class="context-menu-item" data-action="finish-collect">おわり</button></div>';
      const finishMenu = $('#card-context-menu', contextMenuHost);
      finishMenu.style.left = `${Math.max(8, Math.min(x, window.innerWidth - 170))}px`;
      finishMenu.style.top = `${Math.max(8, Math.min(y, window.innerHeight - finishMenu.offsetHeight - 8))}px`;
      renderWorkspace();
      return;
    }
    const isStack = item.cardIds.length > 1;
    const draw = isStack ? `<div class="draw-menu-row"><button class="context-menu-item" data-action="draw-selected">どろー　›</button><div class="draw-number-control"><input id="context-draw-count" type="number" min="1" max="${item.cardIds.length}" value="1" aria-label="引く枚数"><span>枚</span></div></div><button class="context-menu-item" data-action="disband-deck">ばらす</button><button class="context-menu-item" data-action="shuffle-neat">まぜる</button><button class="context-menu-item" data-action="shuffle-updown">↑↓も</button><div class="context-menu-divider"></div>` : '';
    contextMenuHost.innerHTML = `<div class="card-context-menu" id="card-context-menu"><div class="context-menu-title">${item.faceDown ? '裏向きのカード' : escapeHtml(card.name)}${isStack ? `　${item.cardIds.length}枚` : ''}</div><button class="context-menu-item" data-action="turn-card">めくる</button><button class="context-menu-item" data-action="rotate-card">まわす</button><button class="context-menu-item" data-action="store-board-card">しまう</button><button class="context-menu-item" data-action="start-collect">あつめ</button><button class="context-menu-item" data-action="zoom-board-card">ずーむ</button>${draw}</div>`;
    const menu = $('#card-context-menu', contextMenuHost);
    const left = Math.max(8, Math.min(x, window.innerWidth - (isStack ? 180 : 175)));
    const top = Math.max(8, Math.min(y, window.innerHeight - menu.offsetHeight - 8));
    menu.style.left = `${left}px`; menu.style.top = `${top}px`;
    if (isStack && left + menu.offsetWidth + 145 > window.innerWidth - 8) menu.classList.add('draw-opens-left');
    renderWorkspace();
  }

  function showFrameContextMenu(index, x, y) {
    const frame = data.frames[index]; if (!frame) return;
    const clipboardAction = frameClipboard?.mode === 'cut'
      ? `<button class="context-menu-item" data-action="paste-frame-here" data-frame-index="${index}">ここへ貼り付け</button>`
      : frameClipboard?.mode === 'copy'
        ? `<button class="context-menu-item" data-action="paste-frame-right" data-frame-index="${index}">右にペースト</button>`
        : '';
    contextMenuHost.innerHTML = `<div class="card-context-menu frame-context-menu" id="card-context-menu"><div class="context-menu-title">${index + 1}コマ目 · ${escapeHtml(frame.name || 'コマ')}</div><button class="context-menu-item" data-action="cut-frame" data-frame-index="${index}">切り取り</button><button class="context-menu-item" data-action="copy-frame" data-frame-index="${index}">ここをコピー</button>${clipboardAction}</div>`;
    const menu = $('#card-context-menu', contextMenuHost);
    menu.style.left = `${Math.max(8, Math.min(x, window.innerWidth - menu.offsetWidth - 8))}px`;
    menu.style.top = `${Math.max(8, Math.min(y, window.innerHeight - menu.offsetHeight - 8))}px`;
  }

  function hideCardMenu() { contextMenuHost.innerHTML = ''; }

  function zoomSelectedCard() {
    const item = selectedBoard(); if (!item) return;
    const card = cardById(item.cardIds?.[0]); if (!card) return;
    const isDown = !!item.faceDown;
    openModal(isDown ? 'カードを拡大' : card.name, `<div class="zoom-card-preview">${cardFace(card, false, isDown, true)}</div>`, `<button class="btn btn-quiet" data-action="close-modal">閉じる</button>`, { wide: true });
  }

  function openDiceModal() {
    const entry = latestDiceResult || data.diceLogs?.[data.diceLogs.length - 1] || null;
    const result = entry ? `<section class="dice-result" aria-live="polite"><div class="dice-result-heading">${entry.count}d${entry.sides} の結果</div><div class="dice-result-total">${entry.total}</div><div class="dice-result-values">${entry.results.map(value => `<span>${value}</span>`).join('')}</div></section>` : '<section class="dice-result dice-result-empty">ダイスを振ると、ここに結果が表示されます。</section>';
    const body = `<div class="dice-roll-modal"><div class="dice-quick-actions"><button class="dice-quick-button" data-action="roll-dice" data-count="1" data-sides="6"><span></span><strong>1d6</strong><small>6面ダイスを1個</small></button><button class="dice-quick-button" data-action="roll-dice" data-count="1" data-sides="100"><span></span><strong>1d100</strong><small>100面ダイスを1個</small></button></div><div class="dice-custom-row"><label>個数 <input id="dice-count" type="number" min="1" max="100" value="1"></label><b>d</b><label>面数 <input id="dice-sides" type="number" min="2" max="10000" value="6"></label><button class="btn btn-primary" data-action="roll-custom-dice">振る</button></div>${result}<p class="field-help">結果は次にダイスを振るまで表示されます。ログから過去の結果も確認できます。</p></div>`;
    openModal('ダイスロール', body, `<button class="btn btn-quiet" data-action="close-modal">閉じる</button>`, { wide: true });
  }

  function rollDice(count, sides) {
    const number = Math.max(1, Math.min(100, Math.floor(Number(count) || 1)));
    const faces = Math.max(2, Math.min(10000, Math.floor(Number(sides) || 6)));
    const results = Array.from({ length: number }, () => Math.floor(Math.random() * faces) + 1);
    const total = results.reduce((sum, result) => sum + result, 0);
    const entry = { id: uid(), at: new Date().toISOString(), count: number, sides: faces, results, total, text: `${number}d${faces} → ${results.join('、')}　合計 ${total}` };
    data.diceLogs.push(entry); if (data.diceLogs.length > 1000) data.diceLogs.shift();
    latestDiceResult = entry;
    scheduleSave(); openDiceModal();
  }

  function handleAction(action, element, event) {
    const frame = currentFrame();
    switch (action) {
      case 'go-title': screen = 'title'; closeModal(); render(); break;
      case 'go-select': screen = 'select'; render(); break;
      case 'start-game': closeModal(); startGame(); break;
      case 'close-modal': if (deleteChordStep) deleteChordStep = 0; if (cropContext) { if ($('#crop-stage', overlay)) showCropCancel(); else showCropModal(); } else closeModal(); break;
      case 'backdrop-close': if (event.target === element) { if (deleteChordStep) deleteChordStep = 0; if (cropContext) { if ($('#crop-stage', overlay)) showCropCancel(); else showCropModal(); } else closeModal(); } break;
      case 'save': saveLocal(true); break;
      case 'new-project':
        openModal('新しいプロジェクト', `<div class="confirm-box">現在の内容を新しいプロジェクトに置き換えます。必要なら先にJSONを書き出してください。</div>`, `<button class="btn btn-quiet" data-action="close-modal">キャンセル</button><button class="btn btn-light" data-action="export-json">現在の内容を書き出す</button><button class="btn btn-primary" data-action="confirm-new-project">新規作成</button>`);
        break;
      case 'confirm-new-project':
        stopPlayback(); data = makeDefaultState(); ensureFrame(); latestDiceResult = null; selectedCardId = null; projectedHand = null; collectTargetId = null; frameClipboard = null; memoDraft = null; editingNoteId = null; editingNoteDraft = null; rightPanelTab = 'library'; boardWide = false; caseFilter = 'all'; locationFilter = 'all'; closeModal(); renderWorkspace(); saveLocal(false); toast('新しいプロジェクトを作成しました'); break;
      case 'export-json': exportProject(); break;
      case 'import-json': $('#import-file')?.click(); break;
      case 'confirm-import': {
        try {
          const imported = pendingImport;
          if (!isValidProject(imported)) return toast('読み込みデータを確認できません');
          data = normalizeProject(imported); latestDiceResult = data.diceLogs?.[data.diceLogs.length - 1] || null; selectedCardId = null; projectedHand = null; collectTargetId = null; frameClipboard = null; memoDraft = null; editingNoteId = null; editingNoteDraft = null; rightPanelTab = 'library'; caseFilter = 'all'; locationFilter = 'all'; ensureFrame(); closeModal(); renderWorkspace(); saveLocal(false); toast('プロジェクトを読み込みました');
          pendingImport = null;
        } catch { toast('読み込みに失敗しました'); }
        break;
      }
      case 'manage-players': managePlayers(); break;
      case 'add-player': { const player = addPlayer(); renderWorkspace(); scheduleSave(); toast(`${player.name}を追加しました`); break; }
      case 'modal-add-player': { const player = addPlayer(); managePlayers(); scheduleSave(); toast(`${player.name}を追加しました`); break; }
      case 'delete-player': deletePlayer(element.dataset.player); break;
      case 'open-hand': openHand(element.dataset.player); break;
      case 'return-hand': {
        const playerId = element.dataset.player; const ids = [...(frame.hands[playerId] || [])];
        frame.hands[playerId] = [];
        ids.forEach((id, i) => frame.board.push({ id: uid(), cardIds: [id], orientations: [0], x: 25 + (i % 6) * 11, y: 42 + Math.floor(i / 6) * 10, rotation: 0, faceDown: false }));
        logAction(`${playerById(playerId)?.name || 'プレイヤー'}の手札${ids.length}枚をテーブルに戻した`);
        closeModal(); renderWorkspace(); scheduleSave(); break;
      }
      case 'manage-cases': manageCases(); break;
      case 'default-packs': openDefaultPacks(); break;
      case 'use-default-pack': useDefaultPack(element.dataset.pack); break;
      case 'import-case': $('#case-import-file')?.click(); break;
      case 'export-case-json': exportCaseJson(element.dataset.case); break;
      case 'export-case-images': {
        const item = caseById(element.dataset.case);
        if (item) exportCardImages(data.cards.filter(card => card.caseId === item.id), item.name);
        break;
      }
      case 'duplicate-case': duplicateCase(element.dataset.case); break;
      case 'new-case': {
        const item = { id: uid(), name: `ケース${data.cases.length + 1}` }; data.cases.push(item); logAction(`ケース「${item.name}」を作成`); manageCases(); scheduleSave(); break;
      }
      case 'delete-case': confirmDeleteCase(element.dataset.case); break;
      case 'confirm-delete-case': {
        const id = element.dataset.case; const item = caseById(id); const typed = $('#case-delete-name')?.value || '';
        if (typed !== item?.name) return toast('ケース名が一致しません');
        const mode = $('input[name="case-delete-mode"]:checked', overlay)?.value || 'keep';
        if (mode === 'delete') deleteCardIds(data.cards.filter(card => card.caseId === id).map(card => card.id));
        else data.cards.filter(card => card.caseId === id).forEach(card => { card.caseId = null; });
        data.cases = data.cases.filter(row => row.id !== id); if (caseFilter === id) caseFilter = 'all';
        logAction(`ケース「${item.name}」を削除（${mode === 'delete' ? '登録カードも削除' : 'カードは未登録で保持'}）`);
        manageCases(); renderWorkspace(); scheduleSave(); break;
      }
      case 'case-to-table': {
        const id = element.dataset.case; const cards = data.cards.filter(card => card.caseId === id).map(card => card.id);
        const placed = addToTable(cards);
        if (placed) { logAction(`ケース「${caseById(id)?.name || ''}」から${placed.cardIds.length}枚をテーブルへ配置`); manageCases(); renderWorkspace(); scheduleSave(); }
        break;
      }
      case 'store-case': {
        const id = element.dataset.case; const cardIds = new Set(data.cards.filter(card => card.caseId === id).map(card => card.id));
        frame.board = frame.board.filter(item => {
          normalizeStack(item);
          const kept = item.cardIds.map((cardId, index) => ({ cardId, rotation: item.orientations[index] || 0 })).filter(pair => !cardIds.has(pair.cardId));
          item.cardIds = kept.map(pair => pair.cardId); item.orientations = kept.map(pair => pair.rotation); item.rotation = item.orientations[0] || 0;
          return item.cardIds.length;
        });
        for (const hand of Object.values(frame.hands)) for (let i = hand.length - 1; i >= 0; i--) if (cardIds.has(hand[i])) hand.splice(i, 1);
        logAction(`ケース「${caseById(id)?.name || ''}」のカードを一括収納`); manageCases(); renderWorkspace(); scheduleSave(); toast('カードをケースへ収納しました'); break;
      }
      case 'manage-cards': manageCards(); break;
      case 'store-all-cards':
        openModal('カードを全部収納', `<div class="confirm-box">現在のコマにあるテーブル上のカードと、全プレイヤーの手札をすべて収納します。カードは削除せず、ケース登録もそのまま残します。</div>`, `<button class="btn btn-quiet" data-action="manage-cards">キャンセル</button><button class="btn btn-danger" data-action="confirm-store-all-cards">全部収納</button>`);
        break;
      case 'confirm-store-all-cards': {
        const active = currentFrame(); active.board = [];
        for (const player of data.players) active.hands[player.id] = [];
        selectedCardId = null; logAction('テーブルと手札のカードをすべて収納');
        closeModal(); renderWorkspace(); scheduleSave(); toast('テーブルと手札のカードを収納しました'); break;
      }
      case 'bulk-export-images': {
        const cards = selectedBulkCards().map(cardById).filter(Boolean);
        exportCardImages(cards, data.projectName); break;
      }
      case 'select-all-cards': $$('input[type=checkbox]', overlay).forEach(input => input.checked = true); updateBulkSelectionCount(); break;
      case 'select-none-cards': $$('input[type=checkbox]', overlay).forEach(input => input.checked = false); updateBulkSelectionCount(); break;
      case 'bulk-case': {
        const ids = selectedBulkCards(); const caseId = $('#bulk-case')?.value || null;
        ids.forEach(id => setCardCase(id, caseId)); logAction(`${ids.length}枚のカードをケース登録`); manageCards(); scheduleSave(); toast(`${ids.length}枚を更新しました`); break;
      }
      case 'bulk-to-table':
      case 'bulk-deck-to-table': {
        const ids = selectedBulkCards();
        if (!ids.length) return toast('カードを選択してください');
        closeModal();
        if (action === 'bulk-deck-to-table') {
          const item = addToTable(ids);
          if (item) { logAction(`カード${item.cardIds.length}枚で山札を作成`); renderWorkspace(); scheduleSave(); }
        } else {
          const frame = currentFrame(); let added = 0;
          ids.forEach((id, index) => {
            const item = addToTable([id], { x: 22 + (index % 7) * 10, y: 30 + Math.floor(index / 7) * 18 });
            if (item) added++;
          });
          if (added) { logAction(`カード${added}枚をテーブルに並べた`); renderWorkspace(); scheduleSave(); }
        }
        break;
      }
      case 'bulk-delete': {
        const ids = selectedBulkCards(); if (!ids.length) return toast('カードを選択してください');
        openModal('カードを削除', `<div class="confirm-box">選択した${ids.length}枚のカードを削除します。すべてのコマの場と手札からも取り除かれます。</div>`, `<button class="btn btn-quiet" data-action="manage-cards">キャンセル</button><button class="btn btn-danger" data-action="confirm-bulk-delete" data-ids="${ids.join(',')}">削除する</button>`);
        break;
      }
      case 'confirm-bulk-delete': { const ids = element.dataset.ids.split(',').filter(Boolean); deleteCardIds(ids); logAction(`${ids.length}枚のカードを削除`); closeModal(); renderWorkspace(); scheduleSave(); toast(`${ids.length}枚を削除しました`); break; }
      case 'creator-tab': {
        $$('[data-creator-panel]', overlay).forEach(panel => panel.classList.toggle('hidden', panel.dataset.creatorPanel !== element.dataset.tab));
        $$('[data-action="creator-tab"]', overlay).forEach(button => { button.className = `btn ${button.dataset.tab === element.dataset.tab ? 'btn-primary' : 'btn-light'} btn-small`; }); break;
      }
      case 'create-card': openCardCreator(); break;
      case 'open-library': openLibraryModal(); break;
      case 'project-hand': {
        const playerId = element.dataset.player;
        const saved = data.settings.handViews[playerId] || { x: 4, y: 4, scale: 1 };
        projectedHand = { playerId, x: saved.x, y: saved.y, scale: saved.scale };
        closeModal(); renderWorkspace(); break;
      }
      case 'close-projected-hand': projectedHand = null; renderWorkspace(); break;
      case 'send-selected-hand': {
        const playerId = $('.board-toolbar [data-action="selected-player"]')?.value;
        if (!playerId) return toast('移動先のプレイヤーを選んでください');
        moveSelectedToHand(playerId); break;
      }
      case 'create-text-cards': {
        const lines = ($('#card-text')?.value || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
        if (!lines.length) return toast('カードにする文字を入力してください');
        const caseId = $('#text-case')?.value || null; const prefix = $('#text-name-prefix')?.value.trim() || '';
        lines.forEach((line, index) => {
          const card = makeCard(prefix ? (lines.length > 1 ? `${prefix} ${index + 1}` : prefix) : line, 'text', null, caseId);
          card.text = line;
        });
        closeModal(); renderWorkspace(); commit(`${lines.length}枚の文字カードを作成`, { notice: `${lines.length}枚のカードを作成しました` }); break;
      }
      case 'create-image-cards': createImageCards().catch(error => toast(error.message)); break;
      case 'cancel-crop': showCropCancel(); break;
      case 'crop-cancel-stay': showCropModal(); break;
      case 'crop-cancel-keep': { const count = cropContext?.createdIds.length || 0; cropContext = null; closeModal(); renderWorkspace(); scheduleSave(); toast(`${count}枚を反映してトリミングを終了しました`); break; }
      case 'crop-cancel-discard': {
        const ids = cropContext?.createdIds || []; deleteCardIds(ids); cropContext = null; closeModal(); renderWorkspace(); scheduleSave(); toast('今回のトリミングで作成したカードを取り消しました'); break;
      }
      case 'crop-done': finishCrop(); break;
      case 'export-cropped-zip': exportCroppedZip(); break;
      case 'manage-statuses': manageStatuses(); break;
      case 'status-step': {
        const playerId = element.dataset.player; const statusId = element.dataset.status;
        const value = Number(currentFrame()?.statuses[playerId]?.[statusId] ?? 0) + Number(element.dataset.delta || 0);
        setStatus(playerId, statusId, value);
        const input = $(`[data-action="status-value"][data-player="${playerId}"][data-status="${statusId}"]`);
        if (input) input.value = String(value);
        break;
      }
      case 'add-status': addStatus(); break;
      case 'edit-status': editStatus(element.dataset.status); break;
      case 'save-status-edit': {
        const def = data.statusDefs.find(item => item.id === element.dataset.status); const name = $('#edit-status-name')?.value.trim(); const initial = Number($('#edit-status-initial')?.value);
        if (!def || !name || !Number.isFinite(initial)) return toast('名前と初期値を確認してください');
        def.name = name; def.initial = initial; logAction(`ステータス「${name}」の設定を変更`); manageStatuses(); renderWorkspace(); scheduleSave(); break;
      }
      case 'delete-status': {
        const id = element.dataset.status; const def = data.statusDefs.find(item => item.id === id); if (!def) break;
        openModal('ステータスを削除', `<div class="confirm-box">ステータス「${escapeHtml(def.name)}」を全プレイヤー・全コマから削除します。</div>`, `<button class="btn btn-quiet" data-action="manage-statuses">キャンセル</button><button class="btn btn-danger" data-action="confirm-delete-status" data-status="${id}">削除</button>`); break;
      }
      case 'confirm-delete-status': {
        const id = element.dataset.status; data.statusDefs = data.statusDefs.filter(def => def.id !== id);
        for (const snap of data.frames) for (const values of Object.values(snap.statuses || {})) delete values[id];
        manageStatuses(); renderWorkspace(); scheduleSave(); break;
      }
      case 'reset-some': resetSomeDialog(); break;
      case 'confirm-reset-some': { const ids = $$('[data-reset-status]:checked', overlay).map(input => input.value); if (!ids.length) return toast('リセットするステータスを選んでください'); closeModal(); resetStatuses(ids); break; }
      case 'reset-all-ask': resetAllDialog(); break;
      case 'confirm-reset-all': closeModal(); resetStatuses(data.statusDefs.map(def => def.id)); break;
      case 'manage-settings': openSettings(); break;
      case 'save-settings': {
        const max = Number($('#max-frames')?.value); const speed = Number($('#setting-speed')?.value);
        if (!Number.isInteger(max) || max < data.frames.length || max > 10000) return toast(`最大コマ数は現在の${data.frames.length}コマ以上、10,000以下で設定してください`);
        data.settings.maxFrames = max; data.settings.speed = speed;
        closeModal(); renderWorkspace(); scheduleSave(); toast('設定を保存しました'); break;
      }
      case 'reset-keys-ask': resetShortcutsDialog(); break;
      case 'confirm-reset-keys':
        data.settings.shortcuts = { ...defaultKeys }; manageSettings(); scheduleSave(); toast('キー割り当てを初期状態に戻しました'); break;
      case 'record-key': {
        element.classList.add('recording'); element.textContent = '入力…';
        const key = element.dataset.key;
        const listener = keyEvent => {
          keyEvent.preventDefault(); keyEvent.stopPropagation();
          const value = keyEvent.code === 'Space' ? 'SPACE' : (keyEvent.key.length === 1 ? keyEvent.key.toUpperCase() : keyEvent.key.toUpperCase());
          data.settings.shortcuts ||= { ...defaultKeys };
          data.settings.shortcuts[key] = value; document.removeEventListener('keydown', listener, true); manageSettings(); scheduleSave();
        };
        document.addEventListener('keydown', listener, true); break;
      }
      case 'show-logs': showLogs(); break;
      case 'right-panel-tab': rightPanelTab = element.dataset.tab === 'memo' ? 'memo' : 'library'; renderLibraryPanel(); break;
      case 'post-note': postNote(); break;
      case 'delete-note':
        data.notes = (data.notes || []).filter(note => note.id !== element.dataset.noteId);
        if (editingNoteId === element.dataset.noteId) { editingNoteId = null; editingNoteDraft = null; }
        renderLibraryPanel(); scheduleSave(); toast('メモを削除しました'); break;
      case 'edit-note': {
        const note = data.notes?.find(item => item.id === element.dataset.noteId);
        if (!note) break;
        editingNoteId = note.id; editingNoteDraft = { title: note.title || '', text: note.text || '' };
        renderLibraryPanel(); $('#memo-edit-text')?.focus(); break;
      }
      case 'save-note-edit': saveNoteEdit(element.dataset.noteId); break;
      case 'cancel-note-edit': editingNoteId = null; editingNoteDraft = null; renderLibraryPanel(); break;
      case 'log-tab': showLogs(element.dataset.tab); break;
      case 'clear-logs': openModal('ログを消去', '<div class="confirm-box">記録した操作ログをすべて消去します。</div>', `<button class="btn btn-quiet" data-action="show-logs">キャンセル</button><button class="btn btn-danger" data-action="confirm-clear-logs">消去</button>`); break;
      case 'confirm-clear-logs': data.logs = []; showLogs(); scheduleSave(); break;
      case 'clear-dice-logs': openModal('ダイスログを消去', '<div class="confirm-box">保存したダイス結果をすべて消去します。</div>', `<button class="btn btn-quiet" data-action="show-logs">キャンセル</button><button class="btn btn-danger" data-action="confirm-clear-dice-logs">消去</button>`); break;
      case 'confirm-clear-dice-logs': data.diceLogs = []; latestDiceResult = null; showLogs('dice'); scheduleSave(); break;
      case 'new-frame': addFrame(); break;
      case 'delete-frame-ask': openFrameDeleteChord(); break;
      case 'cut-frame': {
        const source = data.frames[Number(element.dataset.frameIndex)];
        if (!source) break;
        frameClipboard = { mode: 'cut', frameId: source.id }; hideCardMenu(); renderWorkspace(); toast(`${source.name}を切り取りました。移動先のコマを右クリックして貼り付けてください`); break;
      }
      case 'copy-frame': {
        const source = data.frames[Number(element.dataset.frameIndex)];
        if (!source) break;
        frameClipboard = { mode: 'copy', frame: deepClone(source) }; hideCardMenu(); renderWorkspace(); toast(`${source.name}をコピーしました。挿入先の右側を右クリックしてください`); break;
      }
      case 'paste-frame-here': pasteCutFrame(Number(element.dataset.frameIndex)); break;
      case 'paste-frame-right': pasteCopiedFrameRight(Number(element.dataset.frameIndex)); break;
      case 'cancel-frame-delete': deleteChordStep = 0; closeModal(); break;
      case 'toggle-board-wide': boardWide = !boardWide; renderWorkspace(); break;
      case 'open-dice': openDiceModal(); break;
      case 'roll-dice': rollDice(element.dataset.count, element.dataset.sides); break;
      case 'roll-custom-dice': rollDice($('#dice-count')?.value, $('#dice-sides')?.value); break;
      case 'select-game-item': selectedGameIndex = Math.max(0, Math.min(GAME_CATALOG.length - 1, Number(element.dataset.gameIndex) || 0)); renderHome(); break;
      case 'cycle-game': selectedGameIndex = (selectedGameIndex + Number(element.dataset.direction || 1) + GAME_CATALOG.length) % GAME_CATALOG.length; renderHome(); break;
      case 'first-frame': goFrame(0); break;
      case 'prev-frame': goFrame(frameIndex() - 1); break;
      case 'next-frame': goFrame(frameIndex() + 1); break;
      case 'go-frame': goFrame(element.dataset.index); break;
      case 'toggle-play': togglePlayback(); break;
      case 'draw-deck': drawFromSelectedDeck(1); break;
      case 'draw-selected': drawFromSelectedDeck($('#context-draw-count')?.value || 1); hideCardMenu(); break;
      case 'shuffle-deck': {
        shuffleSelectedDeck(false); break;
      }
      case 'shuffle-neat': shuffleSelectedDeck(false); break;
      case 'shuffle-updown': shuffleSelectedDeck(true); break;
      case 'disband-deck': disbandSelectedDeck(); break;
      case 'turn-card': toggleSelectedFace(); break;
      case 'rotate-card': hideCardMenu(); rotateSelectedCard(); break;
      case 'start-collect': collectTargetId = selectedCardId; hideCardMenu(); toast('集めるカードを順番にクリックしてください。束を右クリックして「おわり」で終了します'); break;
      case 'finish-collect': collectTargetId = null; hideCardMenu(); renderWorkspace(); toast('カードを集め終わりました'); break;
      case 'zoom-board-card': hideCardMenu(); zoomSelectedCard(); break;
      case 'store-board-card': {
        const item = selectedBoard(); if (!item) break;
        const count = normalizeStack(item).cardIds.length;
        frame.board = frame.board.filter(row => row.id !== item.id); selectedCardId = null; collectTargetId = null;
        logAction(`場から${count}枚をケースへ収納`); hideCardMenu(); renderWorkspace(); scheduleSave(); break;
      }
      case 'delete-selected-card': {
        const item = selectedBoard(); if (!item) break;
        const ids = item.cardIds || [item.cardId]; frame.board = frame.board.filter(row => row.id !== item.id); selectedCardId = null; logAction(`場からカード${ids.length}枚をライブラリへ戻した`); renderWorkspace(); scheduleSave(); break;
      }
      default: break;
    }
  }

  function updateBulkSelectionCount() {
    const counter = $('#selection-count', overlay); if (counter) counter.textContent = `${selectedBulkCards().length}枚選択`;
  }

  document.addEventListener('click', event => {
    const insideContextMenu = event.target.closest('#card-context-menu');
    if (!insideContextMenu) hideCardMenu();
    const actionElement = event.target.closest('[data-action]');
    if (actionElement) {
      const action = actionElement.dataset.action;
      if (action === 'select-board-card') {
        const targetId = actionElement.dataset.boardId;
        const blockedClick = suppressBoardClick?.id === targetId && suppressBoardClick.until >= Date.now();
        suppressBoardClick = null;
        if (blockedClick) { event.preventDefault(); return; }
        if (collectTargetId) {
          if (targetId === collectTargetId) { toast('ほかのカードをクリックして集めます。束を右クリックすると終了できます'); return; }
          else { mergeBoardItems(collectTargetId, targetId); return; }
        }
        selectedCardId = targetId;
        renderWorkspace(); return;
      }
      if (insideContextMenu && actionElement.matches('button')) event.stopPropagation();
      handleAction(action, actionElement, event);
      return;
    }
    if (insideContextMenu) return;
    const libraryCard = event.target.closest('[data-library-card]');
    if (libraryCard) {
      const id = libraryCard.dataset.libraryCard;
      if (suppressLibraryClick?.id === id && suppressLibraryClick.until >= Date.now()) { suppressLibraryClick = null; event.preventDefault(); return; }
      const item = addToTable([id]);
      if (item) {
        logAction(`「${cardById(id)?.name || 'カード'}」をテーブルに配置`); scheduleSave();
        if ($('[data-action="library-location-filter"]', overlay)) openLibraryModal();
      }
      return;
    }
  });

  document.addEventListener('change', event => {
    const target = event.target;
    if (target.id === 'import-file') { const file = target.files?.[0]; if (file) importProjectFile(file); target.value = ''; return; }
    if (target.id === 'image-files') { const names = [...target.files].map(file => file.name); const label = $('#image-file-label'); if (label) label.textContent = names.length ? `${names.length}枚を選択：${names.slice(0, 3).join('、')}${names.length > 3 ? '…' : ''}` : '画像を選んでください。'; return; }
    if (target.id === 'case-import-file') { const file = target.files?.[0]; if (file) importCaseFile(file); target.value = ''; return; }
    if (target.matches('[data-action="status-value"]')) { setStatus(target.dataset.player, target.dataset.status, target.value); return; }
    if (target.matches('[data-action="speed-select"]')) {
      data.settings.speed = Number(target.value); if (isPlaying) startPlaybackTimer(); scheduleSave(); return;
    }
    if (target.matches('[data-hand-size]') || target.matches('[data-action="table-scale"]')) { scheduleSave(); return; }
    if (target.id === 'goto-frame') { const index = Number(target.value) - 1; goFrame(index, true); return; }
    if (target.matches('[data-action="case-filter"]')) { caseFilter = target.value; renderLibraryPanel(); return; }
    if (target.matches('[data-action="location-filter"]')) { locationFilter = target.value; renderLibraryPanel(); return; }
    if (target.matches('[data-action^="note-"]')) { updateNoteRange(target); return; }
    if (target.matches('[data-action^="composer-note-"]')) { updateComposerRange(target); return; }
    if (target.matches('[data-action="library-filter"]')) { caseFilter = target.value; openLibraryModal(); return; }
    if (target.matches('[data-action="library-location-filter"]')) { locationFilter = target.value; openLibraryModal(); return; }
    if (target.matches('[data-action="rename-player"]')) {
      const player = playerById(target.dataset.player); if (player) { player.name = target.value.trim() || 'プレイヤー'; logAction(`${player.name}の名前を変更`); scheduleSave(); } return;
    }
    if (target.matches('[data-player-name-edit]')) {
      const player = playerById(target.dataset.playerNameEdit); if (player) player.name = target.value.trim() || 'プレイヤー'; renderWorkspace(); scheduleSave(); return;
    }
    if (target.matches('[data-case-name]')) {
      const item = caseById(target.dataset.caseName); if (item) { item.name = target.value.trim() || 'ケース'; logAction(`ケース名を「${item.name}」に変更`); renderWorkspace(); scheduleSave(); } return;
    }
    if (target.matches('[data-action="project-name"]')) { data.projectName = target.value.trim() || '新しいゲーム'; scheduleSave(); return; }
  });

  document.addEventListener('input', event => {
    const target = event.target;
    if (target.id === 'memo-title') { currentMemoDraft().title = target.value.slice(0, 10); return; }
    if (target.id === 'memo-compose') { currentMemoDraft().text = target.value; return; }
    if (target.id === 'memo-edit-title') { if (editingNoteDraft) editingNoteDraft.title = target.value.slice(0, 10); return; }
    if (target.id === 'memo-edit-text') { if (editingNoteDraft) editingNoteDraft.text = target.value; return; }
    if (target.matches('[data-action="composer-note-start-index"], [data-action="composer-note-end-index"]')) { updateComposerRange(target); return; }
    if (target.matches('[data-select-card] input[type="checkbox"]')) { target.closest('[data-select-card]').classList.toggle('checked', target.checked); updateBulkSelectionCount(); }
    if (target.matches('[data-hand-size]')) {
      const panel = target.closest('.projected-hand');
      const scale = Number(target.value);
      if (panel) panel.style.setProperty('--hand-scale', scale);
      const playerId = target.dataset.handSize;
      data.settings.handViews[playerId] ||= { x: projectedHand?.x ?? 4, y: projectedHand?.y ?? 4, scale: projectedHand?.scale ?? 1 };
      data.settings.handViews[playerId].scale = scale;
      return;
    }
    if (target.matches('[data-action="table-scale"]')) {
      const scale = Number(target.value);
      data.settings.tableScale = scale;
      syncTableScaleVisuals();
    }
  });

  document.addEventListener('focusout', event => {
    const input = event.target.closest('[data-card-name-edit]');
    if (!input) return;
    const card = cardById(input.dataset.cardNameEdit);
    if (committedNameBlur.delete(input.dataset.cardNameEdit)) return;
    if (card) input.value = card.name;
  });

  document.addEventListener('keydown', event => {
    const target = event.target;
    const plainEnter = event.key === 'Enter' && !event.shiftKey && !event.isComposing;
    if (plainEnter && screen === 'workspace' && rightPanelTab === 'memo' && !overlay.innerHTML && $('#memo-compose')?.getClientRects().length) {
      if (target?.id === 'memo-compose') {
        event.preventDefault();
        if (($('#memo-compose')?.value || '').trim()) postNote();
        else $('#memo-compose')?.blur();
        return;
      }
      if (target?.id === 'memo-title') {
        event.preventDefault(); $('#memo-compose')?.focus(); return;
      }
      if (!target?.closest('input,textarea,select,button,[contenteditable="true"]')) {
        const text = $('#memo-compose')?.value || currentMemoDraft().text;
        event.preventDefault();
        if (text.trim()) postNote(); else $('#memo-compose')?.focus();
        return;
      }
    }
    const input = target.closest('[data-card-name-edit]');
    if (!input) return;
    if (event.key === 'Tab') {
      const fields = $$('[data-card-name-edit]', overlay);
      const index = fields.indexOf(input);
      const nextIndex = index + (event.shiftKey ? -1 : 1);
      event.preventDefault(); commitCardName(input);
      if (fields[nextIndex]) fields[nextIndex].focus(); else input.blur();
    } else if (event.key === 'Enter') {
      event.preventDefault(); commitCardName(input); input.blur();
    }
  }, true);

  document.addEventListener('pointerdown', event => {
    const tableSurface = event.target.closest('[data-table-surface]');
    if (event.button === 1 && tableSurface && !event.target.closest('.projected-hand input,button,select')) {
      tablePanDrag = { surface: tableSurface, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, panX: Number(data.settings.tablePan?.x) || 0, panY: Number(data.settings.tablePan?.y) || 0 };
      tableSurface.classList.add('panning'); event.preventDefault(); return;
    }
    const libraryCard = event.target.closest('[data-library-card]');
    if (libraryCard && event.button === 0 && !overlay.innerHTML && libraryCard.closest('.right-panel')) {
      libraryPointerDrag = { id: libraryCard.dataset.libraryCard, element: libraryCard, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, dragging: false };
      return;
    }
    const cardElement = event.target.closest('[data-board-id]');
    if (!cardElement || !event.isPrimary || event.button !== 0 || overlay.innerHTML) return;
    const item = currentFrame()?.board.find(row => row.id === cardElement.dataset.boardId);
    const surface = cardElement.closest('[data-table-surface]');
    if (!item || !surface) return;
    boardPointerDrag = { id: item.id, item, cardElement, surface, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, originalX: Number(item.x), originalY: Number(item.y), dragging: false };
  });

  document.addEventListener('pointermove', event => {
    if (tablePanDrag?.pointerId === event.pointerId) {
      const drag = tablePanDrag;
      data.settings.tablePan ||= { x: 0, y: 0 };
      const scale = Math.max(.15, Number(data.settings.tableScale) || 1);
      clampTablePan({ x: drag.panX + event.clientX - drag.startX, y: drag.panY + event.clientY - drag.startY }, drag.surface.getBoundingClientRect(), scale);
      syncTableScaleVisuals(); event.preventDefault(); return;
    }
    if (libraryPointerDrag?.pointerId === event.pointerId) {
      const drag = libraryPointerDrag;
      if (!drag.dragging && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;
      drag.dragging = true; drag.element.classList.add('pointer-dragging'); event.preventDefault(); return;
    }
    const drag = boardPointerDrag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.dragging && Math.hypot(dx, dy) < 5) return;
    drag.dragging = true;
    event.preventDefault();
    drag.cardElement.style.zIndex = '999';
    drag.cardElement.classList.add('pointer-dragging');
    const rect = drag.surface.getBoundingClientRect();
    const scale = Math.max(.15, Number(data.settings.tableScale) || 1);
    const nextPoint = clampTablePoint({ x: drag.originalX + dx / rect.width / scale * 100, y: drag.originalY + dy / rect.height / scale * 100 }, rect, drag.cardElement);
    drag.item.x = nextPoint.x;
    drag.item.y = nextPoint.y;
    const visualX = 50 + (drag.item.x - 50) * scale;
    const visualY = 50 + (drag.item.y - 50) * scale;
    const pan = data.settings.tablePan || { x: 0, y: 0 };
    drag.cardElement.style.left = `calc(${visualX}% + ${pan.x}px)`;
    drag.cardElement.style.top = `calc(${visualY}% + ${pan.y}px)`;
  });

  document.addEventListener('pointerup', event => {
    if (tablePanDrag?.pointerId === event.pointerId) {
      tablePanDrag.surface.classList.remove('panning'); tablePanDrag = null; scheduleSave(); return;
    }
    if (libraryPointerDrag?.pointerId === event.pointerId) {
      const drag = libraryPointerDrag; libraryPointerDrag = null; drag.element.classList.remove('pointer-dragging');
      if (!drag.dragging) return;
      const suppression = { id: drag.id, until: Date.now() + 300 };
      suppressLibraryClick = suppression;
      setTimeout(() => { if (suppressLibraryClick === suppression) suppressLibraryClick = null; }, 320);
      const target = document.elementFromPoint(event.clientX, event.clientY);
      const surface = target?.closest('[data-table-surface]');
      if (surface) {
        const point = tablePointFromScreen(event.clientX, event.clientY, surface.getBoundingClientRect());
        const item = addToTable([drag.id], point);
        if (item) { selectedCardId = item.id; logAction(`「${cardById(drag.id)?.name || 'カード'}」をテーブルに配置`); scheduleSave(); }
      }
      event.preventDefault(); return;
    }
    const drag = boardPointerDrag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    boardPointerDrag = null;
    if (!drag.dragging) return;
    selectedCardId = drag.id;
    const underPointer = document.elementFromPoint(event.clientX, event.clientY);
    const playerDrop = underPointer?.closest('[data-player-drop]');
    if (playerDrop) {
      suppressBoardClick = null;
      transferBoardStackToHand(drag.item, playerDrop.dataset.playerDrop);
      return;
    }
    const tableDrop = underPointer?.closest('[data-table-surface]');
    if (tableDrop) {
      const sameCard = underPointer?.closest('[data-board-id]')?.dataset.boardId === drag.id;
      suppressBoardClick = sameCard ? { id: drag.id, until: Date.now() + 150 } : null;
      const suppression = suppressBoardClick;
      if (suppression) setTimeout(() => { if (suppressBoardClick === suppression) suppressBoardClick = null; }, 170);
      logAction(`カードをテーブル上で移動`);
      renderWorkspace(); scheduleSave();
      return;
    }
    suppressBoardClick = null;
    drag.item.x = drag.originalX;
    drag.item.y = drag.originalY;
    renderWorkspace();
  });

  document.addEventListener('pointercancel', event => {
    if (tablePanDrag?.pointerId === event.pointerId) { tablePanDrag.surface.classList.remove('panning'); tablePanDrag = null; scheduleSave(); return; }
    if (libraryPointerDrag?.pointerId === event.pointerId) { libraryPointerDrag.element.classList.remove('pointer-dragging'); libraryPointerDrag = null; return; }
    const drag = boardPointerDrag;
    if (!drag || drag.pointerId !== event.pointerId) return;
    boardPointerDrag = null;
    if (drag.dragging) {
      drag.item.x = drag.originalX; drag.item.y = drag.originalY;
      renderWorkspace();
    }
  });

  document.addEventListener('dragstart', event => {
    const boardCard = event.target.closest('[data-board-id]');
    const handCard = event.target.closest('[data-hand-card]');
    const libraryCard = event.target.closest('[data-library-card]');
    if (boardCard) {
      event.dataTransfer.setData('application/x-oc-playtable', JSON.stringify({ kind: 'board', id: boardCard.dataset.boardId }));
      event.dataTransfer.effectAllowed = 'move';
    } else if (handCard) {
      event.dataTransfer.setData('application/x-oc-playtable', JSON.stringify({ kind: 'hand', id: handCard.dataset.handCard, playerId: handCard.dataset.handPlayer }));
      event.dataTransfer.effectAllowed = 'move';
      const backdrop = $('.modal-backdrop', overlay); if (backdrop) backdrop.style.pointerEvents = 'none';
    } else if (libraryCard) {
      event.dataTransfer.setData('application/x-oc-playtable', JSON.stringify({ kind: 'library', id: libraryCard.dataset.libraryCard }));
      event.dataTransfer.effectAllowed = 'copy';
      const backdrop = $('.modal-backdrop', overlay); if (backdrop) backdrop.style.pointerEvents = 'none';
    }
  });

  document.addEventListener('dragend', () => { const backdrop = $('.modal-backdrop', overlay); if (backdrop) backdrop.style.pointerEvents = ''; });

  document.addEventListener('dragover', event => {
    const playerDrop = event.target.closest('[data-player-drop]');
    const table = event.target.closest('[data-table-surface]');
    const hand = event.target.closest('[data-hand-drop]');
    if (playerDrop || table || hand) { event.preventDefault(); if (playerDrop) playerDrop.classList.add('drop-hover'); }
  });
  document.addEventListener('dragleave', event => { const playerDrop = event.target.closest('[data-player-drop]'); if (playerDrop && !playerDrop.contains(event.relatedTarget)) playerDrop.classList.remove('drop-hover'); });

  document.addEventListener('drop', event => {
    const playerDrop = event.target.closest('[data-player-drop]');
    const table = event.target.closest('[data-table-surface]');
    const handDrop = event.target.closest('[data-hand-drop]');
    if (!playerDrop && !table && !handDrop) return;
    event.preventDefault();
    let payload;
    try { payload = JSON.parse(event.dataTransfer.getData('application/x-oc-playtable')); } catch { return; }
    const frame = currentFrame();
    if (playerDrop && payload.kind === 'board') {
      const item = frame.board.find(row => row.id === payload.id); const playerId = playerDrop.dataset.playerDrop;
      if (!item) return;
      transferBoardStackToHand(item, playerId); return;
    }
    if (handDrop && payload.kind === 'board') {
      const item = frame.board.find(row => row.id === payload.id); const playerId = handDrop.dataset.handDrop;
      if (!item) return;
      transferBoardStackToHand(item, playerId); openHand(playerId); return;
    }
    if (table && payload.kind === 'board') {
      const item = frame.board.find(row => row.id === payload.id); if (!item) return;
      const point = tablePointFromScreen(event.clientX, event.clientY, table.getBoundingClientRect()); item.x = point.x; item.y = point.y;
      selectedCardId = item.id; renderWorkspace(); scheduleSave(); return;
    }
    if (table && (payload.kind === 'hand' || payload.kind === 'library')) {
      const point = tablePointFromScreen(event.clientX, event.clientY, table.getBoundingClientRect());
      if (payload.kind === 'hand') {
        const hand = frame.hands[payload.playerId] || []; const index = hand.indexOf(payload.id); if (index < 0) return;
        hand.splice(index, 1); frame.board.push({ id: uid(), cardIds: [payload.id], orientations: [0], x: point.x, y: point.y, rotation: 0, faceDown: false }); logAction(`「${cardById(payload.id)?.name || 'カード'}」を手札からテーブルへ移動`); closeModal(); renderWorkspace(); scheduleSave();
      } else {
        const item = addToTable([payload.id], point); if (item) { logAction(`「${cardById(payload.id)?.name || 'カード'}」をテーブルに配置`); scheduleSave(); if ($('[data-action="library-location-filter"]', overlay)) openLibraryModal(); }
      }
    }
  });

  document.addEventListener('contextmenu', event => {
    const frameChip = event.target.closest('[data-frame-context-index]');
    if (frameChip) {
      event.preventDefault(); showFrameContextMenu(Number(frameChip.dataset.frameContextIndex), event.clientX, event.clientY); return;
    }
    const card = event.target.closest('[data-board-id]');
    if (card) {
      event.preventDefault();
      const item = currentFrame()?.board.find(row => row.id === card.dataset.boardId);
      if (item) showCardContextMenu(item, event.clientX, event.clientY);
    } else hideCardMenu();
  });

  let handDrag = null;
  document.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    const handle = event.target.closest('[data-hand-move]');
    if (!handle || event.target.closest('button,input')) return;
    const panel = handle.closest('.projected-hand');
    const surface = handle.closest('[data-table-surface]');
    if (!panel || !surface) return;
    const playerId = handle.dataset.handMove;
    const saved = data.settings.handViews[playerId] || { x: projectedHand.x ?? 4, y: projectedHand.y ?? 4, scale: projectedHand.scale ?? 1 };
    handDrag = { playerId, panel, surface, startX: event.clientX, startY: event.clientY, left: Number(saved.x), top: Number(saved.y), tableScale: Number(data.settings.tableScale) || 1 };
    handle.setPointerCapture(event.pointerId); event.preventDefault();
  });
  document.addEventListener('pointermove', event => {
    if (!handDrag) return;
    const rect = handDrag.surface.getBoundingClientRect();
    const dx = (event.clientX - handDrag.startX) / rect.width / handDrag.tableScale * 100;
    const dy = (event.clientY - handDrag.startY) / rect.height / handDrag.tableScale * 100;
    const x = handDrag.left + dx;
    const y = handDrag.top + dy;
    const pan = data.settings.tablePan || { x: 0, y: 0 };
    handDrag.panel.style.left = `calc(${50 + (x - 50) * handDrag.tableScale}% + ${pan.x}px)`;
    handDrag.panel.style.top = `calc(${50 + (y - 50) * handDrag.tableScale}% + ${pan.y}px)`;
    data.settings.handViews[handDrag.playerId] ||= { x: 5, y: 5, scale: 1 };
    data.settings.handViews[handDrag.playerId].x = x; data.settings.handViews[handDrag.playerId].y = y;
  });
  document.addEventListener('pointerup', () => { if (handDrag) { handDrag = null; scheduleSave(); } });
  document.addEventListener('pointercancel', () => { if (handDrag) { handDrag = null; scheduleSave(); } });

  document.addEventListener('wheel', event => {
    const surface = event.target.closest('[data-table-surface]');
    if (!surface || event.target.closest('.projected-hand')) return;
    event.preventDefault();
    const next = Math.max(.15, Math.min(1.5, Number(data.settings.tableScale || 1) + (event.deltaY < 0 ? .05 : -.05)));
    data.settings.tableScale = Number(next.toFixed(2));
    syncTableScaleVisuals();
    scheduleSave();
  }, { passive: false });

  document.addEventListener('keydown', event => {
    if (deleteChordStep) {
      if (event.repeat) return;
      event.preventDefault();
      const key = event.key.toUpperCase();
      if (deleteChordStep === 1 && key === 'W') {
        deleteChordStep = 2;
        const message = $('.delete-frame-step', overlay);
        if (message) message.textContent = 'Wを受け取りました。続けてEを押すとこのコマを削除します。ほかのキーを押すと削除をキャンセルして元の画面に戻ります。';
      } else if (deleteChordStep === 2 && key === 'E') deleteCurrentFrame();
      else { deleteChordStep = 0; closeModal(); toast('コマの削除をキャンセルしました'); }
      return;
    }
    if (event.key === 'Escape' && collectTargetId && !overlay.innerHTML) {
      collectTargetId = null; hideCardMenu(); renderWorkspace(); toast('カードを集める操作をやめました'); return;
    }
    if (event.key === 'Escape' && overlay.innerHTML) {
      if (cropContext) { if ($('#crop-stage', overlay)) showCropCancel(); else showCropModal(); }
      else closeModal();
      return;
    }
    if (screen !== 'workspace' || overlay.innerHTML) return;
    if (event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      const distance = event.shiftKey ? 120 : 55;
      data.settings.tablePan ||= { x: 0, y: 0 };
      if (event.key === 'ArrowLeft') data.settings.tablePan.x += distance;
      if (event.key === 'ArrowRight') data.settings.tablePan.x -= distance;
      if (event.key === 'ArrowUp') data.settings.tablePan.y += distance;
      if (event.key === 'ArrowDown') data.settings.tablePan.y -= distance;
      const surface = $('[data-table-surface]');
      if (surface) clampTablePan(data.settings.tablePan, surface.getBoundingClientRect());
      syncTableScaleVisuals(); scheduleSave(); event.preventDefault(); return;
    }
    const key = event.code === 'Space' ? 'SPACE' : event.key.toUpperCase();
    const keys = data.settings.shortcuts;
    if (key === keys.prev) { event.preventDefault(); goFrame(frameIndex() - 1); }
    else if (key === keys.next) { event.preventDefault(); goFrame(frameIndex() + 1); }
    else if (key === keys.play) { event.preventDefault(); togglePlayback(); }
    else if (key === keys.faster) { event.preventDefault(); adjustSpeed(-1); }
    else if (key === keys.slower) { event.preventDefault(); adjustSpeed(1); }
    else if (key === keys.addFrame) { event.preventDefault(); addFrame(); }
    else if (key === keys.deleteFrame) { event.preventDefault(); openFrameDeleteChord(); }
    else if ((event.key === 'Delete' || event.key === 'Backspace') && selectedCardId) {
      const item = selectedBoard(); if (!item) return;
      const ids = item.cardIds || [item.cardId]; currentFrame().board = currentFrame().board.filter(row => row.id !== item.id); selectedCardId = null; logAction(`場からカード${ids.length}枚をライブラリへ戻した`); renderWorkspace(); scheduleSave();
    }
  });

  window.addEventListener('beforeunload', event => { if (saveLabel === '保存中…') { event.preventDefault(); event.returnValue = ''; } });
  window.addEventListener('resize', () => { if (screen === 'workspace') renderWorkspace(); });

  loadLocal().then(project => {
    data = project;
    if (data.frames.length) data.currentFrameIndex = Math.min(data.currentFrameIndex || 0, data.frames.length - 1);
    latestDiceResult = data.diceLogs?.[data.diceLogs.length - 1] || null;
    render();
  });

  document.addEventListener('wheel', event => {
    const strip = event.target.closest('[data-game-scroller]');
    if (!strip || strip.scrollWidth <= strip.clientWidth) return;
    event.preventDefault();
    strip.scrollLeft += Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
  }, { passive: false });

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
})();
