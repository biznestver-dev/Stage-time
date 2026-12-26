// Вспомогательные функции работы со временем
function parseTimeToSeconds(timeStr) {
  const parts = timeStr.trim().split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return Number(timeStr) || 0;
}

function formatHMS(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600) % 24;
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map(v => String(v).padStart(2, '0')).join(':');
}

function formatMS(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function formatCueDuration(cue) {
  const totalSec = Math.max(0, Math.floor(cue.durationSec));
  if (cue.durationFormat !== 'hours') return formatMS(totalSec);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return [hours, minutes, seconds].map(value => String(value).padStart(2, '0')).join(':');
}

function formatSignedMS(diffSec) {
  const sign = diffSec > 0 ? '+' : (diffSec < 0 ? '-' : '');
  return `${sign}${formatMS(Math.abs(diffSec))}`;
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

// ===== ТЕМЫ И ОФОРМЛЕНИЕ =====
// Dark Mode - сохранение в localStorage
function initDarkMode() {
  const darkModeToggle = document.getElementById('darkModeToggle');
  const sunIcon = document.getElementById('sunIcon');
  const moonIcon = document.getElementById('moonIcon');
  
  const isDarkMode = localStorage.getItem('darkMode') === 'true';
  
  if (isDarkMode) {
    document.documentElement.classList.add('dark');
    sunIcon.classList.add('hidden');
    moonIcon.classList.remove('hidden');
  }
  
  darkModeToggle.addEventListener('click', () => {
    const isNowDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('darkMode', isNowDark);
    
    sunIcon.classList.toggle('hidden', isNowDark);
    moonIcon.classList.toggle('hidden', !isNowDark);
  });
}

// Background Management - сохранение и загрузка фона
function initBackground() {
  const backgroundToggle = document.getElementById('backgroundToggle');
  const backgroundInput = document.getElementById('backgroundInput');
  const backgroundOpacityInput = document.getElementById('backgroundOpacityInput');
  const backgroundOpacityValue = document.getElementById('backgroundOpacityValue');
  
  const savedBackground = localStorage.getItem('appBackground');
  if (savedBackground) {
    document.body.style.backgroundImage = `url('${savedBackground}')`;
  }

  const savedOpacity = localStorage.getItem('appBackgroundOpacity');
  const parsedOpacity = Number(savedOpacity);
  const defaultOpacity = document.documentElement.classList.contains('dark') ? 10 : 15;
  const initialOpacity = savedOpacity !== null && Number.isFinite(parsedOpacity)
    ? Math.min(100, Math.max(0, parsedOpacity))
    : defaultOpacity;
  const applyOpacity = opacity => {
    const overlayOpacity = 1 - opacity / 100;
    document.body.style.setProperty('--background-overlay-opacity', overlayOpacity.toFixed(2));
    backgroundOpacityInput.value = String(opacity);
    backgroundOpacityValue.value = `${opacity}%`;
  };
  applyOpacity(initialOpacity);
  backgroundOpacityInput.addEventListener('input', () => {
    const opacity = Number(backgroundOpacityInput.value);
    applyOpacity(opacity);
    localStorage.setItem('appBackgroundOpacity', String(opacity));
  });
  
  backgroundToggle.addEventListener('click', () => {
    backgroundInput.click();
  });
  
  backgroundInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target.result;
      document.body.style.backgroundImage = `url('${dataUrl}')`;
      localStorage.setItem('appBackground', dataUrl);
    };
    reader.readAsDataURL(file);
  });
  
  // Контекстное меню для сброса фона
  backgroundToggle.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (confirm('Сбросить фон приложения?')) {
      document.body.style.backgroundImage = 'none';
      localStorage.removeItem('appBackground');
      backgroundInput.value = '';
    }
  });
}

// Cue Background Management - отдельный фон для каждого номера
function initCueBackground() {
  const cueBackgroundToggle = document.getElementById('cueBackgroundToggle');
  const cueBackgroundInput = document.getElementById('cueBackgroundInput');
  const currentCueCard = document.getElementById('currentCueCard');
  
  cueBackgroundToggle.addEventListener('click', () => {
    cueBackgroundInput.click();
  });
  
  cueBackgroundInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target.result;
      const cueId = cues[currentIndex].id;
      localStorage.setItem(`cueBackground_${cueId}`, dataUrl);
      
      // Загруженное изображение имеет приоритет над пресетом
      currentCueCard.style.backgroundImage = `url('${dataUrl}')`;
      currentCueCard.style.background = `url('${dataUrl}')`;
      
      // Удаляем пресет если был
      localStorage.removeItem(`cuePreset_${cueId}`);
    };
    reader.readAsDataURL(file);
  });
  
  // Контекстное меню для сброса фона номера
  cueBackgroundToggle.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    const cueId = cues[currentIndex].id;
    if (confirm('Сбросить фон этого номера?')) {
      currentCueCard.style.backgroundImage = 'none';
      currentCueCard.style.background = '';
      localStorage.removeItem(`cueBackground_${cueId}`);
      cueBackgroundInput.value = '';
    }
  });
}

// Загрузка фона для текущего номера (только загруженные изображения)
function loadCueBackground() {
  const currentCueCard = document.getElementById('currentCueCard');
  const cue = cues[currentIndex];
  if (!cue) {
    currentCueCard.style.backgroundImage = 'none';
    return;
  }
  
  const savedBackground = localStorage.getItem(`cueBackground_${cue.id}`);
  if (savedBackground) {
    currentCueCard.style.backgroundImage = `url('${savedBackground}')`;
  } else {
    currentCueCard.style.backgroundImage = 'none';
  }
}

// ===== УПРАВЛЕНИЕ НАЗВАНИЕМ МЕРОПРИЯТИЯ =====
function initEventTitle() {
  const savedTitle = localStorage.getItem('eventTitle');
  if (savedTitle) {
    eventTitle = savedTitle;
    eventTitleEl.textContent = eventTitle;
  }
  
  editEventTitleBtn.addEventListener('click', editEventTitle);
  eventTitleEl.addEventListener('click', editEventTitle);
}

function editEventTitle() {
  const modal = document.getElementById('editTitleModal');
  const input = document.getElementById('editTitleInput');
  const saveBtn = document.getElementById('saveEditTitleBtn');
  const cancelBtn = document.getElementById('cancelEditTitleBtn');
  const backdrop = document.getElementById('editTitleBackdrop');
  
  input.value = eventTitle;
  modal.classList.remove('hidden');
  input.focus();
  input.select();
  
  const saveTitle = () => {
    const newTitle = input.value.trim();
    if (newTitle === '') {
      alert('Название не может быть пустым');
      return;
    }
    
    eventTitle = newTitle.toUpperCase();
    eventTitleEl.textContent = eventTitle;
    localStorage.setItem('eventTitle', eventTitle);
    
    if (eventTitleInput) {
      eventTitleInput.value = eventTitle;
    }
    
    modal.classList.add('hidden');
  };
  
  const closeModal = () => {
    modal.classList.add('hidden');
  };
  
  saveBtn.onclick = saveTitle;
  cancelBtn.onclick = closeModal;
  backdrop.onclick = closeModal;
  
  input.onkeypress = (e) => {
    if (e.key === 'Enter') saveTitle();
  };
  
  input.onkeydown = (e) => {
    if (e.key === 'Escape') closeModal();
  };
}

function updateEventTitleInput() {
  if (eventTitleInput) {
    eventTitleInput.value = eventTitle;
  }
}

// ===== ИСХОДНЫЕ ДАННЫЕ =====
let cues = [];

// Состояние приложения
const DEFAULT_EVENT_START_SEC = parseTimeToSeconds('21:00:00');
let baseDelaySec = 0;
let currentIndex = 0;
let elapsedSec = 0;
let isRunning = false;
let isOnline = false;
let eventTitle = 'НОВОЕ МЕРОПРИЯТИЕ';
let eventStartOverrideSec = null;
let eventEndOverrideSec = null;

// DOM-элементы
const statusBanner = document.getElementById('statusBanner');
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const statusBadge = document.getElementById('statusBadge');

const eventTitleEl = document.getElementById('eventTitle');
const editEventTitleBtn = document.getElementById('editEventTitleBtn');
const eventTitleInput = document.getElementById('eventTitleInput');
const eventStartInput = document.getElementById('eventStartInput');
const eventEndInput = document.getElementById('eventEndInput');

const currentTitleEl = document.getElementById('currentTitle');
const currentStageLabelEl = document.getElementById('currentStageLabel');
const currentParticipantsEl = document.getElementById('currentParticipants');
const currentSoundEl = document.getElementById('currentSound');
const currentVideoEl = document.getElementById('currentVideo');
const currentVideoContainerEl = document.getElementById('currentVideoContainer');
const currentLightingEl = document.getElementById('currentLighting');
const currentLightingContainerEl = document.getElementById('currentLightingContainer');
const currentPropsEl = document.getElementById('currentProps');
const currentPropsContainerEl = document.getElementById('currentPropsContainer');
const currentSpecialEffectsEl = document.getElementById('currentSpecialEffects');
const currentSpecialEffectsContainerEl = document.getElementById('currentSpecialEffectsContainer');
const currentResponsibleEl = document.getElementById('currentResponsible');
const currentResponsibleContainerEl = document.getElementById('currentResponsibleContainer');
const currentRangeTextEl = document.getElementById('currentRangeText');
const elapsedDisplayEl = document.getElementById('elapsedDisplay');
const overtimeBoxEl = document.getElementById('overtimeBox');
const overtimeDisplayEl = document.getElementById('overtimeDisplay');
const progressNormalEl = document.getElementById('progressNormal');
const progressOvertimeEl = document.getElementById('progressOvertime');
const progressTrackEl = document.getElementById('progressTrack');
const startTimeLabelEl = document.getElementById('startTimeLabel');
const planEndLabelEl = document.getElementById('planEndLabel');

