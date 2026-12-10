// Cangjie Radicals Definition
const RADICAL_MAP = {
  a: { name: '日', category: 'cat-phil', group: '哲理類' },
  b: { name: '月', category: 'cat-phil', group: '哲理類' },
  c: { name: '金', category: 'cat-phil', group: '哲理類' },
  d: { name: '木', category: 'cat-phil', group: '哲理類' },
  e: { name: '水', category: 'cat-phil', group: '哲理類' },
  f: { name: '火', category: 'cat-phil', group: '哲理類' },
  g: { name: '土', category: 'cat-phil', group: '哲理類' },
  h: { name: '竹', category: 'cat-stroke', group: '筆畫類' },
  i: { name: '戈', category: 'cat-stroke', group: '筆畫類' },
  j: { name: '十', category: 'cat-stroke', group: '筆畫類' },
  k: { name: '大', category: 'cat-stroke', group: '筆畫類' },
  l: { name: '中', category: 'cat-stroke', group: '筆畫類' },
  m: { name: '一', category: 'cat-stroke', group: '筆畫類' },
  n: { name: '弓', category: 'cat-body', group: '人身類' },
  o: { name: '人', category: 'cat-body', group: '人身類' },
  p: { name: '心', category: 'cat-body', group: '人身類' },
  q: { name: '手', category: 'cat-body', group: '人身類' },
  r: { name: '口', category: 'cat-shape', group: '字形類' },
  s: { name: '尸', category: 'cat-shape', group: '字形類' },
  t: { name: '廿', category: 'cat-shape', group: '字形類' },
  u: { name: '山', category: 'cat-shape', group: '字形類' },
  v: { name: '女', category: 'cat-shape', group: '字形類' },
  w: { name: '田', category: 'cat-shape', group: '字形類' },
  y: { name: '卜', category: 'cat-shape', group: '字形類' },
  x: { name: '難', category: 'cat-spec', group: '特殊類' },
  z: { name: '重', category: 'cat-spec', group: '特殊類' },
};

// Keyboard Rows Layout
const KEYBOARD_LAYOUT = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm']
];

// App State
const state = {
  inputMode: 'pinyin', // 'pinyin' | 'cangjie' | 'sucheng'
  cjVersion: 'cj3',     // 'cj3' | 'cj5'
  soundEnabled: true,
  isCompareView: false,
  items: [],            // parsed items
  currentIndex: 0,
  currentKeyIndex: 0,
  typedOutput: '',
  isVoiceRecording: false,
};

// Web Audio Synthesizer
let audioCtx = null;
function playSound(type) {
  if (!state.soundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'key') {
      // Crisp mechanical key click
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.04);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.04);
      osc.start(now);
      osc.stop(now + 0.04);
    } else if (type === 'success') {
      // Pleasant chime
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
      osc.frequency.setValueAtTime(783.99, now + 0.16); // G5
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === 'error') {
      // Soft buzz
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(130, now);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    }
  } catch (e) {
    console.warn('Audio not available:', e);
  }
}

// Convert code string to radical glyphs string
function codeToRadicals(code) {
  if (!code) return '';
  return code.split('').map(letter => {
    const r = RADICAL_MAP[letter.toLowerCase()];
    return r ? r.name : letter;
  }).join('');
}

// Parse details of a single character across Cangjie, Sucheng, and Pinyin
function getCharDetails(char, cjVersion = state.cjVersion) {
  const cjDict = cjVersion === 'cj5' ? window.CJ5 : window.CJ3;
  const cjCode = (cjDict && cjDict[char]) ? cjDict[char].toLowerCase() : '';
  const cjRadicals = codeToRadicals(cjCode);

  // Sucheng: First code + Last code
  let suchengCode = '';
  let suchengRadicals = '';
  if (cjCode) {
    if (cjCode.length <= 1) {
      suchengCode = cjCode;
      suchengRadicals = cjRadicals;
    } else {
      suchengCode = cjCode[0] + cjCode[cjCode.length - 1];
      suchengRadicals = codeToRadicals(suchengCode);
    }
  }

  // Pinyin
  let pinyinTone = '';
  let pinyinRaw = '';
  const pinyinData = (window.PINYIN && window.PINYIN[char]) ? window.PINYIN[char] : '';
  if (pinyinData) {
    const parts = pinyinData.split('|');
    pinyinTone = parts[0] || '';
    pinyinRaw = (parts[1] || '').toLowerCase();
  }

  const isChinese = !!(cjCode || pinyinRaw);

  return {
    char,
    isChinese,
    cangjie: {
      code: cjCode,
      radicals: cjRadicals
    },
    sucheng: {
      code: suchengCode,
      radicals: suchengRadicals
    },
    pinyin: {
      code: pinyinRaw,
      tone: pinyinTone
    }
  };
}

