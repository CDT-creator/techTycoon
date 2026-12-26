import { State, defaultState } from '../state';
import { nextDay } from '../simulation';
import { createBatch } from '../features/assembly';
import { searchEmployees, hireEmployee } from '../features/employees';
import { officeInfo, nextOfficeInfo } from '../config/offices';
import { Config } from '../config';

/**
 * Basic single page application for PC Tycoon Lite — Modular Edition.  The
 * UI is deliberately kept lightweight and written in plain TypeScript/DOM
 * APIs to avoid pulling in a framework.  Each action triggers a full
 * re‑render.  Responsive styles live in theme.css.  The game can be
 * saved/loaded via the top bar buttons.  This file wires together the
 * state and user interactions.
 */

// Load the game state from localStorage or create a new one.
const state = State.load();

// Root element where all views will be rendered.
const app = document.getElementById('app') as HTMLDivElement;

function formatMoney(value: number): string {
  return '$' + Math.round(value).toLocaleString();
}

/**
 * Render the entire application.  This function completely replaces the
 * innerHTML of the app root.  It is called after every state change.
 */
function render(): void {
  app.className = 'app';
  app.innerHTML = '';
  // Top bar
  const top = document.createElement('div');
  top.className = 'top';
  // Stats
  const stats = document.createElement('div');
  stats.className = 'stats';
  const stat = (key: string, val: string | number) => {
    const p = document.createElement('div');
    p.className = 'pill';
    const k = document.createElement('span');
    k.className = 'k';
    k.textContent = key;
    const v = document.createElement('span');
    v.className = 'v';
    v.textContent = typeof val === 'number' ? val.toString() : val;
    p.appendChild(k);
    p.appendChild(v);
    return p;
  };
  stats.appendChild(stat('Money', formatMoney(state.money)));
  stats.appendChild(stat('Day', state.day));
  stats.appendChild(stat('Week', state.week));
  stats.appendChild(stat('Rep', state.rep.toFixed(1)));
  stats.appendChild(stat('Research', state.research.toFixed(1)));
  top.appendChild(stats);
  // Controls
  const controls = document.createElement('div');
  // Save
  const saveBtn = document.createElement('button');
  saveBtn.className = 'btn secondary';
  saveBtn.textContent = 'Save';
  saveBtn.onclick = () => {
    state.save();
    alert('Game saved.');
  };
  // Load
  const loadBtn = document.createElement('button');
  loadBtn.className = 'btn secondary';
  loadBtn.textContent = 'Load';
  loadBtn.onclick = () => {
    const loaded = State.load();
    Object.assign(state, loaded);
    render();
  };
  // Next Day
  const nextBtn = document.createElement('button');
  nextBtn.className = 'btn';
  nextBtn.textContent = 'Next Day →';
  nextBtn.onclick = () => {
    const result = nextDay(state);
    // Simple toast
    if (result.sales.units > 0) {
      log(`Sold ${result.sales.units} units for ${formatMoney(result.sales.revenue)}.`);
    }
    if (result.weekly) {
      log('Week ended. A new market event has occurred.');
    }
    render();
  };
  controls.appendChild(saveBtn);
  controls.appendChild(loadBtn);
  controls.appendChild(nextBtn);
  top.appendChild(controls);
  app.appendChild(top);
  // Stage area where the background and log live
  const stage = document.createElement('div');
  stage.className = 'stage';
  // Background element (uses CSS gradients via backgroundKey)
  const bg = document.createElement('div');
  bg.className = 'bg';
  bg.style.background = state.backgroundKey === 'warm'
    ? 'linear-gradient(180deg,#fda085,#f6d365)'
    : state.backgroundKey === 'cool'
    ? 'linear-gradient(180deg,#00c6ff,#0072ff)'
    : 'linear-gradient(180deg,#bdc3c7,#2c3e50)';
  stage.appendChild(bg);
  // Log panel
  const logPanel = document.createElement('div');
  logPanel.style.position = 'absolute';
  logPanel.style.right = '14px';
  logPanel.style.bottom = '120px';
  logPanel.style.maxWidth = '300px';
  logPanel.style.maxHeight = '200px';
  logPanel.style.overflowY = 'auto';
  logPanel.style.fontSize = '12px';
  for (const entry of state.log.slice(0, 6)) {
    const div = document.createElement('div');
    div.textContent = entry;
    logPanel.appendChild(div);
  }
  stage.appendChild(logPanel);
  app.appendChild(stage);
  // Dock
  const dockWrap = document.createElement('div');
  dockWrap.className = 'dock-wrap';
  const dock = document.createElement('div');
  dock.className = 'dock';
  // Build button
  const buildBtn = dockButton('🛠️', 'Build', openBuild);
  // Research button
  const researchBtn = dockButton('🔬', 'R&D', openResearch);
  // Team button
  const teamBtn = dockButton('👥', 'Team', openTeam);
  // Settings button
  const settingsBtn = dockButton('⚙️', 'Settings', openSettings);
  dock.appendChild(buildBtn);
  dock.appendChild(researchBtn);
  dock.appendChild(teamBtn);
  dock.appendChild(settingsBtn);
  dockWrap.appendChild(dock);
  app.appendChild(dockWrap);
}