const nextStartBadgeEl = document.getElementById('nextStartBadge');
const nextStageLabelEl = document.getElementById('nextStageLabel');
const nextTitleEl = document.getElementById('nextTitle');
const nextSubtitleEl = document.getElementById('nextSubtitle');
const nextTechnicalDetailsEl = document.getElementById('nextTechnicalDetails');
const previousCueBtn = document.getElementById('previousCueBtn');
const nextCueBtn = document.getElementById('nextCueBtn');

const eventStartTimeEl = document.getElementById('eventStartTime');
const eventEndTimeEl = document.getElementById('eventEndTime');
const delayTimeEl = document.getElementById('delayTime');
const delayLabelEl = document.getElementById('delayLabel');
const delayBoxEl = document.getElementById('delayBox');

const runStatePill = document.getElementById('runStatePill');
const playPauseBtn = document.getElementById('playPauseBtn');
const playPauseIcon = document.getElementById('playPauseIcon');
const playPauseLabel = document.getElementById('playPauseLabel');

function getEventStartSec() {
  return eventStartOverrideSec ?? cues[0]?.startSec ?? DEFAULT_EVENT_START_SEC;
}

function getEventEndSec() {
  if (eventEndOverrideSec !== null) return eventEndOverrideSec;
  const lastCue = cues[cues.length - 1];
  return lastCue ? lastCue.startSec + lastCue.durationSec : null;
}

function renderNextTechnicalDetails(cue) {
  const details = cue
    ? [
      ['Звук', cue.sound],
      ['Видеоконтент', cue.video],
      ['Свет', cue.lighting],
      ['Реквизит', cue.props],
      ['Спецэффекты', cue.specialEffects],
      ['Ответственный', cue.responsible || cue.operator]
    ].filter(([, value]) => String(value || '').trim())
    : [];

  nextTechnicalDetailsEl.replaceChildren(...details.map(([label, value]) => {
    const item = document.createElement('span');
    item.className = 'rounded-lg bg-white/10 px-2 py-1';
    const labelEl = document.createElement('strong');
    labelEl.textContent = `${label}: `;
    item.append(labelEl, document.createTextNode(value));
    return item;
  }));
  nextTechnicalDetailsEl.classList.toggle('hidden', details.length === 0);
}

function updateCueNavigationButtons() {
  previousCueBtn.disabled = currentIndex <= 0;
  nextCueBtn.disabled = currentIndex >= cues.length - 1;
}

// Генерация мягких огоньков боке на фоне карточки
// ===== УТИЛИТЫ И ВИЗУАЛИЗАЦИЯ =====
// Отрисовка интерфейса
function render() {
  updateCueNavigationButtons();
  if (cues.length === 0) {
    loadCueBackground();
    currentTitleEl.textContent = 'НОВОЕ МЕРОПРИЯТИЕ';
    currentStageLabelEl.textContent = 'СЕЙЧАС';
    currentParticipantsEl.textContent = 'Добавьте первый блок в план программы, чтобы начать.';
    currentSoundEl.textContent = 'ПО ПЛАНУ';
    currentVideoEl.textContent = '';
    currentVideoContainerEl.classList.add('hidden');
    currentLightingEl.textContent = '';
    currentLightingContainerEl.classList.add('hidden');
    currentPropsEl.textContent = '';
    currentPropsContainerEl.classList.add('hidden');
    currentSpecialEffectsEl.textContent = '';
    currentSpecialEffectsContainerEl.classList.add('hidden');
    currentResponsibleEl.textContent = '';
    currentResponsibleContainerEl.classList.add('hidden');
    currentRangeTextEl.textContent = 'Расписание пока не задано';
    elapsedDisplayEl.textContent = formatHMS(elapsedSec);
    overtimeDisplayEl.textContent = '00:00';
    overtimeBoxEl.classList.add('opacity-40');
    progressNormalEl.style.width = '0%';
    progressOvertimeEl.style.width = '0%';
    progressTrackEl.classList.remove('is-overtime');
    nextStageLabelEl.textContent = 'ДАЛЕЕ В ПРОГРАММЕ';
    eventStartTimeEl.textContent = formatHMS(getEventStartSec());
    const plannedEndSec = getEventEndSec();
    eventEndTimeEl.textContent = plannedEndSec === null ? '—' : formatHMS(plannedEndSec);
    delayTimeEl.textContent = '00:00';
    delayTimeEl.className = 'text-3xl sm:text-4xl font-bold text-blue-600 dark:text-blue-400 tabular-nums';
    delayLabelEl.textContent = 'ПО ГРАФИКУ';
    delayBoxEl.className = 'bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-5 sm:p-6 flex flex-col justify-center flex-1';
    startTimeLabelEl.textContent = 'Старт —';
    planEndLabelEl.textContent = 'Добавьте первый блок';
    nextStartBadgeEl.textContent = '—';
    nextTitleEl.textContent = 'ПРОГРАММА ПОКА ПУСТА';
    nextSubtitleEl.textContent = 'Нажмите «План программы» и добавьте первый блок';
    renderNextTechnicalDetails(null);
    playPauseLabel.textContent = 'Старт';
    playPauseIcon.innerHTML = '<path d="M8 5v14l11-7z"/>';
    runStatePill.className = 'inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30';
    runStatePill.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span>ПАУЗА';
    return;
  }

  const cue = cues[currentIndex];
  const nextCue = cues[currentIndex + 1];

  const overtimeSec = Math.max(0, elapsedSec - cue.durationSec);
  progressTrackEl.classList.toggle('is-overtime', overtimeSec > 0);
  const totalDelaySec = baseDelaySec + overtimeSec;
  const eventEndSec = getEventEndSec();
  const expectedEndSec = eventEndSec + totalDelaySec;

  const plannedEndOfCue = cue.startSec + cue.durationSec;
  const displayRangeEnd = plannedEndOfCue + overtimeSec;

  // Загрузить фон для текущего номера
  loadCueBackground();

  // Тексты текущей карточки
  currentStageLabelEl.textContent = cue.isPreEvent ? 'ДО НАЧАЛА МЕРОПРИЯТИЯ' : 'СЕЙЧАС';
  currentTitleEl.textContent = cue.title;
  currentParticipantsEl.innerHTML = cue.participants
    .map(p => `<p>${escapeHTML(p)}</p>`)
    .join('');
  currentSoundEl.textContent = cue.sound;
  currentVideoEl.textContent = cue.video || '';
  currentVideoContainerEl.classList.toggle('hidden', !cue.video);
  currentLightingEl.textContent = cue.lighting || '';
  currentLightingContainerEl.classList.toggle('hidden', !cue.lighting);
  currentPropsEl.textContent = cue.props || '';
  currentPropsContainerEl.classList.toggle('hidden', !cue.props);
  currentSpecialEffectsEl.textContent = cue.specialEffects || '';
  currentSpecialEffectsContainerEl.classList.toggle('hidden', !cue.specialEffects);
  const responsible = cue.responsible || cue.operator || '';
  currentResponsibleEl.textContent = responsible;
  currentResponsibleContainerEl.classList.toggle('hidden', !responsible);

  currentRangeTextEl.textContent = `${formatHMS(cue.startSec)}–${formatHMS(displayRangeEnd)} · Хрон ${formatCueDuration(cue)}`;
  elapsedDisplayEl.textContent = formatHMS(elapsedSec);

  // Блок перерасхода
  if (overtimeSec > 0) {
    overtimeDisplayEl.textContent = formatMS(overtimeSec);
    overtimeDisplayEl.className = 'text-2xl sm:text-3xl font-bold leading-tight tabular-nums text-rose-200';
    overtimeBoxEl.classList.remove('opacity-40');
  } else {
    overtimeDisplayEl.textContent = '00:00';
    overtimeDisplayEl.className = 'text-2xl sm:text-3xl font-bold leading-tight tabular-nums text-blue-200/70';
    overtimeBoxEl.classList.add('opacity-40');
  }

  // Прогресс-бар
  const totalBarSec = Math.max(cue.durationSec, elapsedSec, 1);
  const normalPct = Math.min(cue.durationSec, elapsedSec) / totalBarSec * 100;
  const overtimePct = overtimeSec > 0 ? (overtimeSec / totalBarSec) * 100 : 0;

  progressNormalEl.style.width = overtimeSec > 0 ? '100%' : `${normalPct}%`;
  progressOvertimeEl.style.width = overtimeSec > 0 ? '0%' : `${overtimePct}%`;

  // Информация о мероприятии
  const eventStartSec = getEventStartSec();
  
  eventStartTimeEl.textContent = formatHMS(eventStartSec);
  eventEndTimeEl.textContent = formatHMS(eventEndSec);
  
  // Статус: красный = задержка (+), зеленый = опережение (-)
  const plannedEventEndSec = eventEndSec;
  const actualEventEndSec = plannedEventEndSec + totalDelaySec;
  const delayDifference = actualEventEndSec - plannedEventEndSec;
  
  if (delayDifference > 0) {
    // Задержка (красный с плюсом - время увеличилось)
    delayTimeEl.textContent = `+${formatMS(delayDifference)}`;
    delayTimeEl.className = 'text-3xl sm:text-4xl font-bold text-red-600 dark:text-red-400 tabular-nums';
    delayLabelEl.textContent = 'ЗАДЕРЖКА';
    delayLabelEl.className = 'text-sm sm:text-base font-semibold uppercase tracking-wider text-red-700 dark:text-red-300';
    delayBoxEl.classList.remove('bg-white', 'bg-green-100/50', 'dark:bg-slate-800', 'dark:bg-green-900/40');
    delayBoxEl.classList.add('bg-red-100/70', 'dark:bg-red-900/30');
  } else if (delayDifference < 0) {
    // Опережение (изумрудный/зеленый с минусом - время выигрыша)
    delayTimeEl.textContent = `−${formatMS(Math.abs(delayDifference))}`;
    delayTimeEl.className = 'text-3xl sm:text-4xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums';
    delayLabelEl.textContent = 'ОПЕРЕЖЕНИЕ';
    delayLabelEl.className = 'text-sm sm:text-base font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300';
    delayBoxEl.classList.remove('bg-white', 'bg-red-100/70', 'dark:bg-slate-800', 'dark:bg-red-900/30');
    delayBoxEl.classList.add('bg-green-100/50', 'dark:bg-green-900/40');
  } else {
    // По расписанию (синий)
    delayTimeEl.textContent = '00:00';
    delayTimeEl.className = 'text-3xl sm:text-4xl font-bold text-blue-600 dark:text-blue-400 tabular-nums';
    delayLabelEl.textContent = 'ПО ГРАФИКУ';
    delayLabelEl.className = 'text-sm sm:text-base font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-300';
    delayBoxEl.classList.remove('bg-red-100/70', 'dark:bg-red-900/30', 'bg-green-100/50', 'dark:bg-green-900/40');
    delayBoxEl.classList.add('bg-white', 'dark:bg-slate-800');
  }


  startTimeLabelEl.textContent = `Старт ${formatHMS(cue.startSec)}`;
  planEndLabelEl.textContent = `По хрону до ${formatHMS(plannedEndOfCue)}`;

  // Карточка следующего блока
  if (nextCue) {
    nextStageLabelEl.textContent = nextCue.isPreEvent ? 'ДО НАЧАЛА МЕРОПРИЯТИЯ' : 'ДАЛЕЕ В ПРОГРАММЕ';
    nextStartBadgeEl.textContent = formatHMS(nextCue.startSec);
    nextTitleEl.textContent = nextCue.title;
    nextSubtitleEl.textContent = nextCue.participants.join(' · ');
    renderNextTechnicalDetails(nextCue);
  } else {
    nextStageLabelEl.textContent = 'ДАЛЕЕ В ПРОГРАММЕ';
    nextStartBadgeEl.textContent = formatHMS(expectedEndSec);
    nextTitleEl.textContent = 'ФИНАЛ ПРОГРАММЫ';
    nextSubtitleEl.textContent = 'Закрытие концерта · Поклон артистов';
    renderNextTechnicalDetails(null);
  }

  // Индикатор работы таймера
  if (isRunning) {
    playPauseLabel.textContent = 'Пауза';
    playPauseIcon.innerHTML = '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>';
    runStatePill.className = 'inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/30';
    runStatePill.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>В ЭФИРЕ';
  } else {
    playPauseLabel.textContent = 'Старт';
    playPauseIcon.innerHTML = '<path d="M8 5v14l11-7z"/>';
    runStatePill.className = 'inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30';
    runStatePill.innerHTML = '<span class="w-1.5 h-1.5 rounded-full bg-amber-400"></span>ПАУЗА';
  }
}