// Helper: Get active code data for current selected input mode
function getActiveCodeInfo(item) {
  if (!item.isChinese) {
    return { code: '', displayCode: '', radicals: '符號/字元', hintTitle: '字元' };
  }
  if (state.inputMode === 'sucheng') {
    return {
      code: item.sucheng.code,
      displayCode: item.sucheng.code.toUpperCase(),
      radicals: item.sucheng.radicals,
      hintTitle: '速成'
    };
  } else if (state.inputMode === 'pinyin') {
    return {
      code: item.pinyin.code,
      displayCode: item.pinyin.code,
      radicals: item.pinyin.tone,
      hintTitle: '拼音'
    };
  } else {
    // cangjie
    return {
      code: item.cangjie.code,
      displayCode: item.cangjie.code.toUpperCase(),
      radicals: item.cangjie.radicals,
      hintTitle: '倉頡'
    };
  }
}

// DOM Elements
const textInput = document.getElementById('textInput');
const voiceBtn = document.getElementById('voiceBtn');
const voiceLangSelect = document.getElementById('voiceLang');
const soundToggleBtn = document.getElementById('soundToggle');
const cjVersionToggle = document.getElementById('cjVersionToggle');
const keyboardContainer = document.getElementById('keyboardContainer');
const targetCharDisplay = document.getElementById('targetChar');
const codeSlotsContainer = document.getElementById('codeSlots');
const instructionHint = document.getElementById('instructionHint');
const charCounter = document.getElementById('charCounter');
const progressBarFill = document.getElementById('progressBarFill');
const typedTextDisplay = document.getElementById('typedText');
const breakdownGrid = document.getElementById('breakdownGrid');
const guideModal = document.getElementById('guideModal');
const openGuideBtn = document.getElementById('openGuideBtn');
const closeGuideBtn = document.getElementById('closeGuideBtn');
const copyTypedBtn = document.getElementById('copyTypedBtn');

// New All Codes Box Elements
const allCodesTitleText = document.getElementById('allCodesTitleText');
const allCodesSummary = document.getElementById('allCodesSummary');
const allCodesList = document.getElementById('allCodesList');
const allCodesPureText = document.getElementById('allCodesPureText');
const copyAllCodesBtn = document.getElementById('copyAllCodesBtn');
const copyAllFullBtn = document.getElementById('copyAllFullBtn');

// Optional Practice Mode Elements
const togglePracticeBtn = document.getElementById('togglePracticeBtn');
const togglePracticeText = document.getElementById('togglePracticeText');
const practiceSection = document.getElementById('practiceSection');
const breakdownSection = document.getElementById('breakdownSection');
const viewCompareBtn = document.getElementById('viewCompareBtn');

// Initialize On-screen Keyboard
function renderVirtualKeyboard() {
  keyboardContainer.innerHTML = '';
  KEYBOARD_LAYOUT.forEach(row => {
    const rowEl = document.createElement('div');
    rowEl.className = 'kb-row';
    row.forEach(letter => {
      const radicalInfo = RADICAL_MAP[letter] || { name: '', category: '' };
      const keyEl = document.createElement('div');
      keyEl.className = `kb-key`;
      keyEl.dataset.key = letter;

      if (state.inputMode === 'pinyin') {
        // Pinyin clean keyboard
        keyEl.innerHTML = `
          <span class="key-main">${letter.toUpperCase()}</span>
          <span class="key-sub" style="color:var(--text-muted);font-size:0.75rem;">${letter}</span>
        `;
      } else {
        // Cangjie / Sucheng with radicals
        keyEl.innerHTML = `
          <span class="key-main">${letter.toUpperCase()}</span>
          <span class="key-sub ${radicalInfo.category}">${radicalInfo.name}</span>
        `;
      }

      keyEl.addEventListener('click', () => handleKeyPress(letter));
      rowEl.appendChild(keyEl);
    });
    keyboardContainer.appendChild(rowEl);
  });
}

