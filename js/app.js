/**
 * App entry point - Tab routing and module initialization
 */

import { initCommunication } from './modules/communication.js';
import { initDuty } from './modules/duty.js';
import { initPerformance } from './modules/performance.js';
import { initSettings } from './modules/settings.js';
import { initModal } from './modules/modal.js';

// ========== Tab Routing ==========

function initTabs() {
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabSections = document.querySelectorAll('.tab-section');

  function switchTab(tabName) {
    tabBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    tabSections.forEach(section => {
      section.classList.toggle('active', section.id === `tab-${tabName}`);
    });
    location.hash = tabName;
  }

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Restore tab from hash
  const hash = location.hash.slice(1);
  const validTabs = ['communication', 'duty', 'performance', 'settings'];
  if (hash && validTabs.includes(hash)) {
    switchTab(hash);
  }
}

// ========== Sub-tabs within performance section ==========

function initSubTabs() {
  const subTabBtns = document.querySelectorAll('.sub-tab-btn');
  const subSections = document.querySelectorAll('.sub-section');

  subTabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.subtab;
      subTabBtns.forEach(b => b.classList.toggle('active', b.dataset.subtab === target));
      subSections.forEach(s => s.classList.toggle('active', s.id === `subtab-${target}`));
    });
  });
}

// ========== Initialize ==========

document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  initSubTabs();
  initModal();

  // Init feature modules
  initSettings();
  initCommunication();
  initDuty();
  initPerformance();
});