// Автоматическая проверка соединения
function updateConnectionStatus() {
  if (navigator.onLine) {
    statusBanner.className = 'w-full rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 select-none transition-all duration-300 shadow-sm border bg-emerald-50 border-emerald-200 text-emerald-900';
    statusDot.className = 'w-2.5 h-2.5 rounded-full bg-emerald-500';
    statusText.textContent = 'Связь установлена. Данные обновляются в реальном времени.';
    statusBadge.className = 'text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-200/70 text-emerald-900 shrink-0';
    statusBadge.textContent = 'ОНЛАЙН';
    isOnline = true;
  } else {
    statusBanner.className = 'w-full rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 select-none transition-all duration-300 shadow-sm border bg-amber-100/95 border-amber-300/80 text-amber-900';
    statusDot.className = 'w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse';
    statusText.textContent = 'Нет соединения. Приложение работает в офлайн режиме.';
    statusBadge.className = 'text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-200/80 text-amber-900 shrink-0';
    statusBadge.textContent = 'ОФЛАЙН';
    isOnline = false;
  }
}

// Слушатели событий для изменения статуса сети
window.addEventListener('online', updateConnectionStatus);
window.addEventListener('offline', updateConnectionStatus);

// Первоначальная проверка при загрузке
updateConnectionStatus();

// Управление таймером
playPauseBtn.addEventListener('click', () => {
  if (cues.length === 0) {
    openPlanModal();
    document.getElementById('newCueTitle').focus();
    return;
  }
  isRunning = !isRunning;
  render();
});

document.getElementById('plus10Btn').addEventListener('click', () => {
  elapsedSec += 10;
  render();
});

document.getElementById('minus10Btn').addEventListener('click', () => {
  elapsedSec = Math.max(0, elapsedSec - 10);
  render();
});

document.getElementById('resetTimerBtn').addEventListener('click', () => {
  elapsedSec = 0;
  render();
});

function goToPreviousCue() {
  if (currentIndex <= 0) return;
  currentIndex -= 1;
  elapsedSec = 0;
  render();
}

function goToNextCue() {
  if (currentIndex >= cues.length - 1) return;
  const currentCue = cues[currentIndex];
  const diff = elapsedSec - currentCue.durationSec;
  baseDelaySec += diff;
  currentIndex += 1;
  elapsedSec = 0;
  render();
}

previousCueBtn.addEventListener('click', goToPreviousCue);
nextCueBtn.addEventListener('click', goToNextCue);

// Кнопка "К текущему"
document.getElementById('goCurrentBtn').addEventListener('click', () => {
  closePlanModal();
  render();
});

// Модальное окно "План программы"
const planModal = document.getElementById('planModal');
const cueListContainer = document.getElementById('cueListContainer');
const readinessSummaryMainEl = document.getElementById('readinessSummaryMain');
readinessSummaryMainEl.addEventListener('click', openPlanModal);

function updateEventScheduleInputs() {
  eventStartInput.value = formatHMS(getEventStartSec());
  const plannedEndSec = getEventEndSec();
  eventEndInput.value = plannedEndSec === null ? '' : formatHMS(plannedEndSec);
}

function getCueReadinessItems(cue) {
  return [
    { key: 'sound', label: 'Звук' },
    ...(cue.video ? [{ key: 'video', label: 'Видео' }] : []),
    ...(cue.lighting ? [{ key: 'lighting', label: 'Свет' }] : []),
    ...(cue.props ? [{ key: 'props', label: 'Реквизит' }] : []),
    ...(cue.specialEffects ? [{ key: 'specialEffects', label: 'Спецэффекты' }] : [])
  ];
}

function renderReadinessSummary() {
  const summaryEl = document.getElementById('readinessSummary');
  let totalItems = 0;
  let readyItems = 0;
  let pendingCues = 0;

  cues.forEach(cue => {
    const items = getCueReadinessItems(cue);
    const readyCount = items.filter(item => cue.readiness?.[item.key]).length;
    totalItems += items.length;
    readyItems += readyCount;
    if (readyCount < items.length) pendingCues += 1;
  });

  const summary = cues.length === 0
    ? 'Техническая готовность: нет блоков'
    : `Технические пункты: ${readyItems}/${totalItems} · ${pendingCues === 0 ? 'все блоки готовы' : `не готовы блоки: ${pendingCues}`}`;
  const isReady = pendingCues === 0 && cues.length > 0;

  summaryEl.textContent = summary;
  summaryEl.classList.toggle('text-amber-700', !isReady);
  summaryEl.classList.toggle('text-emerald-700', isReady);
  readinessSummaryMainEl.textContent = summary;
  readinessSummaryMainEl.className = `mt-3 rounded-lg px-3 py-2 text-left text-sm font-semibold transition ${
    isReady
      ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
      : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
  }`;
}

function renderCueList() {
  cueListContainer.innerHTML = cues.map((cue, idx) => {
    const isActive = idx === currentIndex;
    const readinessItems = getCueReadinessItems(cue);
    const readyCount = readinessItems.filter(item => cue.readiness?.[item.key]).length;
    const isReady = readyCount === readinessItems.length;
    const readinessControls = readinessItems.map(item => {
      const checked = Boolean(cue.readiness?.[item.key]);
      return `
        <label class="inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-semibold cursor-pointer ${
          checked
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
            : 'border-amber-200 bg-amber-50 text-amber-800'
        }">
          <input
            type="checkbox"
            class="readiness-checkbox accent-emerald-600"
            data-readiness-idx="${idx}"
            data-readiness-key="${item.key}"
            aria-label="${escapeHTML(item.label)} — готово"
            ${checked ? 'checked' : ''}
          />
          <span>${item.label}</span>
        </label>
      `;
    }).join('');
    return `
      <div
        data-idx="${idx}"
        class="cue-item p-3.5 rounded-xl border transition cursor-pointer flex items-center justify-between gap-3 ${
          isReady
            ? isActive
              ? 'bg-blue-50 border-blue-400 shadow-xs'
              : 'bg-white border-slate-200 hover:bg-slate-50'
            : 'bg-amber-50 border-amber-300'
        }"
      >
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2 mb-0.5 flex-wrap">
            <span class="text-xs font-bold tabular-nums px-2 py-0.5 rounded-md ${
              isActive ? 'bg-[#0b2566] text-white' : 'bg-slate-100 text-slate-700'
            }">${formatHMS(cue.startSec)}</span>
            <span class="text-xs font-medium text-slate-500 tabular-nums">Хрон ${formatCueDuration(cue)}</span>
            ${cue.isPreEvent ? '<span class="text-[10px] font-bold uppercase text-indigo-700 bg-indigo-100 px-1.5 py-0.5 rounded">ДО НАЧАЛА</span>' : ''}
            ${isActive ? '<span class="text-[11px] font-bold text-blue-700 uppercase">СЕЙЧАС</span>' : ''}
          </div>
          <div class="font-bold text-sm text-slate-900 truncate">${escapeHTML(cue.title)}</div>
          <div class="text-xs text-slate-500 truncate">${escapeHTML(cue.participants.join(' · '))}</div>
          <div class="mt-2 flex flex-wrap items-center gap-1.5" role="group" aria-label="Готовность технических служб">
            ${readinessControls}
            <span class="text-[10px] font-bold uppercase ${isReady ? 'text-emerald-700' : 'text-amber-700'}">
              ${isReady ? 'ГОТОВ' : `ГОТОВО ${readyCount}/${readinessItems.length}`}
            </span>
          </div>
        </div>
        <div class="flex gap-2 cue-actions">
          <button class="edit-cue-btn" onclick="editCue(${idx})">Редакт</button>
          <button class="copy-cue-btn" onclick="copyCueInfo(${idx})">Копир</button>
          <button class="delete-cue-btn" onclick="deleteCue(${idx})">Удалить</button>
          <span class="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 shrink-0 cursor-pointer transition hover:bg-slate-200" onclick="goToCue(${idx})">
            Перейти
          </span>
        </div>
      </div>
    `;
  }).join('');

  document.querySelectorAll('.cue-item').forEach(el => {
    const mainEl = el.querySelector('[onclick*="goToCue"]') || el;
    mainEl.addEventListener('click', () => {
      const idx = Number(el.dataset.idx);
      currentIndex = idx;
      elapsedSec = 0;
      closePlanModal();
      render();
    });
  });
  document.querySelectorAll('.readiness-checkbox').forEach(input => {
    input.addEventListener('change', () => {
      const cue = cues[Number(input.dataset.readinessIdx)];
      if (!cue) return;
      cue.readiness = {
        ...(cue.readiness || {}),
        [input.dataset.readinessKey]: input.checked
      };
      renderCueList();
      render();
    });
  });
  renderReadinessSummary();
  updateEventScheduleInputs();
}

