// --- State ---
const STORAGE_KEY = 'trail-summit-adventures';

function loadAdventures() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveAdventures(adventures) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(adventures));
}

// --- DOM refs ---
const form = document.getElementById('new-adventure');
const nameInput = document.getElementById('adventure-name');
const typeInput = document.getElementById('adventure-type');
const locationInput = document.getElementById('adventure-location');
const difficultyInput = document.getElementById('adventure-difficulty');
const startInput = document.getElementById('adventure-start');
const endInput = document.getElementById('adventure-end');
const notesInput = document.getElementById('adventure-notes');
const checklistItems = document.getElementById('checklist-items');
const checklistInput = document.getElementById('checklist-input');
const addChecklistBtn = document.getElementById('add-checklist-btn');
const adventuresContainer = document.getElementById('adventures-container');
const filterType = document.getElementById('filter-type');
const filterTime = document.getElementById('filter-time');
const modal = document.getElementById('detail-modal');
const modalBody = document.getElementById('modal-body');
const modalClose = document.getElementById('modal-close');

// Track current checklist items in the form
let currentChecklist = [];

// --- Type icons ---
const typeIcons = {
  hiking: '\u{1F97E}',
  camping: '\u{26FA}',
  climbing: '\u{1FA78}',
  kayaking: '\u{1F6F6}',
  cycling: '\u{1F6B5}',
  skiing: '\u{26F7}',
  backpacking: '\u{1F392}',
  fishing: '\u{1F3A3}',
  other: '\u{1F30D}',
};

// --- Checklist management ---
function renderFormChecklist() {
  checklistItems.innerHTML = '';
  currentChecklist.forEach((item, i) => {
    const div = document.createElement('div');
    div.className = 'checklist-item';
    div.innerHTML = `
      <span>${escapeHtml(item)}</span>
      <button type="button" class="remove-item" data-index="${i}">&times;</button>
    `;
    checklistItems.appendChild(div);
  });
}

addChecklistBtn.addEventListener('click', () => {
  const val = checklistInput.value.trim();
  if (!val) return;
  currentChecklist.push(val);
  checklistInput.value = '';
  renderFormChecklist();
  checklistInput.focus();
});

checklistInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    addChecklistBtn.click();
  }
});

checklistItems.addEventListener('click', (e) => {
  if (e.target.classList.contains('remove-item')) {
    currentChecklist.splice(Number(e.target.dataset.index), 1);
    renderFormChecklist();
  }
});

// --- Form submission ---
form.addEventListener('submit', (e) => {
  e.preventDefault();

  const adventure = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    name: nameInput.value.trim(),
    type: typeInput.value,
    location: locationInput.value.trim(),
    difficulty: difficultyInput.value,
    startDate: startInput.value,
    endDate: endInput.value,
    notes: notesInput.value.trim(),
    checklist: currentChecklist.map((item) => ({ text: item, done: false })),
    createdAt: new Date().toISOString(),
  };

  const adventures = loadAdventures();
  adventures.push(adventure);
  saveAdventures(adventures);

  form.reset();
  currentChecklist = [];
  renderFormChecklist();
  renderAdventures();
});

// --- Render adventures ---
function renderAdventures() {
  const adventures = loadAdventures();
  const typeFilter = filterType.value;
  const timeFilter = filterTime.value;
  const today = new Date().toISOString().split('T')[0];

  const filtered = adventures.filter((a) => {
    if (typeFilter !== 'all' && a.type !== typeFilter) return false;
    if (timeFilter === 'upcoming' && a.endDate < today) return false;
    if (timeFilter === 'past' && a.endDate >= today) return false;
    return true;
  });

  if (filtered.length === 0) {
    adventuresContainer.innerHTML =
      '<p class="empty-state">No adventures match your filters.</p>';
    return;
  }

  // Sort: upcoming first (by start date asc), then past (by start date desc)
  filtered.sort((a, b) => {
    if (timeFilter === 'past') return b.startDate.localeCompare(a.startDate);
    return a.startDate.localeCompare(b.startDate);
  });

  adventuresContainer.innerHTML = filtered
    .map(
      (a) => `
    <div class="adventure-card" data-id="${a.id}">
      <div class="adventure-card-header">
        <div>
          <h3>${typeIcons[a.type] || ''} ${escapeHtml(a.name)}</h3>
          <div class="meta">
            <span>${escapeHtml(a.location)}</span>
            <span>${formatDateRange(a.startDate, a.endDate)}</span>
          </div>
        </div>
        <div>
          <span class="badge badge-${a.difficulty}">${a.difficulty}</span>
        </div>
      </div>
    </div>
  `
    )
    .join('');
}