/** Create a dock button.  Uses a real <button> so it is keyboard accessible. */
function dockButton(icon: string, label: string, onClick: () => void): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'iconbtn';
  btn.title = label;
  btn.setAttribute('aria-label', label);
  const iconEl = document.createElement('span');
  iconEl.className = 'icon';
  iconEl.textContent = icon;
  const hintEl = document.createElement('span');
  hintEl.className = 'hint';
  hintEl.textContent = label;
  btn.append(iconEl, hintEl);
  btn.onclick = onClick;
  return btn;
}

/** Append a message to the state log and refresh the display. */
function log(message: string): void {
  state.logEntry(message);
}

/** Research modal for generating RP and unlocking devices. */
function openResearch(): void {
  const modal = createModal('R&D');
  const container = document.createElement('div');
  container.className = 'card';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.gap = '12px';

  // Info
  const info = document.createElement('div');
  info.innerHTML = `<strong>Research Points (RP): ${state.research.toFixed(1)}</strong><br><small>Fund R&D to unlock new devices.</small>`;
  container.appendChild(info);

  // Fund RP button
  const fundBtn = document.createElement('button');
  fundBtn.className = 'btn success';
  fundBtn.textContent = 'Fund R&D ($10,000 for 100 RP)';
  fundBtn.onclick = () => {
    if (state.money >= 10000) {
      state.money -= 10000;
      state.research += 100;
      log('Invested $10,000 in R&D.');
      // render() clears the app root, including this modal, so re-open afterwards.
      render();
      openResearch();
    } else {
      alert('Not enough money!');
    }
  };
  container.appendChild(fundBtn);

  container.appendChild(document.createElement('hr'));

  // Unlockable devices
  const unlockCosts: Record<string, number> = { phone: 200, tablet: 400, watch: 600, laptop: 1000 };
  for (const d of Config.devices) {
    if (d.key === 'pc' || state.marketsUnlocked[d.key]) continue; // Already unlocked

    const cost = unlockCosts[d.key] || 500;
    const row = document.createElement('div');
    row.className = 'row';
    row.innerHTML = `<span><strong>Unlock ${d.label}</strong> (Cost: ${cost} RP)</span>`;
    
    const unlockBtn = document.createElement('button');
    unlockBtn.className = 'btn';
    unlockBtn.textContent = 'Unlock';
    unlockBtn.onclick = () => {
      if (state.research >= cost) {
        state.research -= cost;
        state.marketsUnlocked[d.key] = true;
        log(`Unlocked ${d.label} production!`);
        render();
        openResearch();
      } else {
        alert('Not enough RP!');
      }
    };
    row.appendChild(unlockBtn);
    container.appendChild(row);
  }

  modal.body.appendChild(container);
  showModal(modal);
}