// Parse input text into items
function parseSentence(text) {
  const clean = text.trim();
  if (!clean) return [];

  const items = [];
  for (const char of clean) {
    if (char === ' ' || char === '\n' || char === '\t') {
      items.push({
        char: ' ',
        isChinese: false,
        cangjie: { code: ' ', radicals: '空格' },
        sucheng: { code: ' ', radicals: '空格' },
        pinyin: { code: ' ', tone: '空格' }
      });
      continue;
    }

    const details = getCharDetails(char);
    items.push(details);
  }
  return items;
}

// Start practicing the current parsed text
function loadSentence(text) {
  state.items = parseSentence(text);
  state.currentIndex = 0;
  state.currentKeyIndex = 0;
  state.typedOutput = '';
  updateUI();
  renderBreakdown();
  renderAllCodesBox();
}

// Update the practice UI
function updateUI() {
  typedTextDisplay.textContent = state.typedOutput || '(尚未開始打字)';

  if (state.items.length === 0) {
    targetCharDisplay.textContent = '字';
    charCounter.textContent = '請輸入或講出一串中文';
    progressBarFill.style.width = '0%';
    codeSlotsContainer.innerHTML = '';
    instructionHint.innerHTML = '請在上方輸入框輸入中文，或點擊 <strong>語音輸入</strong>';
    clearKeyboardHighlights();
    return;
  }

  // Check if finished
  if (state.currentIndex >= state.items.length) {
    targetCharDisplay.textContent = '🎉';
    charCounter.textContent = `已全部完成！共 ${state.items.length} 個字`;
    progressBarFill.style.width = '100%';
    codeSlotsContainer.innerHTML = '';
    instructionHint.innerHTML = '恭喜！你已經成功完成所有打字！太犀利啦！';
    clearKeyboardHighlights();
    playSound('success');
    return;
  }

  const currentItem = state.items[state.currentIndex];
  const activeInfo = getActiveCodeInfo(currentItem);

  // If non-Chinese or has no code in this mode, auto-advance
  if (!currentItem.isChinese || !activeInfo.code || activeInfo.code === ' ') {
    state.typedOutput += currentItem.char;
    state.currentIndex++;
    state.currentKeyIndex = 0;
    updateUI();
    return;
  }

  if (state.inputMode === 'pinyin' && activeInfo.radicals) {
    targetCharDisplay.innerHTML = `<span class="target-char-pinyin">${activeInfo.radicals}</span><span>${currentItem.char}</span>`;
  } else {
    targetCharDisplay.textContent = currentItem.char;
  }
  charCounter.textContent = `第 ${state.currentIndex + 1} / ${state.items.length} 字 (${activeInfo.hintTitle}模式)`;
  
  const progressPercent = (state.currentIndex / state.items.length) * 100;
  progressBarFill.style.width = `${progressPercent}%`;

  // Render Code Slots
  codeSlotsContainer.innerHTML = '';
  const letters = activeInfo.code.split('');

  letters.forEach((letter, idx) => {
    let subLabel = '';
    if (state.inputMode === 'pinyin') {
      subLabel = idx === 0 ? activeInfo.radicals : `字母 ${idx + 1}`;
    } else if (state.inputMode === 'sucheng') {
      const r = RADICAL_MAP[letter]?.name || letter;
      subLabel = idx === 0 ? `${r} (首碼)` : `${r} (尾碼)`;
    } else {
      subLabel = RADICAL_MAP[letter]?.name || letter;
    }

    const slotEl = document.createElement('div');
    slotEl.className = 'code-slot';
    if (idx < state.currentKeyIndex) {
      slotEl.classList.add('completed');
    } else if (idx === state.currentKeyIndex) {
      slotEl.classList.add('active');
    }
    slotEl.innerHTML = `
      <span class="key-letter">${letter.toUpperCase()}</span>
      <span class="key-radical">${subLabel}</span>
    `;
    codeSlotsContainer.appendChild(slotEl);
  });

  // Current Target Letter
  const targetLetter = letters[state.currentKeyIndex];
  if (!targetLetter) return;

  if (state.inputMode === 'pinyin') {
    instructionHint.innerHTML = `請按下英文鍵：<strong>${targetLetter.toUpperCase()}</strong>（讀音：<strong>${activeInfo.radicals}</strong> 的拼音字母）`;
  } else if (state.inputMode === 'sucheng') {
    const r = RADICAL_MAP[targetLetter]?.name || targetLetter;
    const pos = state.currentKeyIndex === 0 ? '首碼' : '尾碼';
    instructionHint.innerHTML = `請按下英文鍵：<strong>${targetLetter.toUpperCase()}</strong>（速成${pos}：<strong>${r}</strong>）`;
  } else {
    const r = RADICAL_MAP[targetLetter]?.name || targetLetter;
    instructionHint.innerHTML = `請按下英文鍵：<strong>${targetLetter.toUpperCase()}</strong>（倉頡字根：<strong>${r}</strong>）`;
  }

  // Highlight visual keyboard
  highlightTargetKey(targetLetter);
}