function openPlanModal() {
  updateEventTitleInput();
  renderCueList();
  planModal.classList.remove('hidden');
}

function closePlanModal() {
  planModal.classList.add('hidden');
}

const durationModeEl = document.getElementById('newCueDurationMode');
const durationValuesEl = document.getElementById('newCueDurationValues');
const durationHoursFieldEl = document.getElementById('newCueDurationHoursField');
const durationHoursEl = document.getElementById('newCueDurationHours');
const durationMinutesEl = document.getElementById('newCueDurationMinutes');
const durationSecondsEl = document.getElementById('newCueDurationSeconds');
const durationPreviewEl = document.getElementById('newCueDurationDisplay');
const durationValueEl = document.getElementById('newCueDuration');
let previousDurationMode = durationModeEl.value;

function syncNewCueDurationPicker() {
  const usesHours = durationModeEl.value === 'hours';
  durationHoursFieldEl.classList.toggle('hidden', !usesHours);
  durationValuesEl.classList.toggle('grid-cols-3', usesHours);
  durationValuesEl.classList.toggle('grid-cols-2', !usesHours);
  durationHoursEl.max = '99';
  durationMinutesEl.max = usesHours ? '59' : '5999';
  durationSecondsEl.max = '59';
  const readPart = (input, max) => {
    const parsed = Number.parseInt(input.value, 10);
    if (!Number.isFinite(parsed)) return 0;
    const clamped = Math.min(max, Math.max(0, parsed));
    if (input.value !== String(clamped)) input.value = String(clamped);
    return clamped;
  };

  const hours = usesHours ? readPart(durationHoursEl, 99) : 0;
  const minutes = readPart(durationMinutesEl, usesHours ? 59 : 5999);
  const seconds = readPart(durationSecondsEl, 59);
  const pad = value => String(value).padStart(2, '0');
  const formatted = usesHours
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;

  durationValueEl.value = formatted;
  durationPreviewEl.textContent = formatted;
}

durationModeEl.addEventListener('change', () => {
  const usesHours = durationModeEl.value === 'hours';
  if (usesHours && previousDurationMode === 'minutes') {
    const totalMinutes = Math.max(0, Number.parseInt(durationMinutesEl.value, 10) || 0);
    durationHoursEl.value = String(Math.floor(totalMinutes / 60));
    durationMinutesEl.value = String(totalMinutes % 60);
  } else if (!usesHours && previousDurationMode === 'hours') {
    const hours = Math.max(0, Number.parseInt(durationHoursEl.value, 10) || 0);
    const minutes = Math.max(0, Number.parseInt(durationMinutesEl.value, 10) || 0);
    durationMinutesEl.value = String(hours * 60 + minutes);
    durationHoursEl.value = '0';
  }
  previousDurationMode = durationModeEl.value;
  syncNewCueDurationPicker();
});
[durationHoursEl, durationMinutesEl, durationSecondsEl].forEach(input =>
  input.addEventListener('input', syncNewCueDurationPicker)
);
syncNewCueDurationPicker();

// Обработчик редактирования названия мероприятия в модальном окне
if (eventTitleInput) {
  eventTitleInput.addEventListener('change', (e) => {
    const newTitle = e.target.value.trim().toUpperCase();
    if (newTitle) {
      eventTitle = newTitle;
      eventTitleEl.textContent = eventTitle;
      localStorage.setItem('eventTitle', eventTitle);
    }
  });
}

eventStartInput.addEventListener('change', () => {
  const newStartSec = parseImportTime(eventStartInput.value, 'clock');
  if (newStartSec === null) {
    eventStartOverrideSec = null;
  } else {
    const shiftSec = newStartSec - getEventStartSec();
    if (shiftSec !== 0) {
      cues.forEach(cue => {
        cue.startSec += shiftSec;
      });
    }
    eventStartOverrideSec = newStartSec;
  }
  renderCueList();
  render();
});

eventEndInput.addEventListener('change', () => {
  eventEndOverrideSec = eventEndInput.value
    ? parseImportTime(eventEndInput.value, 'clock')
    : null;
  render();
});

document.getElementById('openPlanBtn').addEventListener('click', openPlanModal);
document.getElementById('closePlanBtn').addEventListener('click', closePlanModal);
document.getElementById('planBackdrop').addEventListener('click', closePlanModal);

document.getElementById('newEventBtn').addEventListener('click', () => {
  if (!confirm('Создать новое мероприятие? Текущая программа будет очищена.')) return;

  cues.forEach(({ id }) => {
    localStorage.removeItem(`cueBackground_${id}`);
    localStorage.removeItem(`cuePreset_${id}`);
  });
  cues = [];
  eventTitle = 'НОВОЕ МЕРОПРИЯТИЕ';
  eventTitleEl.textContent = eventTitle;
  eventTitleInput.value = eventTitle;
  localStorage.setItem('eventTitle', eventTitle);
  currentIndex = 0;
  elapsedSec = 0;
  baseDelaySec = 0;
  eventStartOverrideSec = null;
  eventEndOverrideSec = null;
  isRunning = false;

  document.getElementById('addCueForm').reset();
  previousDurationMode = durationModeEl.value;
  syncNewCueDurationPicker();
  renderCueList();
  render();
  openPlanModal();
  document.getElementById('newCueTitle').focus();
});

// Добавление нового номера
document.getElementById('addCueForm').addEventListener('submit', e => {
  e.preventDefault();
  const title = document.getElementById('newCueTitle').value.trim();
  if (!title) return;
  syncNewCueDurationPicker();
  const participants = document.getElementById('newCueParticipants').value.trim() || 'Участники уточняются';
  const durationStr = document.getElementById('newCueDuration').value.trim() || '04:00';
  const durationFormat = durationModeEl.value;
  const sound = document.getElementById('newCueSound').value.trim() || 'ПО ПЛАНУ';
  const video = document.getElementById('newCueVideo').value.trim();
  const lighting = document.getElementById('newCueLighting').value.trim();
  const props = document.getElementById('newCueProps').value.trim();
  const specialEffects = document.getElementById('newCueSpecialEffects').value.trim();
  const responsible = document.getElementById('newCueResponsible').value.trim();
  const isPreEvent = document.getElementById('newCuePreEvent').checked;

  const durationSec = Math.max(10, parseTimeToSeconds(durationStr));
  let cueIndex = cues.length;
  let nextStartSec;

  if (isPreEvent) {
    const officialStartSec = getEventStartSec();
    eventStartOverrideSec ??= officialStartSec;
    const preEventCues = cues.filter(cue => cue.isPreEvent);
    nextStartSec = officialStartSec - durationSec;
    preEventCues.forEach(cue => { cue.startSec -= durationSec; });
    cueIndex = cues.findIndex(cue => !cue.isPreEvent);
    if (cueIndex < 0) cueIndex = cues.length;
    if (currentIndex >= cueIndex && cues.length > 0) currentIndex += 1;
  } else {
    const lastCue = cues[cues.length - 1];
    nextStartSec = lastCue ? lastCue.startSec + lastCue.durationSec : getEventStartSec();
  }

  cues.splice(cueIndex, 0, {
    id: Date.now(),
    title,
    participants: [participants],
    sound: sound.toUpperCase(),
    video,
    lighting,
    props,
    specialEffects,
    responsible,
    startSec: nextStartSec,
    durationSec,
    durationFormat,
    ...(isPreEvent ? { isPreEvent: true } : {})
  });

  if (cues.length === 1) {
    currentIndex = 0;
    elapsedSec = 0;
  }
  e.target.reset();
  previousDurationMode = durationModeEl.value;
  syncNewCueDurationPicker();
  renderCueList();
  render();
});

// ===== НОВЫЕ ФУНКЦИИ =====

// 1. Редактирование номера
function editCue(idx) {
  const cue = cues[idx];
  const newTitle = prompt('Название номера:', cue.title);
  if (newTitle === null) return;
  
  const newDuration = prompt('Длительность (ММ:СС или ЧЧ:ММ:СС):', formatCueDuration(cue));
  if (newDuration === null) return;
  
  const newParticipants = prompt('Участники:', cue.participants[0]);
  if (newParticipants === null) return;
  
  const newSound = prompt('Звук:', cue.sound);
  if (newSound === null) return;

  const newVideo = prompt('Видеоконтент:', cue.video || '');
  if (newVideo === null) return;

  const newLighting = prompt('Свет:', cue.lighting || '');
  if (newLighting === null) return;

  const newProps = prompt('Реквизит / сценография:', cue.props || '');
  if (newProps === null) return;

  const newSpecialEffects = prompt('Спецэффекты:', cue.specialEffects || '');
  if (newSpecialEffects === null) return;

  const newResponsible = prompt('Ответственный:', cue.responsible || cue.operator || '');
  if (newResponsible === null) return;
  
  const readiness = { ...(cue.readiness || {}) };
  if (cue.sound !== newSound.toUpperCase()) readiness.sound = false;
  if ((cue.video || '') !== newVideo) readiness.video = false;
  if ((cue.lighting || '') !== newLighting) readiness.lighting = false;
  if ((cue.props || '') !== newProps) readiness.props = false;
  if ((cue.specialEffects || '') !== newSpecialEffects) readiness.specialEffects = false;

  cues[idx].title = newTitle;
  cues[idx].durationSec = Math.max(10, parseTimeToSeconds(newDuration));
  cues[idx].durationFormat = newDuration.trim().split(':').length === 3 ? 'hours' : 'minutes';
  cues[idx].participants = [newParticipants];
  cues[idx].sound = newSound.toUpperCase();
  cues[idx].video = newVideo;
  cues[idx].lighting = newLighting;
  cues[idx].props = newProps;
  cues[idx].specialEffects = newSpecialEffects;
  cues[idx].responsible = newResponsible;
  cues[idx].readiness = readiness;
  
  renderCueList();
  render();
}

