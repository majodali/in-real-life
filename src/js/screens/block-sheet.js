// Protective blocks: the sheet opened from an event page, the choice at
// a blocked organizer's event, and the list on the profile
// (docs/protective-blocks.md). Native <dialog>, so focus stays inside
// and Escape closes it.

import { commands } from '../services.js';
import { showToast } from '../app.js';
import { t, attr, text } from '../copy.js';
import {
  peopleToBlock, handleBlock, handleModeChange, handleLift,
} from './block-handlers.js';

function openSheet(labelKey) {
  const dialog = document.createElement('dialog');
  dialog.className = 'block-sheet';
  dialog.setAttribute('aria-label', text(labelKey));
  dialog.addEventListener('close', () => dialog.remove());
  // A tap on the backdrop lands on the dialog element itself.
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  document.body.appendChild(dialog);
  dialog.showModal();
  return dialog;
}

function modeOptions(selected, group) {
  const option = (value, title, sub) => `
    <label class="block-mode">
      <input type="radio" name="${group}" value="${value}" ${selected === value ? 'checked' : ''}>
      <span><strong>${title}</strong><small>${sub}</small></span>
    </label>`;
  return option('awareness', t('block.mode.awareness'), t('block.mode.awareness.sub'))
    + option('peace', t('block.mode.peace'), t('block.mode.peace.sub'));
}

export async function openBlockSheet({ event, iAmOrganizer, onBlocked }) {
  const dialog = openSheet('block.pick.title');
  const close = `<button type="button" class="btn-secondary" data-close>${t('block.close')}</button>`;
  const bindClose = () => dialog.querySelector('[data-close]')
    .addEventListener('click', () => dialog.close());
  dialog.innerHTML = `<p class="block-sub">${t('common.oneMoment')}</p>${close}`;
  bindClose();

  let people;
  try {
    const roster = await commands.listAttendees({ eventId: event.eventId });
    people = peopleToBlock({ event, roster, iAmOrganizer });
  } catch {
    dialog.innerHTML = `<p class="block-sub">${t('block.pick.loadFailed')}</p>${close}`;
    bindClose();
    return;
  }

  function pick() {
    dialog.innerHTML = `
      <h2 class="modal-title">${t('block.pick.title')}</h2>
      <p class="block-sub">${t(people.length ? 'block.pick.sub' : 'block.pick.nobody')}</p>
      ${people.map((p, i) => `
        <button type="button" class="block-person" data-person="${i}">${escapeHtml(p.label)}</button>
      `).join('')}
      ${close}`;
    bindClose();
    dialog.querySelectorAll('[data-person]').forEach((btn) => {
      btn.addEventListener('click', () => confirm(people[Number(btn.dataset.person)]));
    });
  }

  function confirm(person) {
    const { name } = person;
    dialog.innerHTML = `
      <h2 class="modal-title" tabindex="-1">${t('block.confirm.title', { name })}</h2>
      <p class="block-sub">${t('block.confirm.does', { name })}</p>
      <p class="block-sub">${t('block.confirm.cannot', { name })}</p>
      <fieldset class="block-modes">
        <legend>${t('block.confirm.view')}</legend>
        ${modeOptions('awareness', 'block-mode')}
      </fieldset>
      <p class="block-error" role="alert"></p>
      <button type="button" class="btn-primary" data-confirm>${t('block.confirm.button', { name })}</button>
      <button type="button" class="btn-secondary" data-cancel>${t('block.cancel')}</button>
      <p class="block-sub">${t('block.confirm.danger')}</p>`;
    dialog.querySelector('h2').focus();
    dialog.scrollTop = 0;
    dialog.querySelector('[data-cancel]').addEventListener('click', () => dialog.close());
    dialog.querySelector('[data-confirm]').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      dialog.querySelector('.block-error').textContent = '';
      const done = await handleBlock({
        person,
        eventId: event.eventId,
        mode: dialog.querySelector('input[name="block-mode"]:checked').value,
        commands,
        showToast,
      });
      if (done) {
        dialog.close();
        onBlocked?.();
        return;
      }
      btn.disabled = false;
      dialog.querySelector('.block-error').textContent = text('block.confirm.failed');
    });
  }

  pick();
}

// Resolves true only on an explicit yes; closing the sheet is a no.
export function askOrganizerChoice() {
  return new Promise((resolve) => {
    const dialog = openSheet('block.choice.title');
    let answer = false;
    dialog.addEventListener('close', () => resolve(answer));
    dialog.innerHTML = `
      <h2 class="modal-title">${t('block.choice.title')}</h2>
      <p class="block-sub">${t('block.choice.body')}</p>
      <button type="button" class="btn-secondary" data-cancel>${t('block.cancel')}</button>
      <button type="button" class="btn-primary" data-confirm>${t('block.choice.confirm')}</button>`;
    dialog.querySelector('[data-cancel]').addEventListener('click', () => dialog.close());
    dialog.querySelector('[data-confirm]').addEventListener('click', () => {
      answer = true;
      dialog.close();
    });
  });
}

export async function loadBlockList(panel) {
  panel.innerHTML = `<p class="model-note">${t('common.oneMoment')}</p>`;
  let blocks;
  try {
    ({ blocks } = await commands.listBlocks());
  } catch {
    panel.innerHTML = `<p class="model-note">${t('block.list.loadFailed')}</p>`;
    return;
  }
  if (!blocks.length) {
    panel.innerHTML = `<p class="model-note">${t('block.list.empty')}</p>`;
    return;
  }
  panel.innerHTML = blocks.map((b, i) => `
    <div class="block-entry" data-entry="${i}">
      <div class="model-dim-title">${escapeHtml(b.name)}</div>
      ${modeOptions(b.mode, `block-mode-${i}`)}
      <div data-lift-area>
        <button type="button" class="btn-secondary" data-lift
                aria-label="${attr('block.list.liftFor', { name: b.name })}">${t('block.list.lift')}</button>
      </div>
    </div>
  `).join('');

  panel.querySelectorAll('[data-entry]').forEach((entry) => {
    const block = blocks[Number(entry.dataset.entry)];
    entry.querySelectorAll('input[type="radio"]').forEach((input) => {
      input.addEventListener('change', async () => {
        const saved = await handleModeChange({ block, mode: input.value, commands, showToast });
        if (saved) block.mode = input.value;
        else entry.querySelector(`input[value="${block.mode}"]`).checked = true;
      });
    });
    entry.querySelector('[data-lift]').addEventListener('click', () => {
      const area = entry.querySelector('[data-lift-area]');
      area.innerHTML = `
        <p class="model-note">${t('block.list.liftConfirm', { name: block.name })}</p>
        <button type="button" class="btn-secondary" data-keep>${t('block.cancel')}</button>
        <button type="button" class="btn-outline-rust" data-yes>${t('block.list.liftYes', { name: block.name })}</button>`;
      area.querySelector('[data-keep]').addEventListener('click', () => loadBlockList(panel));
      area.querySelector('[data-yes]').addEventListener('click', async (e) => {
        e.currentTarget.disabled = true;
        await handleLift({ block, commands, showToast });
        await loadBlockList(panel);
      });
    });
  });
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}