// Highlight target key on visual keyboard
function highlightTargetKey(letter) {
  clearKeyboardHighlights();
  if (!letter) return;
  const keyEl = keyboardContainer.querySelector(`[data-key="${letter.toLowerCase()}"]`);
  if (keyEl) {
    keyEl.classList.add('target-glow');
  }
}

function clearKeyboardHighlights() {
  keyboardContainer.querySelectorAll('.kb-key').forEach(el => {
    el.classList.remove('target-glow', 'pressed-correct');
  });
}

// Handle Key Press (both physical and virtual keyboard)
function handleKeyPress(inputKey) {
  if (state.items.length === 0 || state.currentIndex >= state.items.length) return;

  const currentItem = state.items[state.currentIndex];
  const activeInfo = getActiveCodeInfo(currentItem);
  if (!currentItem || !activeInfo.code) return;

  const expectedLetter = activeInfo.code[state.currentKeyIndex].toLowerCase();
  const pressedKey = inputKey.toLowerCase();
  const keyEl = keyboardContainer.querySelector(`[data-key="${pressedKey}"]`);

  if (pressedKey === expectedLetter) {
    // CORRECT KEY!
    playSound('key');
    if (keyEl) {
      keyEl.classList.add('pressed-correct');
      setTimeout(() => keyEl.classList.remove('pressed-correct'), 200);
    }

    state.currentKeyIndex++;

    // Completed all letters for current character?
    if (state.currentKeyIndex >= activeInfo.code.length) {
      playSound('success');
      state.typedOutput += currentItem.char;
      
      targetCharDisplay.classList.add('success-pop');
      setTimeout(() => targetCharDisplay.classList.remove('success-pop'), 400);

      state.currentIndex++;
      state.currentKeyIndex = 0;
    }

    updateUI();
    highlightBreakdownCurrent();
  } else {
    // WRONG KEY
    playSound('error');
    instructionHint.classList.add('shake');
    setTimeout(() => instructionHint.classList.remove('shake'), 400);
  }
}