// 2. Удаление номера
function deleteCue(idx) {
  if (!confirm(`Удалить номер "${cues[idx].title}"?`)) return;
  
  cues.splice(idx, 1);
  if (currentIndex >= cues.length) {
    currentIndex = Math.max(0, cues.length - 1);
  }
  
  renderCueList();
  render();
}

// 3. Копирование информации о номере
function copyCueInfo(idx) {
  const cue = cues[idx];
  const info = [
    `${formatHMS(cue.startSec)} · ${cue.title}`,
    cue.participants.join(' · '),
    `Хрон: ${formatCueDuration(cue)}`,
    `Звук: ${cue.sound}`,
    ...(cue.video ? [`Видеоконтент: ${cue.video}`] : []),
    ...(cue.lighting ? [`Свет: ${cue.lighting}`] : []),
    ...(cue.props ? [`Реквизит / сценография: ${cue.props}`] : []),
    ...(cue.specialEffects ? [`Спецэффекты: ${cue.specialEffects}`] : []),
    ...(cue.responsible || cue.operator ? [`Ответственный: ${cue.responsible || cue.operator}`] : [])
  ].join('\n');
  
  navigator.clipboard.writeText(info).then(() => {
    alert('Информация скопирована в буфер обмена! 📋');
  });
}

// 4. Переход к номеру
function goToCue(idx) {
  currentIndex = idx;
  elapsedSec = 0;
  closePlanModal();
  render();
}

// 5. Экспорт программы
function exportProgram() {
  const data = {
    timestamp: new Date().toISOString(),
    eventTitle: eventTitle,
    cues: cues,
    baseDelay: baseDelaySec,
    eventStartSec: getEventStartSec(),
    eventEndSec: getEventEndSec()
  };
  
  const dataStr = JSON.stringify(data, null, 2);
  const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
  
  const exportFileDefaultName = `oz_production_${new Date().toISOString().split('T')[0]}.json`;
  
  const linkElement = document.createElement('a');
  linkElement.setAttribute('href', dataUri);
  linkElement.setAttribute('download', exportFileDefaultName);
  linkElement.click();
}

function setupExport() {
  const exportBtn = document.getElementById('exportBtn');
  exportBtn.addEventListener('click', exportProgram);
}

const importFields = [
  { key: 'title', label: 'Название блока', aliases: ['НАЗВАНИЕ', 'ДЕЙСТВИЕ', 'НОМЕР', 'БЛОК', 'ПУНКТ', 'TITLE', 'NAME', 'ACTION', 'CUE'] },
  { key: 'start', label: 'Начало', aliases: ['СТАРТ', 'НАЧАЛО', 'ВРЕМЯ', 'START', 'BEGIN', 'TIME'] },
  { key: 'duration', label: 'Хронометраж', aliases: ['ХРОН', 'ХРОНОМЕТРАЖ', 'ДЛИТЕЛЬНОСТЬ', 'DURATION', 'LENGTH'] },
  { key: 'finish', label: 'Финиш', aliases: ['ФИНИШ', 'ОКОНЧАНИЕ', 'КОНЕЦ', 'FINISH', 'END'] },
  { key: 'description', label: 'Описание', aliases: ['ОПИСАНИЕ', 'УЧАСТНИКИ', 'DESCRIPTION', 'PARTICIPANTS'] },
  { key: 'screen', label: 'Видеоконтент', aliases: ['ЭКРАН', 'ВИДЕО', 'ВИДЕОКОНТЕНТ', 'SCREEN', 'VIDEO'] },
  { key: 'sound', label: 'Звук', aliases: ['ЗВУК', 'АУДИО', 'SOUND', 'AUDIO'] },
  { key: 'lighting', label: 'Свет', aliases: ['СВЕТ', 'ОСВЕЩЕНИЕ', 'LIGHT', 'LIGHTING'] },
  { key: 'props', label: 'Реквизит / сценография', aliases: ['РЕКВИЗИТ', 'СЦЕНОГРАФИЯ', 'PROPS', 'STAGE'] },
  { key: 'specialEffects', label: 'Спецэффекты', aliases: ['СПЕЦЭФФЕКТЫ', 'СПЕЦЭФФЕКТ', 'SPECIALEFFECTS', 'SPECIALFX'] },
  { key: 'responsible', label: 'Ответственный', aliases: ['ОТВЕТСТВЕННЫЙ', 'ОПЕРАТОР', 'RESPONSIBLE', 'OPERATOR', 'TECHNICIAN'] },
  { key: 'preEvent', label: 'До начала мероприятия', aliases: ['ДО НАЧАЛА МЕРОПРИЯТИЯ', 'ДО НАЧАЛА', 'ПРЕДМЕРОПРИЯТИЕ', 'PREEVENT', 'ISPREEVENT'] },
  { key: 'notes', label: 'Примечания', aliases: ['ПРИМЕЧАНИЕ', 'ПРИМЕЧАНИЯ', 'ЗАМЕТКИ', 'NOTES', 'NOTE', 'КОММЕНТАРИЙ', 'COMMENT'] }
];

let pendingImportDraft = null;

function normalizeImportHeader(value) {
  return String(value || '').trim().toUpperCase().replace(/[^А-ЯA-Z0-9]/g, '');
}

function parseImportTime(value, kind = 'clock') {
  if (value instanceof Date) {
    return value.getHours() * 3600 + value.getMinutes() * 60 + value.getSeconds();
  }
  if (typeof value === 'number') {
    return value >= 0 && value < 1 ? Math.round(value * 86400) : Math.round(value);
  }
  const text = String(value || '').trim();
  if (!/^\d{1,3}:\d{1,2}(?::\d{1,2})?$/.test(text)) return null;
  const parts = text.split(':').map(Number);
  if (parts.length === 2 && kind === 'clock') return parts[0] * 3600 + parts[1] * 60;
  return parseTimeToSeconds(text);
}

function parseDelimitedLine(line, delimiter) {
  const fields = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"' && line[i + 1] === '"' && quoted) {
      field += '"';
      i++;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      fields.push(field.trim());
      field = '';
    } else {
      field += char;
    }
  }
  fields.push(field.trim());
  return fields;
}