/** Build modal allowing the player to initiate production batches. */
function openBuild(): void {
  const modal = createModal('Build');
  // Device selector
  const deviceSelect = document.createElement('select');
  for (const d of Config.devices) {
    if (!state.marketsUnlocked[d.key]) continue;
    const opt = document.createElement('option');
    opt.value = d.key;
    opt.textContent = d.label;
    deviceSelect.appendChild(opt);
  }
  // Name input
  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.placeholder = 'Batch name (optional)';
  // Units input
  const unitsInput = document.createElement('input');
  unitsInput.type = 'number';
  unitsInput.placeholder = 'Units';
  unitsInput.value = '100';
  // Price input
  const priceInput = document.createElement('input');
  priceInput.type = 'number';
  priceInput.placeholder = 'Price';
  priceInput.value = '500';
  // Button
  const startBtn = document.createElement('button');
  startBtn.className = 'btn';
  startBtn.textContent = 'Start Production';
  startBtn.onclick = () => {
    const dev = deviceSelect.value;
    const name = nameInput.value.trim();
    const units = parseInt(unitsInput.value, 10) || 0;
    const price = parseInt(priceInput.value, 10) || 0;
    if (units <= 0 || price <= 0) {
      alert('Please enter positive units and price.');
      return;
    }
    // Build slots automatically by picking default tier 1 parts
    const slots: Record<string, any> = {};
    const tmpl = Config.devices.find((d) => d.key === dev);
    if (!tmpl) return;
    for (const slot of tmpl.slots) {
      const part = Config.parts.find((p) => p.device === dev && p.slot === slot && p.tier === 1);
      if (part) {
        slots[slot] = { id: part.id, paid: part.price, q: part.q };
      }
    }
    const ok = createBatch(state, dev, name, price, units, slots);
    if (!ok) {
      alert('Missing parts!');
      return;
    }
    closeModal(modal);
    render();
  };
  const container = document.createElement('div');
  container.className = 'card';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.gap = '8px';
  container.appendChild(labelWrap('Device', deviceSelect));
  container.appendChild(labelWrap('Name', nameInput));
  container.appendChild(labelWrap('Units', unitsInput));
  container.appendChild(labelWrap('Price', priceInput));
  container.appendChild(startBtn);
  modal.body.appendChild(container);
  showModal(modal);
}

/** Team modal for hiring employees and upgrading the office. */
function openTeam(): void {
  const modal = createModal('Team');
  const container = document.createElement('div');
  container.className = 'card';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.gap = '12px';
  // Office info
  const office = officeInfo(state.officeLevel);
  const next = nextOfficeInfo(state.officeLevel);
  const officeDiv = document.createElement('div');
  officeDiv.innerHTML = `<strong>Office Level ${office.level}</strong> — Max employees: ${office.maxEmployees}`;
  if (next) {
    const upgradeBtn = document.createElement('button');
    upgradeBtn.className = 'btn';
    upgradeBtn.textContent = `Upgrade to Level ${next.level} (Cost: ${formatMoney(next.money)}, Rep: ${next.rp})`;
    upgradeBtn.onclick = () => {
      if (state.money < next.money) {
        alert('Not enough money.');
        return;
      }
      if (state.rep < next.rp) {
        alert('Not enough reputation.');
        return;
      }
      state.money -= next.money;
      state.rep -= next.rp;
      state.officeLevel = next.level;
      log(`Upgraded office to level ${next.level}.`);
      closeModal(modal);
      render();
    };
    officeDiv.appendChild(document.createElement('br'));
    officeDiv.appendChild(upgradeBtn);
  }
  container.appendChild(officeDiv);
  // Employee list
  const empHeader = document.createElement('div');
  empHeader.innerHTML = '<strong>Employees</strong>';
  container.appendChild(empHeader);
  const empList = document.createElement('div');
  if (state.employees.length === 0) {
    empList.textContent = 'No employees yet.';
  } else {
    for (const emp of state.employees) {
      const row = document.createElement('div');
      row.className = 'row';
      row.textContent = `${emp.name} — Speed ${emp.speed}, Failure ${emp.failure}%`;
      empList.appendChild(row);
    }
  }
  container.appendChild(empList);
  // Search candidates section
  const searchDiv = document.createElement('div');
  searchDiv.innerHTML = '<strong>Search Candidates</strong>';
  const budgetInput = document.createElement('input');
  budgetInput.type = 'number';
  budgetInput.placeholder = 'Budget';
  budgetInput.value = '20000';
  const searchBtn = document.createElement('button');
  searchBtn.className = 'btn';
  searchBtn.textContent = 'Search';
  searchBtn.onclick = () => {
    const budget = parseInt(budgetInput.value, 10) || 0;
    searchEmployees(state, budget);
    // show candidates
    renderCandidates();
  };
  searchDiv.appendChild(labelWrap('Budget', budgetInput));
  searchDiv.appendChild(searchBtn);
  container.appendChild(searchDiv);
  // Candidates list
  const candDiv = document.createElement('div');
  function renderCandidates() {
    candDiv.innerHTML = '';
    if (state.employeeCandidates.length === 0) {
      candDiv.textContent = 'No candidates. Search to find new employees.';
    } else {
      for (const cand of state.employeeCandidates) {
        const row = document.createElement('div');
        row.className = 'row';
        row.textContent = `${cand.name} — Speed ${cand.speed}, Failure ${cand.failure}% — Cost ${formatMoney(cand.cost)}`;
        const hire = document.createElement('button');
        hire.className = 'btn secondary';
        hire.textContent = 'Hire';
        hire.onclick = () => {
          hireEmployee(state, cand.id);
          renderCandidates();
          render();
        };
        row.appendChild(hire);
        candDiv.appendChild(row);
      }
    }
  }
  renderCandidates();
  container.appendChild(candDiv);
  modal.body.appendChild(container);
  showModal(modal);
}