// 🌟 Render All Codes Box (速查 Box)
function renderAllCodesBox() {
  if (!allCodesList) return;
  allCodesList.innerHTML = '';

  const chineseItems = state.items.filter(it => it.isChinese);
  if (chineseItems.length === 0) {
    if (allCodesSummary) allCodesSummary.textContent = '';
    allCodesList.innerHTML = '<div class="all-codes-empty">請在上方輸入框輸入或講出中文字，此處將一次過列出編碼。</div>';
    if (allCodesPureText) allCodesPureText.innerHTML = '<strong>純英文碼：</strong> <span style="color:var(--text-muted);">(尚無資料)</span>';
    return;
  }

  if (allCodesTitleText) {
    if (state.isCompareView) {
      allCodesTitleText.textContent = '⚡ 三種輸入法綜合並列速查';
    } else if (state.inputMode === 'pinyin') {
      allCodesTitleText.textContent = '⚡ 漢語拼音全碼即時速查';
    } else if (state.inputMode === 'sucheng') {
      allCodesTitleText.textContent = '⚡ 速成全碼即時速查';
    } else {
      allCodesTitleText.textContent = '⚡ 倉頡全碼即時速查';
    }
  }

  const modeName = state.inputMode === 'sucheng' ? '速成' : state.inputMode === 'pinyin' ? '漢語拼音' : '倉頡';
  if (allCodesSummary) {
    allCodesSummary.textContent = `（共 ${chineseItems.length} 個字 • ${modeName}模式）`;
  }

  // 1. Comparison Mode View
  if (state.isCompareView) {
    chineseItems.forEach(item => {
      const cmpCard = document.createElement('div');
      cmpCard.className = 'code-pill-compare';
      cmpCard.innerHTML = `
        <div class="cmp-char">${item.char}</div>
        <div class="cmp-row">
          <span class="cmp-tag">倉頡:</span>
          <span class="cmp-val" style="color:var(--accent);">${item.cangjie.code ? item.cangjie.code.toUpperCase() : '-'}</span>
        </div>
        <div class="cmp-row">
          <span class="cmp-tag">速成:</span>
          <span class="cmp-val" style="color:#c084fc;">${item.sucheng.code ? item.sucheng.code.toUpperCase() : '-'}</span>
        </div>
        <div class="cmp-row">
          <span class="cmp-tag">拼音:</span>
          <span class="cmp-val" style="color:#34d399;">${item.pinyin.code ? `${item.pinyin.code} (${item.pinyin.tone})` : '-'}</span>
        </div>
      `;
      allCodesList.appendChild(cmpCard);
    });

    const pureCodes = chineseItems.map(it => {
      const active = getActiveCodeInfo(it);
      return active.code ? active.code.toUpperCase() : '';
    }).filter(Boolean);

    if (allCodesPureText) {
      allCodesPureText.innerHTML = `<strong>${modeName}純英文碼：</strong> ${pureCodes.join(' ')}`;
    }
    return;
  }

  // 2. Standard Mode View
  const pureCodeList = [];
  chineseItems.forEach(item => {
    const activeInfo = getActiveCodeInfo(item);
    if (!activeInfo.code) return;

    const upperCode = activeInfo.code.toUpperCase();
    pureCodeList.push(upperCode);

    const pill = document.createElement('div');
    pill.className = `code-pill pill-${state.inputMode}`;

    if (state.inputMode === 'pinyin') {
      pill.innerHTML = `
        <span class="pill-char">${item.char}</span>
        <span class="pill-code">${activeInfo.code}</span>
        <span class="pill-radicals">(${activeInfo.radicals})</span>
      `;
    } else if (state.inputMode === 'sucheng') {
      pill.innerHTML = `
        <span class="pill-char">${item.char}</span>
        <span class="pill-code">${upperCode}</span>
        <span class="pill-radicals">(${activeInfo.radicals} 首尾碼)</span>
      `;
    } else {
      pill.innerHTML = `
        <span class="pill-char">${item.char}</span>
        <span class="pill-code">${upperCode}</span>
        <span class="pill-radicals">(${activeInfo.radicals})</span>
      `;
    }

    allCodesList.appendChild(pill);
  });

  if (allCodesPureText) {
    if (state.inputMode === 'pinyin') {
      const tones = chineseItems.map(it => it.pinyin.tone).join(' ');
      allCodesPureText.innerHTML = `<strong>漢語拼音英文按鍵：</strong> <span style="color:#34d399;font-weight:700;">${pureCodeList.join(' ')}</span> &nbsp;|&nbsp; <strong>讀音標註：</strong> <span style="color:#e2e8f0;">${tones}</span>`;
    } else {
      allCodesPureText.innerHTML = `<strong>${modeName}純英文碼：</strong> ${pureCodeList.join(' ')}`;
    }
  }
}

// Breakdown List Rendering (Section 3)
function renderBreakdown() {
  breakdownGrid.innerHTML = '';
  if (state.items.length === 0) {
    breakdownGrid.innerHTML = '<p style="color:var(--text-muted);grid-column:1/-1;">暫無拆碼資料</p>';
    return;
  }

  state.items.forEach((item, idx) => {
    const card = document.createElement('div');
    card.className = `char-card ${idx === state.currentIndex ? 'current-active' : ''}`;
    card.dataset.index = idx;

    if (item.isChinese) {
      const active = getActiveCodeInfo(item);
      let subInfo = '';
      if (state.inputMode === 'sucheng') {
        subInfo = `倉頡: ${item.cangjie.code.toUpperCase()} | 拼音: ${item.pinyin.tone}`;
      } else if (state.inputMode === 'pinyin') {
        subInfo = `倉頡: ${item.cangjie.code.toUpperCase()} | 速成: ${item.sucheng.code.toUpperCase()}`;
      } else {
        subInfo = `速成: ${item.sucheng.code.toUpperCase()} | 拼音: ${item.pinyin.tone}`;
      }

      card.innerHTML = `
        <div class="cc-char">${item.char}</div>
        <div class="cc-code">${active.displayCode || '-'}</div>
        <div class="cc-radicals">${active.radicals || ''}</div>
        <div style="font-size:0.72rem;color:var(--text-muted);margin-top:4px;">${subInfo}</div>
      `;
    } else {
      card.innerHTML = `
        <div class="cc-char">${item.char === ' ' ? '␣' : item.char}</div>
        <div class="cc-code">-</div>
        <div class="cc-radicals">符號</div>
      `;
    }

    card.addEventListener('click', () => {
      state.currentIndex = idx;
      state.currentKeyIndex = 0;
      updateUI();
      highlightBreakdownCurrent();
    });

    breakdownGrid.appendChild(card);
  });
}