function parseTextMatrix(text) {
  const lines = String(text || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (lines.length === 0) return [];

  const delimiters = ['\t', '|', ';', ','];
  const delimiter = delimiters
    .map(value => ({ value, count: lines.filter(line => line.includes(value)).length }))
    .filter(candidate => candidate.count >= Math.min(2, lines.length))
    .sort((a, b) => b.count - a.count)[0]?.value;
  if (delimiter) return lines.map(line => parseDelimitedLine(line, delimiter));

  const parsedTimeLines = lines.map(line => {
    const matches = [...line.matchAll(/\b\d{1,3}:\d{1,2}(?::\d{1,2})?\b/g)];
    if (matches.length === 0) return null;
    const times = matches.map(match => match[0]);
    const remainder = line.slice(matches[matches.length - 1].index + matches[matches.length - 1][0].length).replace(/^[\s|·—–-]+/, '').trim();
    const before = line.slice(0, matches[0].index).trim();
    return { times, title: [before, remainder].filter(Boolean).join(' ') };
  });
  const maxTimes = Math.max(...parsedTimeLines.filter(Boolean).map(row => row.times.length), 0);
  const timeLineCount = parsedTimeLines.filter(row => row && row.times.length === maxTimes).length;
  if (maxTimes > 0 && timeLineCount >= Math.ceil(lines.length * 0.6)) {
    const headers = maxTimes >= 3
      ? ['СТАРТ', 'ХРОН', 'ФИНИШ', 'ДЕЙСТВИЕ']
      : maxTimes === 2 ? ['СТАРТ', 'ФИНИШ', 'ДЕЙСТВИЕ'] : ['СТАРТ', 'ДЕЙСТВИЕ'];
    return [headers, ...parsedTimeLines.filter(Boolean).map(row => [...row.times, row.title])];
  }
  return lines.map(line => [line]);
}

function makeImportDraft(matrix, { sourceName, eventTitle = '', sheetName = '' }) {
  const rows = matrix
    .map(row => Array.isArray(row) ? row.map(value => value ?? '') : [row])
    .filter(row => row.some(value => String(value).trim()));
  if (rows.length === 0) return null;

  let headerIndex = -1;
  let bestHeaderScore = 0;
  rows.forEach((row, index) => {
    const names = row.map(normalizeImportHeader);
    const score = importFields.filter(field => names.some(name => field.aliases.includes(name))).length;
    if (score > bestHeaderScore) {
      bestHeaderScore = score;
      headerIndex = index;
    }
  });
  if (bestHeaderScore < 2) headerIndex = rows[0].length > 1 ? 0 : -1;

  const headerValues = headerIndex >= 0 ? rows[headerIndex] : ['Текст'];
  const rawHeaderValues = [...headerValues];
  const headers = headerValues.map((value, index) => {
    const label = String(value || '').trim();
    return label || `Колонка ${index + 1}`;
  });
  const sourceRows = headerIndex >= 0 ? rows.slice(headerIndex + 1) : rows;
  const populatedRows = sourceRows.filter(row => row.some(value => String(value).trim()));
  if (populatedRows.length === 0) return null;

  const mappings = {};
  importFields.forEach(field => {
    mappings[field.key] = headers.findIndex(header => field.aliases.includes(normalizeImportHeader(header)));
  });
  if (mappings.notes < 0) {
    mappings.notes = rawHeaderValues.findIndex((header, index) =>
      index > 0 && !String(header || '').trim() && populatedRows.some(row => String(row[index] || '').trim())
    );
  }

  const timeColumns = headers
    .map((_, index) => ({
      index,
      count: populatedRows.filter(row => parseImportTime(row[index]) !== null).length
    }))
    .filter(column => column.count >= Math.max(1, Math.ceil(populatedRows.length * 0.6)))
    .map(column => column.index);
  if (mappings.start < 0 && timeColumns.length) mappings.start = timeColumns[0];
  if (mappings.duration < 0 && timeColumns.length > 1) mappings.duration = timeColumns[1];
  if (mappings.finish < 0 && timeColumns.length > 2) mappings.finish = timeColumns[2];
  if (mappings.title < 0) {
    mappings.title = headers.findIndex((_, index) => !timeColumns.includes(index) &&
      populatedRows.some(row => String(row[index] || '').trim()));
  }
  if (mappings.title < 0) mappings.title = 0;

  const preamble = headerIndex > 0
    ? rows.slice(0, headerIndex).flat().map(value => String(value || '').trim())
      .find(value => value && !/^\d+$/.test(value) && normalizeImportHeader(value) !== 'INDEX' &&
        !normalizeImportHeader(value).startsWith('UNNAMED'))
    : '';
  const filenameTitle = sourceName.replace(/\.[^.]+$/, '');

  return {
    sourceName,
    sheetName,
    headers,
    rows: populatedRows,
    mappings,
    eventTitle: eventTitle || (preamble ? preamble.split(/\r?\n/)[0].trim() : filenameTitle),
    confidence: bestHeaderScore
  };
}

function parsePdfPageText(page, textContent) {
  const lines = [];
  textContent.items.filter(item => item.str && item.str.trim()).forEach(item => {
    const x = item.transform[4];
    const y = item.transform[5];
    let line = lines.find(candidate => Math.abs(candidate.y - y) < 3);
    if (!line) {
      line = { y, items: [] };
      lines.push(line);
    }
    line.items.push({ x, width: item.width || 0, text: item.str.trim() });
  });
  return lines
    .sort((a, b) => b.y - a.y)
    .map(line => {
      const items = line.items.sort((a, b) => a.x - b.x);
      return items.reduce((result, item, index) => {
        if (index === 0) return item.text;
        const previous = items[index - 1];
        const gap = item.x - (previous.x + previous.width);
        return `${result}${gap > 24 ? '\t' : ' '}${item.text}`;
      }, '');
    })
    .join('\n');
}

async function recognizeImage(image) {
  if (!window.Tesseract) {
    throw new Error('OCR-модуль не загрузился. Проверьте подключение к интернету и обновите страницу.');
  }
  const result = await Tesseract.recognize(image, 'rus+eng');
  return result.data.text;
}

async function readImportFile(file) {
  const extension = file.name.split('.').pop().toLowerCase();
  const sourceName = file.name;

  if (extension === 'doc') {
    throw new Error('Формат .doc не поддерживается браузером. Сохраните документ как .docx или .txt.');
  }

  if (extension === 'json') {
    const content = JSON.parse(await file.text());
    if (Array.isArray(content.cues)) {
      const rows = content.cues.map(cue => [
        cue.title || cue.name || '',
        cue.startSec == null ? '' : formatHMS(cue.startSec),
        cue.durationSec == null ? '' : formatCueDuration(cue),
        Array.isArray(cue.participants) ? cue.participants.join(' · ') : cue.participants || '',
        cue.sound || cue.soundComment || '',
        cue.video || '',
        cue.lighting || '',
        cue.props || '',
        cue.specialEffects || '',
        cue.responsible || cue.operator || '',
        cue.isPreEvent ? 'Да' : ''
      ]);
      const draft = makeImportDraft(
        [['Название', 'Старт', 'Хронометраж', 'Описание', 'Звук', 'Видеоконтент', 'Свет', 'Реквизит', 'Спецэффекты', 'Ответственный', 'До начала мероприятия'], ...rows],
        { sourceName, eventTitle: content.eventTitle || '' }
      );
      if (draft) {
        draft.eventStartSec = Number.isFinite(content.eventStartSec) ? content.eventStartSec : null;
        draft.eventEndSec = Number.isFinite(content.eventEndSec) ? content.eventEndSec : null;
        draft.readinessByTitle = Object.create(null);
        content.cues.forEach(cue => {
          const title = String(cue.title || cue.name || '').trim();
          if (!title) return;
          (draft.readinessByTitle[title] ||= []).push(cue.readiness || null);
        });
      }
      return draft;
    }
    if (Array.isArray(content)) {
      const headers = [...new Set(content.flatMap(row => row && typeof row === 'object' ? Object.keys(row) : []))];
      return makeImportDraft([headers, ...content.map(row => headers.map(header => row[header] ?? ''))], { sourceName });
    }
    throw new Error('В JSON не найден массив блоков программы.');
  }

  if (['xlsx', 'xls', 'csv'].includes(extension)) {
    if (!window.XLSX) throw new Error('Библиотека Excel не загрузилась. Проверьте интернет и обновите страницу.');
    const workbook = extension === 'csv'
      ? XLSX.read(await file.text(), { type: 'string', cellDates: true })
      : XLSX.read(await file.arrayBuffer(), { cellDates: true });
    const drafts = workbook.SheetNames
      .map(name => makeImportDraft(XLSX.utils.sheet_to_json(workbook.Sheets[name], { header: 1, defval: '', raw: false }), {
        sourceName,
        sheetName: name
      }))
      .filter(Boolean)
      .sort((a, b) => b.confidence - a.confidence || b.rows.length - a.rows.length);
    if (!drafts.length) throw new Error('Не удалось найти строки с данными в книге.');
    return drafts[0];
  }

  if (extension === 'docx') {
    if (!window.mammoth) throw new Error('Модуль Word не загрузился. Проверьте подключение к интернету.');
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.convertToHtml({ arrayBuffer });
    const parsed = new DOMParser().parseFromString(result.value, 'text/html');
    const tables = [...parsed.querySelectorAll('table')];
    const table = tables.sort((a, b) => b.rows.length - a.rows.length)[0];
    if (table && table.rows.length > 1) {
      const matrix = [...table.rows].map(row => [...row.cells].map(cell => cell.textContent.trim()));
      return makeImportDraft(matrix, { sourceName });
    }
    const textResult = await mammoth.extractRawText({ arrayBuffer });
    return makeImportDraft(parseTextMatrix(textResult.value), { sourceName });
  }

  if (extension === 'pdf') {
    if (!window.pdfjsLib) throw new Error('Модуль PDF не загрузился. Проверьте подключение к интернету.');
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    const pages = [];
    for (let index = 1; index <= pdf.numPages; index++) {
      const page = await pdf.getPage(index);
      const textContent = await page.getTextContent();
      let text = parsePdfPageText(page, textContent);
      if (!text.trim()) {
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
        text = await recognizeImage(canvas);
      }
      pages.push(text);
    }
    return makeImportDraft(parseTextMatrix(pages.join('\n')), { sourceName });
  }

  if (['png', 'jpg', 'jpeg', 'webp', 'bmp', 'tif', 'tiff'].includes(extension)) {
    const text = await recognizeImage(file);
    return makeImportDraft(parseTextMatrix(text), { sourceName });
  }

  if (extension === 'txt') {
    return makeImportDraft(parseTextMatrix(await file.text()), { sourceName });
  }

  throw new Error(`Формат .${extension} пока не поддерживается.`);
}

function createImportedCues(draft, mappings) {
  if (mappings.title < 0) throw new Error('Выберите колонку с названием блока.');
  let nextStartSec = 0;
  const result = [];
  const readinessOccurrenceByTitle = Object.create(null);
  draft.rows.forEach(row => {
    const value = index => index < 0 ? '' : row[index] ?? '';
    const title = String(value(mappings.title)).trim();
    if (!title) return;
    const readinessOccurrence = readinessOccurrenceByTitle[title] || 0;
    readinessOccurrenceByTitle[title] = readinessOccurrence + 1;
    const sourceReadiness = draft.readinessByTitle?.[title]?.[readinessOccurrence];
    const readiness = sourceReadiness && typeof sourceReadiness === 'object' && !Array.isArray(sourceReadiness)
      ? {
        sound: sourceReadiness.sound === true,
        video: sourceReadiness.video === true,
        lighting: sourceReadiness.lighting === true,
        props: sourceReadiness.props === true,
        specialEffects: sourceReadiness.specialEffects === true
      }
      : null;

    const parsedStart = parseImportTime(value(mappings.start), 'clock');
    const startSec = parsedStart == null ? nextStartSec : parsedStart;
    const durationText = String(value(mappings.duration) || '').trim();
    let durationSec = parseImportTime(durationText, 'duration');
    const finishSec = parseImportTime(value(mappings.finish), 'clock');
    if (finishSec != null) {
      let durationFromRange = finishSec - startSec;
      if (durationFromRange < 0) durationFromRange += 86400;
      if (durationSec == null || Math.abs(durationSec - durationFromRange) > 1) {
        durationSec = durationFromRange;
      }
    }
    if (durationSec == null || durationSec <= 0) durationSec = 240;

    const soundDetails = [
      mappings.sound >= 0 && value(mappings.sound) ? `ЗВУК: ${value(mappings.sound)}` : '',
      mappings.notes >= 0 && value(mappings.notes) ? `ПРИМЕЧАНИЕ: ${value(mappings.notes)}` : ''
    ].filter(Boolean);
    const description = String(value(mappings.description) || '').trim();
    const preEventValue = String(value(mappings.preEvent) || '').trim().toLocaleLowerCase();
    result.push({
      id: Date.now() + result.length,
      title,
      participants: description ? [description] : [],
      sound: soundDetails.join(' · ') || 'ПО ПЛАНУ',
      video: String(value(mappings.screen) || '').trim(),
      lighting: String(value(mappings.lighting) || '').trim(),
      props: String(value(mappings.props) || '').trim(),
      specialEffects: String(value(mappings.specialEffects) || '').trim(),
      responsible: String(value(mappings.responsible) || '').trim(),
      ...(mappings.preEvent >= 0 && ['да', 'yes', 'true', '1', 'x', '✓'].includes(preEventValue)
        ? { isPreEvent: true }
        : {}),
      ...(readiness ? { readiness } : {}),
      startSec,
      durationSec,
      durationFormat: durationText.split(':').length === 3 ? 'hours' : 'minutes'
    });
    nextStartSec = startSec + durationSec;
  });
  return result;
}

function setupImport() {
  const fileInput = document.getElementById('importFileInput');
  const importBtn = document.getElementById('importBtn');
  const previewModal = document.getElementById('importPreviewModal');
  const fieldSelects = Object.fromEntries(importFields.map(field => [
    field.key,
    document.getElementById(`importMap${field.key[0].toUpperCase()}${field.key.slice(1)}`)
  ]));

  function closePreview() {
    previewModal.classList.add('hidden');
    pendingImportDraft = null;
  }

  function renderPreview() {
    if (!pendingImportDraft) return;
    const mappings = Object.fromEntries(importFields.map(field => [field.key, Number(fieldSelects[field.key].value)]));
    const rows = document.getElementById('importPreviewRows');
    const summary = document.getElementById('importPreviewSummary');
    const applyBtn = document.getElementById('applyImportPreviewBtn');
    rows.replaceChildren();

    let cues = [];
    try {
      cues = createImportedCues(pendingImportDraft, mappings);
    } catch (error) {
      summary.textContent = error.message;
      applyBtn.disabled = true;
      return;
    }
    if (cues.length === 0) {
      summary.textContent = 'Не найдено блоков. Измените колонку названия или проверьте файл.';
      applyBtn.disabled = true;
      return;
    }

    summary.textContent = `Будет импортировано блоков: ${cues.length}. Проверьте несколько строк ниже.`;
    applyBtn.disabled = false;
    cues.slice(0, 8).forEach(cue => {
      const card = document.createElement('div');
      card.className = 'rounded-lg border border-slate-200 px-3 py-2';
      const title = document.createElement('div');
      title.className = 'font-semibold text-sm text-slate-900';
      title.textContent = cue.title;
      const details = document.createElement('div');
      details.className = 'text-xs text-slate-600 mt-1';
      const technicalDetails = [
        cue.video ? `Видео: ${cue.video}` : '',
        cue.lighting ? `Свет: ${cue.lighting}` : '',
        cue.props ? `Реквизит: ${cue.props}` : '',
        cue.specialEffects ? `Спецэффекты: ${cue.specialEffects}` : '',
        cue.responsible || cue.operator ? `Ответственный: ${cue.responsible || cue.operator}` : ''
      ].filter(Boolean).join(' · ');
      details.textContent = [
        `${formatHMS(cue.startSec)} · ${formatCueDuration(cue)}`,
        ...cue.participants,
        technicalDetails
      ].filter(Boolean).join(' · ');
      card.append(title, details);
      rows.append(card);
    });
    if (cues.length > 8) {
      const more = document.createElement('p');
      more.className = 'text-xs text-slate-500';
      more.textContent = `И ещё ${cues.length - 8} блоков`;
      rows.append(more);
    }
  }

  function showPreview(draft) {
    if (!draft) throw new Error('Не удалось распознать строки программы в файле.');
    pendingImportDraft = draft;
    document.getElementById('importPreviewFile').textContent =
      `${draft.sourceName}${draft.sheetName ? ` · лист «${draft.sheetName}»` : ''}`;
    document.getElementById('importEventTitle').value = draft.eventTitle;

    importFields.forEach(field => {
      const select = fieldSelects[field.key];
      select.replaceChildren();
      const unused = document.createElement('option');
      unused.value = '-1';
      unused.textContent = 'Не использовать';
      select.append(unused);
      draft.headers.forEach((header, index) => {
        const option = document.createElement('option');
        option.value = String(index);
        option.textContent = header;
        select.append(option);
      });
      select.value = String(draft.mappings[field.key] ?? -1);
    });

    previewModal.classList.remove('hidden');
    renderPreview();
  }

  importBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    importBtn.disabled = true;
    importBtn.title = 'Подготавливаю предпросмотр...';
    try {
      showPreview(await readImportFile(file));
    } catch (error) {
      alert(`Не удалось подготовить импорт: ${error.message}`);
      console.error(error);
    } finally {
      fileInput.value = '';
      importBtn.disabled = false;
      importBtn.title = 'Импорт';
    }
  });

  Object.values(fieldSelects).forEach(select => select.addEventListener('change', renderPreview));
  document.getElementById('importEventTitle').addEventListener('input', renderPreview);
  document.getElementById('closeImportPreviewBtn').addEventListener('click', closePreview);
  document.getElementById('cancelImportPreviewBtn').addEventListener('click', closePreview);
  document.getElementById('importPreviewBackdrop').addEventListener('click', closePreview);
  document.getElementById('applyImportPreviewBtn').addEventListener('click', () => {
    if (!pendingImportDraft) return;
    const mappings = Object.fromEntries(importFields.map(field => [field.key, Number(fieldSelects[field.key].value)]));
    try {
      const importedCues = createImportedCues(pendingImportDraft, mappings);
      if (importedCues.length === 0) throw new Error('Не найдено ни одного блока для загрузки.');
      cues = importedCues;
      eventTitle = document.getElementById('importEventTitle').value.trim() || 'НОВОЕ МЕРОПРИЯТИЕ';
      eventTitleEl.textContent = eventTitle;
      eventTitleInput.value = eventTitle;
      localStorage.setItem('eventTitle', eventTitle);
      baseDelaySec = 0;
      eventStartOverrideSec = pendingImportDraft.eventStartSec ?? null;
      eventEndOverrideSec = pendingImportDraft.eventEndSec ?? null;
      currentIndex = 0;
      elapsedSec = 0;
      isRunning = false;
      renderCueList();
      render();
      closePlanModal();
      closePreview();
      alert(`Импортировано блоков: ${importedCues.length}.`);
    } catch (error) {
      alert(`Не удалось загрузить программу: ${error.message}`);
    }
  });
}