filterType.addEventListener('change', renderAdventures);
filterTime.addEventListener('change', renderAdventures);

// --- Adventure detail modal ---
adventuresContainer.addEventListener('click', (e) => {
  const card = e.target.closest('.adventure-card');
  if (!card) return;
  const id = card.dataset.id;
  const adventures = loadAdventures();
  const adventure = adventures.find((a) => a.id === id);
  if (!adventure) return;
  showDetail(adventure);
});

function showDetail(adventure) {
  const checklistHtml = adventure.checklist.length
    ? adventure.checklist
        .map(
          (item, i) => `
      <label class="checklist-detail">
        <input type="checkbox" data-adventure-id="${adventure.id}" data-index="${i}" ${item.done ? 'checked' : ''}>
        <span>${escapeHtml(item.text)}</span>
      </label>
    `
        )
        .join('')
    : '<p style="color: var(--stone); font-style: italic;">No items</p>';

  modalBody.innerHTML = `
    <h2>${typeIcons[adventure.type] || ''} ${escapeHtml(adventure.name)}</h2>
    <div class="meta" style="margin-bottom: 1rem;">
      <span class="badge badge-type">${adventure.type}</span>
      <span class="badge badge-${adventure.difficulty}">${adventure.difficulty}</span>
    </div>

    <div class="detail-section">
      <h4>Location</h4>
      <p>${escapeHtml(adventure.location)}</p>
    </div>

    <div class="detail-section">
      <h4>Dates</h4>
      <p>${formatDateRange(adventure.startDate, adventure.endDate)} (${getDuration(adventure.startDate, adventure.endDate)})</p>
    </div>

    ${adventure.notes ? `
    <div class="detail-section">
      <h4>Notes</h4>
      <p>${escapeHtml(adventure.notes)}</p>
    </div>
    ` : ''}

    <div class="detail-section">
      <h4>Packing Checklist</h4>
      ${checklistHtml}
    </div>

    <div class="modal-actions">
      <button class="btn-danger" id="delete-adventure" data-id="${adventure.id}">Delete Adventure</button>
    </div>
  `;

  modal.classList.remove('hidden');
}

// Checklist toggle in modal
modalBody.addEventListener('change', (e) => {
  if (e.target.type !== 'checkbox') return;
  const id = e.target.dataset.adventureId;
  const index = Number(e.target.dataset.index);
  const adventures = loadAdventures();
  const adventure = adventures.find((a) => a.id === id);
  if (adventure && adventure.checklist[index] !== undefined) {
    adventure.checklist[index].done = e.target.checked;
    saveAdventures(adventures);
  }
});

// Delete adventure
modalBody.addEventListener('click', (e) => {
  if (e.target.id !== 'delete-adventure') return;
  const id = e.target.dataset.id;
  if (!confirm('Delete this adventure?')) return;
  const adventures = loadAdventures().filter((a) => a.id !== id);
  saveAdventures(adventures);
  modal.classList.add('hidden');
  renderAdventures();
});

// Close modal
modalClose.addEventListener('click', () => modal.classList.add('hidden'));
modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.classList.add('hidden');
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') modal.classList.add('hidden');
});

// --- Helpers ---
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function formatDateRange(start, end) {
  const opts = { month: 'short', day: 'numeric', year: 'numeric' };
  const s = new Date(start + 'T00:00:00').toLocaleDateString('en-US', opts);
  const e = new Date(end + 'T00:00:00').toLocaleDateString('en-US', opts);
  return s === e ? s : `${s} – ${e}`;
}

function getDuration(start, end) {
  const ms = new Date(end) - new Date(start);
  const days = Math.round(ms / 86400000);
  if (days === 0) return '1 day';
  if (days === 1) return '2 days';
  return `${days + 1} days`;
}

// --- Init ---
renderAdventures();