function highlightBreakdownCurrent() {
  breakdownGrid.querySelectorAll('.char-card').forEach((card, idx) => {
    if (idx === state.currentIndex) {
      card.classList.add('current-active');
    } else {
      card.classList.remove('current-active');
    }
  });
}

// Speech Recognition
let recognition = null;
function setupSpeechRecognition() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    voiceBtn.title = '你的瀏覽器暫時未支援語音識別 API，請用 Chrome / Edge 或手動輸入文字。';
    voiceBtn.addEventListener('click', () => {
      alert('你的瀏覽器尚未支援 Web Speech API。推薦使用 Google Chrome 或 Microsoft Edge，即可體驗語音識別！');
    });
    return;
  }

  recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onstart = () => {
    state.isVoiceRecording = true;
    voiceBtn.classList.add('recording');
    voiceBtn.innerHTML = `<span>🛑</span> 正在聆聽中... (請講話)`;
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    textInput.value = transcript;
    loadSentence(transcript);
  };

  recognition.onerror = (event) => {
    console.error('Speech error:', event.error);
    alert('語音識別錯誤: ' + event.error);
    stopRecording();
  };

  recognition.onend = () => {
    stopRecording();
  };

  voiceBtn.addEventListener('click', () => {
    if (state.isVoiceRecording) {
      recognition.stop();
    } else {
      recognition.lang = voiceLangSelect.value;
      try {
        recognition.start();
      } catch (err) {
        console.warn(err);
      }
    }
  });
}

function stopRecording() {
  state.isVoiceRecording = false;
  voiceBtn.classList.remove('recording');
  voiceBtn.innerHTML = `<span>🎙️</span> 語音輸入 (講中文)`;
}

// 🌟 Unified Mode Switcher (同步頂部 Tabs 與速查 Box 按鈕)
function switchInputMode(mode, isCompare = false) {
  state.inputMode = mode;
  state.isCompareView = isCompare;
  state.currentKeyIndex = 0;

  // Sync top tabs
  document.querySelectorAll('.mode-tab').forEach(t => {
    t.classList.toggle('active', !isCompare && t.dataset.mode === mode);
  });

  // Sync sub buttons inside All-Codes Box
  document.querySelectorAll('.method-sub-btn').forEach(btn => {
    if (isCompare) {
      btn.classList.toggle('active', btn.dataset.method === 'all');
    } else {
      btn.classList.toggle('active', btn.dataset.method === mode);
    }
  });

  // Toggle cjVersion visibility for Cangjie and Sucheng
  if (state.inputMode === 'pinyin') {
    cjVersionToggle.style.display = 'none';
  } else {
    cjVersionToggle.style.display = 'inline-flex';
  }

  renderVirtualKeyboard();
  updateUI();
  renderBreakdown();
  renderAllCodesBox();
}

// Bind top mode tabs
document.querySelectorAll('.mode-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    switchInputMode(tab.dataset.mode, false);
  });
});

// Bind sub buttons in All-Codes Box
document.querySelectorAll('.method-sub-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const method = btn.dataset.method;
    if (method === 'all') {
      switchInputMode(state.inputMode, true);
    } else {
      switchInputMode(method, false);
    }
  });
});

// Preset Chips
document.querySelectorAll('.chip').forEach(chip => {
  chip.addEventListener('click', () => {
    const text = chip.dataset.text || chip.textContent;
    textInput.value = text;
    loadSentence(text);
  });
});

// Event Listeners
textInput.addEventListener('input', () => {
  loadSentence(textInput.value);
});