// 7. Полноэкранный режим
function setupFullscreen() {
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        alert(`Ошибка полноэкрана: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  });
}

function setupPresentationMode() {
  const presentationModeBtn = document.getElementById('presentationModeBtn');
  const exitPresentationBtn = document.getElementById('exitPresentationBtn');
  let enteredFullscreen = false;
  let hideExitButtonTimeout = null;

  function setPresentationMode(enabled) {
    document.body.classList.toggle('presentation-mode', enabled);
    document.body.classList.remove('presentation-controls-hidden');
    presentationModeBtn.setAttribute('aria-pressed', String(enabled));
    window.clearTimeout(hideExitButtonTimeout);
    if (enabled) {
      hideExitButtonTimeout = window.setTimeout(() => {
        document.body.classList.add('presentation-controls-hidden');
      }, 3000);
    }
  }

  function resetExitButtonTimeout() {
    if (!document.body.classList.contains('presentation-mode')) return;
    document.body.classList.remove('presentation-controls-hidden');
    window.clearTimeout(hideExitButtonTimeout);
    hideExitButtonTimeout = window.setTimeout(() => {
      document.body.classList.add('presentation-controls-hidden');
    }, 3000);
  }

  async function enterPresentationMode() {
    setPresentationMode(true);
    if (document.fullscreenElement || !document.documentElement.requestFullscreen) return;

    try {
      await document.documentElement.requestFullscreen();
      enteredFullscreen = true;
    } catch (error) {
      alert(`Режим экрана включён, но не удалось открыть полный экран: ${error.message}`);
    }
  }

  async function exitPresentationMode() {
    setPresentationMode(false);
    if (!enteredFullscreen || !document.fullscreenElement) return;

    enteredFullscreen = false;
    try {
      await document.exitFullscreen();
    } catch (error) {
      alert(`Не удалось выйти из полноэкранного режима: ${error.message}`);
    }
  }

  presentationModeBtn.addEventListener('click', enterPresentationMode);
  exitPresentationBtn.addEventListener('click', exitPresentationMode);
  document.addEventListener('pointermove', resetExitButtonTimeout);
  document.addEventListener('pointerdown', resetExitButtonTimeout);
  document.addEventListener('touchstart', resetExitButtonTimeout, { passive: true });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && document.body.classList.contains('presentation-mode')) {
      event.preventDefault();
      exitPresentationMode();
      return;
    }
    if (document.body.classList.contains('presentation-mode') &&
        (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      const target = event.target;
      const isEditingText = target instanceof HTMLElement &&
        (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
      if (!isEditingText) {
        event.preventDefault();
        (event.key === 'ArrowLeft' ? goToPreviousCue : goToNextCue)();
      }
    }
    resetExitButtonTimeout();
  });
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && document.body.classList.contains('presentation-mode')) {
      enteredFullscreen = false;
      setPresentationMode(false);
    }
  });
}

// 8. Статистика
function setupStatistics() {
  const statisticsBtn = document.getElementById('statisticsBtn');
  const statisticsModal = document.getElementById('statisticsModal');
  const closeStatsBtn = document.getElementById('closeStatsBtn');
  const statsBackdrop = document.getElementById('statsBackdrop');
  const statsContainer = document.getElementById('statsContainer');
  const exportWordBtn = document.getElementById('exportStatsWordBtn');
  const exportExcelBtn = document.getElementById('exportStatsExcelBtn');
  const exportCsvBtn = document.getElementById('exportStatsCsvBtn');
  const printBtn = document.getElementById('printStatsBtn');

  function createReportData() {
    return {
      eventTitle,
      generatedAt: new Date().toLocaleString('ru-RU'),
      eventStart: formatHMS(getEventStartSec()),
      eventEnd: getEventEndSec() === null ? '—' : formatHMS(getEventEndSec()),
      cueCount: cues.length,
      totalDuration: formatHMS(cues.reduce((sum, cue) => sum + cue.durationSec, 0)),
      currentDelay: formatSignedMS(baseDelaySec),
      headers: ['Время', 'Номер', 'Участники', 'Хрон', 'Звук', 'Видеоконтент', 'Свет', 'Реквизит / сценография', 'Спецэффекты', 'Ответственный'],
      rows: cues.map(cue => [
        formatHMS(cue.startSec),
        cue.title,
        cue.participants.join(' · '),
        formatCueDuration(cue),
        cue.sound || '',
        cue.video || '',
        cue.lighting || '',
        cue.props || '',
        cue.specialEffects || '',
        cue.responsible || cue.operator || ''
      ])
    };
  }

  function getReportDateStamp() {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  function createReportHtml(report) {
    const summary = [
      ['Мероприятие', report.eventTitle],
      ['Дата отчета', report.generatedAt],
      ['Начало', report.eventStart],
      ['Конец по плану', report.eventEnd],
      ['Всего номеров', report.cueCount],
      ['Общая длительность', report.totalDuration],
      ['Текущая задержка', report.currentDelay]
    ].map(([label, value]) => `<tr><th>${escapeHTML(label)}</th><td>${escapeHTML(value)}</td></tr>`).join('');
    const header = report.headers.map(value => `<th>${escapeHTML(value)}</th>`).join('');
    const rows = report.rows.map(row =>
      `<tr>${row.map(value => `<td>${escapeHTML(value)}</td>`).join('')}</tr>`
    ).join('');

    return `<!doctype html>
      <html lang="ru">
        <head>
          <meta charset="utf-8">
          <title>Отчет — ${escapeHTML(report.eventTitle)}</title>
          <style>
            @page { size: landscape; margin: 12mm; }
            body { font: 12px Arial, sans-serif; color: #172033; }
            h1 { margin: 0 0 16px; font-size: 20px; }
            h2 { margin: 18px 0 8px; font-size: 15px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { padding: 6px; border: 1px solid #cbd5e1; text-align: left; vertical-align: top; }
            thead th { background: #e2e8f0; }
            .summary { width: auto; min-width: 360px; }
          </style>
        </head>
        <body>
          <h1>Отчет по программе: ${escapeHTML(report.eventTitle)}</h1>
          <table class="summary"><tbody>${summary}</tbody></table>
          <h2>Программа мероприятия</h2>
          <table><thead><tr>${header}</tr></thead><tbody>${rows}</tbody></table>
        </body>
      </html>`;
  }

  function downloadReport(blob, extension) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `oz_production_report_${getReportDateStamp()}.${extension}`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function withReportExport(exporter) {
    try {
      exporter(createReportData());
    } catch (error) {
      alert(`Не удалось сформировать отчет: ${error.message}`);
    }
  }

  function exportReportWord(report) {
    const content = `\ufeff${createReportHtml(report)}`;
    downloadReport(new Blob([content], { type: 'application/msword;charset=utf-8' }), 'doc');
  }

  function exportReportExcel(report) {
    if (!window.XLSX) throw new Error('Библиотека Excel не загрузилась. Проверьте подключение и обновите страницу.');
    const workbook = XLSX.utils.book_new();
    const summarySheet = XLSX.utils.aoa_to_sheet([
      ['Отчет по программе', report.eventTitle],
      ['Дата отчета', report.generatedAt],
      ['Начало мероприятия', report.eventStart],
      ['Конец по плану', report.eventEnd],
      ['Всего номеров', report.cueCount],
      ['Общая длительность', report.totalDuration],
      ['Текущая задержка', report.currentDelay]
    ]);
    summarySheet['!cols'] = [{ wch: 24 }, { wch: 36 }];
    const programSheet = XLSX.utils.aoa_to_sheet([report.headers, ...report.rows]);
    programSheet['!cols'] = [10, 36, 42, 10, 30, 30, 24, 30, 30, 24].map(wch => ({ wch }));
    XLSX.utils.book_append_sheet(workbook, summarySheet, 'Сводка');
    XLSX.utils.book_append_sheet(workbook, programSheet, 'Программа');
    XLSX.writeFile(workbook, `oz_production_report_${getReportDateStamp()}.xlsx`);
  }

  function exportReportCsv(report) {
    const csvValue = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Мероприятие', report.eventTitle],
      ['Дата отчета', report.generatedAt],
      ['Начало мероприятия', report.eventStart],
      ['Конец по плану', report.eventEnd],
      ['Всего номеров', report.cueCount],
      ['Общая длительность', report.totalDuration],
      ['Текущая задержка', report.currentDelay],
      [],
      report.headers,
      ...report.rows
    ];
    const content = `\ufeff${rows.map(row => row.map(csvValue).join(';')).join('\r\n')}`;
    downloadReport(new Blob([content], { type: 'text/csv;charset=utf-8' }), 'csv');
  }

  function printReport(report) {
    const printWindow = window.open('', '_blank');
    if (!printWindow) throw new Error('Разрешите всплывающие окна, чтобы открыть отчет для печати.');
    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();
    };
    printWindow.document.open();
    printWindow.document.write(createReportHtml(report));
    printWindow.document.close();
  }
  
  function openStatistics() {
    renderStatistics();
    statisticsModal.classList.remove('hidden');
  }
  
  function closeStatistics() {
    statisticsModal.classList.add('hidden');
  }
  
  function renderStatistics() {
    if (cues.length === 0) {
      statsContainer.innerHTML = '<p class="text-center text-slate-600 py-8">В программе пока нет блоков.</p>';
      return;
    }

    let html = `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div class="bg-blue-50 rounded-xl p-4 border border-blue-200">
          <div class="text-xs font-medium text-blue-700 mb-1">Всего номеров</div>
          <div class="text-2xl font-bold text-blue-900">${cues.length}</div>
        </div>
        <div class="bg-purple-50 rounded-xl p-4 border border-purple-200">
          <div class="text-xs font-medium text-purple-700 mb-1">Общая длительность</div>
          <div class="text-2xl font-bold text-purple-900">${formatHMS(cues.reduce((sum, cue) => sum + cue.durationSec, 0))}</div>
        </div>
        <div class="bg-indigo-50 rounded-xl p-4 border border-indigo-200">
          <div class="text-xs font-medium text-indigo-700 mb-1">Текущая задержка</div>
          <div class="text-2xl font-bold ${baseDelaySec > 0 ? 'text-red-600' : baseDelaySec < 0 ? 'text-green-600' : 'text-blue-600'} tabular-nums">${formatSignedMS(baseDelaySec)}</div>
        </div>
      </div>
      
      <div class="bg-white rounded-xl border border-slate-200 overflow-x-auto">
        <table class="stats-table">
          <thead>
            <tr>
              <th>Время</th>
              <th>Номер</th>
              <th>Участники</th>
              <th class="text-right">Хрон</th>
            </tr>
          </thead>
          <tbody>
    `;
    
    cues.forEach((cue, idx) => {
      html += `
        <tr class="${idx === currentIndex ? 'bg-blue-50' : ''}">
          <td class="font-mono font-semibold text-slate-900">${formatHMS(cue.startSec)}</td>
          <td class="font-semibold text-slate-900">${escapeHTML(cue.title)}</td>
          <td class="text-sm text-slate-600">${escapeHTML(cue.participants[0] || '')}</td>
          <td class="text-right font-mono text-slate-700">${formatCueDuration(cue)}</td>
        </tr>
      `;
    });
    
    html += `
          </tbody>
        </table>
      </div>
    `;
    
    statsContainer.innerHTML = html;
  }
  
  exportWordBtn.addEventListener('click', () => withReportExport(exportReportWord));
  exportExcelBtn.addEventListener('click', () => withReportExport(exportReportExcel));
  exportCsvBtn.addEventListener('click', () => withReportExport(exportReportCsv));
  printBtn.addEventListener('click', () => withReportExport(printReport));
  statisticsBtn.addEventListener('click', openStatistics);
  closeStatsBtn.addEventListener('click', closeStatistics);
  statsBackdrop.addEventListener('click', closeStatistics);
}

// 9. Уведомления
function setupNotifications() {
  let lastWarningTime = 0;
  
  setInterval(() => {
    if (!isRunning) return;
    
    const cue = cues[currentIndex];
    const timeUntilEnd = cue.durationSec - elapsedSec;
    
    // Предупреждение за 1 минуту
    if (timeUntilEnd === 60 && Date.now() - lastWarningTime > 1000) {
      showNotification('⏰ Осталось 1 минута до конца номера!');
      playNotificationSound();
      lastWarningTime = Date.now();
    }
    
    // Предупреждение за 10 секунд
    if (timeUntilEnd === 10 && Date.now() - lastWarningTime > 1000) {
      showNotification('⏱️ Осталось 10 секунд!');
      playNotificationSound();
      lastWarningTime = Date.now();
    }
  }, 1000);
}

function showNotification(message) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification('Stage Time', {
      body: message,
      icon: 'logo.png'
    });
  }
}

function playNotificationSound() {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  } catch (e) {
    console.log('Звук недоступен:', e);
  }
}

// Основной секундный тик
setInterval(() => {
  if (isRunning && cues.length > 0) {
    elapsedSec += 1;
    render();
  }
}, 1000);

// Запуск
document.addEventListener('DOMContentLoaded', () => {
  initDarkMode();
  initBackground();
  initCueBackground();
  initEventTitle();
  setupImport();
  setupExport();
  setupFullscreen();
  setupPresentationMode();
  setupStatistics();
  setupNotifications();
  
  // Запрос разрешения на уведомления
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
  
  renderCueList();
  render();
});