/** Settings modal for miscellaneous options. */
function openSettings(): void {
  const modal = createModal('Settings');
  const container = document.createElement('div');
  container.className = 'card';
  container.style.display = 'flex';
  container.style.flexDirection = 'column';
  container.style.gap = '8px';
  // Background selector
  const bgLabel = document.createElement('label');
  bgLabel.textContent = 'Background theme:';
  const bgSelect = document.createElement('select');
  for (const key of ['warm', 'cool', 'neutral']) {
    const opt = document.createElement('option');
    opt.value = key;
    opt.textContent = key.charAt(0).toUpperCase() + key.slice(1);
    if (state.backgroundKey === key) opt.selected = true;
    bgSelect.appendChild(opt);
  }
  bgSelect.onchange = () => {
    state.backgroundKey = bgSelect.value;
    render();
  };
  container.appendChild(bgLabel);
  container.appendChild(bgSelect);
  modal.body.appendChild(container);
  showModal(modal);
}

/** Helper to wrap a label and input/control. */
function labelWrap(text: string, control: HTMLElement): HTMLDivElement {
  const div = document.createElement('div');
  div.style.display = 'flex';
  div.style.flexDirection = 'column';
  const lbl = document.createElement('label');
  lbl.textContent = text;
  lbl.style.fontSize = '12px';
  div.appendChild(lbl);
  div.appendChild(control);
  return div;
}

/** Modal constructor returning wrapper and references. */
function createModal(title: string): { wrapper: HTMLDivElement; body: HTMLDivElement } {
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop active';
  backdrop.onclick = (ev) => {
    if (ev.target === backdrop) closeModal({ wrapper: backdrop, body: modalDiv });
  };
  const modalDiv = document.createElement('div');
  modalDiv.className = 'modal';
  const header = document.createElement('header');
  const h = document.createElement('h3');
  h.textContent = title;
  const closeBtn = document.createElement('button');
  closeBtn.className = 'btn secondary';
  closeBtn.textContent = '×';
  closeBtn.onclick = () => closeModal({ wrapper: backdrop, body: modalDiv });
  header.appendChild(h);
  header.appendChild(closeBtn);
  modalDiv.appendChild(header);
  const body = document.createElement('div');
  modalDiv.appendChild(body);
  backdrop.appendChild(modalDiv);
  return { wrapper: backdrop, body };
}

/**
 * Show a modal by appending it to the app root.  It must not go inside the
 * stage: that is its own stacking context, so the top bar and dock would
 * cover the modal on small screens.
 */
function showModal(modal: { wrapper: HTMLDivElement; body: HTMLDivElement }): void {
  app.appendChild(modal.wrapper);
}

/** Close and remove a modal from the DOM. */
function closeModal(modal: { wrapper: HTMLDivElement; body: HTMLDivElement }): void {
  modal.wrapper.remove();
}

// Initial render
render();