// Sound Toggle
soundToggleBtn.addEventListener('click', () => {
  state.soundEnabled = !state.soundEnabled;
  soundToggleBtn.innerHTML = state.soundEnabled ? '🔊 音效: 開' : '🔇 音效: 關';
  soundToggleBtn.classList.toggle('active', state.soundEnabled);
});

// Cangjie Version Toggle
cjVersionToggle.addEventListener('click', () => {
  state.cjVersion = state.cjVersion === 'cj3' ? 'cj5' : 'cj3';
  cjVersionToggle.innerHTML = state.cjVersion === 'cj3' ? '📚 倉頡三代 (Windows)' : '🍎 倉頡五代 (Mac/iOS)';
  loadSentence(textInput.value || '你好世界');
});

// Copy Typed Output
copyTypedBtn.addEventListener('click', () => {
  if (!state.typedOutput) return;
  navigator.clipboard.writeText(state.typedOutput).then(() => {
    copyTypedBtn.textContent = '✅ 已複製！';
    setTimeout(() => copyTypedBtn.textContent = '📋 複製', 1500);
  });
});

// Copy All Codes (純英文碼)
if (copyAllCodesBtn) {
  copyAllCodesBtn.addEventListener('click', () => {
    const chineseItems = state.items.filter(it => it.isChinese);
    if (chineseItems.length === 0) return;
    const codes = chineseItems.map(it => {
      const active = getActiveCodeInfo(it);
      return active.code.toUpperCase();
    }).filter(Boolean).join(' ');

    navigator.clipboard.writeText(codes).then(() => {
      copyAllCodesBtn.textContent = '✅ 已複製純英文碼！';
      setTimeout(() => copyAllCodesBtn.textContent = '📋 複製純英文碼', 1500);
    });
  });
}

// Copy All Full (字與碼連字根)
if (copyAllFullBtn) {
  copyAllFullBtn.addEventListener('click', () => {
    const chineseItems = state.items.filter(it => it.isChinese);
    if (chineseItems.length === 0) return;

    let fullText = '';
    if (state.isCompareView) {
      fullText = chineseItems.map(it => 
        `${it.char} [倉頡:${it.cangjie.code.toUpperCase()}/${it.cangjie.radicals} 速成:${it.sucheng.code.toUpperCase()} 拼音:${it.pinyin.code}]`
      ).join('\n');
    } else {
      fullText = chineseItems.map(it => {
        const active = getActiveCodeInfo(it);
        return `${it.char}[${active.displayCode}/${active.radicals}]`;
      }).join(' ');
    }

    navigator.clipboard.writeText(fullText).then(() => {
      copyAllFullBtn.textContent = '✅ 已複製字與碼！';
      setTimeout(() => copyAllFullBtn.textContent = '📋 複製字與碼', 1500);
    });
  });
}

// Toggle Practice Mode Visibility
if (togglePracticeBtn) {
  let isPracticeVisible = false;
  togglePracticeBtn.addEventListener('click', () => {
    isPracticeVisible = !isPracticeVisible;
    if (practiceSection) practiceSection.style.display = isPracticeVisible ? 'block' : 'none';
    if (breakdownSection) breakdownSection.style.display = isPracticeVisible ? 'block' : 'none';
    togglePracticeBtn.classList.toggle('active', isPracticeVisible);
    if (togglePracticeText) {
      togglePracticeText.textContent = isPracticeVisible ? '收起鍵盤練習模式 ▴' : '展開鍵盤敲打練習 ▾';
    }
  });
}

// Guide Modal
openGuideBtn.addEventListener('click', () => guideModal.classList.add('open'));
closeGuideBtn.addEventListener('click', () => guideModal.classList.remove('open'));
guideModal.addEventListener('click', (e) => {
  if (e.target === guideModal) guideModal.classList.remove('open');
});

// Global Physical Keyboard Listener
window.addEventListener('keydown', (e) => {
  // If user is actively typing inside textarea or select, don't intercept practice keys
  if (document.activeElement === textInput || document.activeElement === voiceLangSelect) {
    return;
  }

  const key = e.key.toLowerCase();
  if (/^[a-z]$/.test(key)) {
    e.preventDefault();
    handleKeyPress(key);
  }
});

// Initial Setup
switchInputMode('pinyin', false);
setupSpeechRecognition();

// Initial demo sentence
textInput.value = '你好世界';
loadSentence('你好世界');
