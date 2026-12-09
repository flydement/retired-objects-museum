import { escapeHtml } from './html.js';
import { bindModalDismiss, closeModal, openModal } from './modal.js';
import { Catalog, commitArchive, findExhibit, renderCounts, state, todayIsoDate } from './store.js';
import { showToast } from './toast.js';

const CURRENT_YEAR = new Date().getFullYear();
const DRAFT_KEY = 'mro_ceremony_draft_v1';
const EULOGY_PROMPTS = [
  '谢谢你陪我走过那段安静的日子，',
  '你已经把能做的都做完了，接下来好好休息吧。',
  '以后不会再每天拿起你了，但我会记得',
  '从第一次用你到现在，最难忘的是',
  '虽然今天要和你道别，但你替我留住的那段时光不会走远。'
];
let promptIndex = -1;
const desk = {
  mediaMode: 'illustration',
  selectedIllustrationId: Catalog.ILLUSTRATIONS[0].id,
  uploadedPhotoDataUrl: null,
  categoryTouched: false,
  ceremonyStep: 1,
  editingId: null,
  illusFilter: '全部',
  restoring: false
};
let draftTimer = 0;

const dom = {
  stepper: document.getElementById('ceremony-stepper'),
  editBanner: document.getElementById('edit-banner'),
  editBannerText: document.getElementById('edit-banner-text'),
  nextNo: document.getElementById('workbench-next-no'),
  step1: document.getElementById('step-panel-1'),
  step2: document.getElementById('step-panel-2'),
  step3: document.getElementById('step-panel-3'),
  modeIllustration: document.getElementById('mode-illustration-btn'),
  modeUpload: document.getElementById('mode-upload-btn'),
  preview: document.getElementById('specimen-preview'),
  previewMode: document.getElementById('preview-mode-caption'),
  previewTitle: document.getElementById('preview-title-caption'),
  illustrationPanel: document.getElementById('illustration-panel'),
  illustrationPicker: document.getElementById('illustration-picker'),
  illusFilters: document.getElementById('illus-filters'),
  uploadPanel: document.getElementById('upload-panel'),
  dropzone: document.getElementById('photo-dropzone'),
  fileInput: document.getElementById('photo-file-input'),
  uploadStatus: document.getElementById('upload-status-text'),
  clearPhoto: document.getElementById('btn-clear-photo'),
  form: document.getElementById('retire-form'),
  name: document.getElementById('input-name'),
  category: document.getElementById('input-category'),
  startYear: document.getElementById('input-start-year'),
  endYear: document.getElementById('input-end-year'),
  duration: document.getElementById('duration-readout'),
  durationValue: document.getElementById('duration-readout-value'),
  destinations: document.getElementById('destination-grid'),
  highlight: document.getElementById('input-highlight'),
  eulogy: document.getElementById('input-eulogy'),
  countName: document.getElementById('count-name'),
  countHighlight: document.getElementById('count-highlight'),
  countEulogy: document.getElementById('count-eulogy'),
  eulogyPrompt: document.getElementById('btn-eulogy-prompt'),
  error: document.getElementById('retire-form-error'),
  submit: document.getElementById('btn-submit-retire'),
  review: document.getElementById('review-sheet'),
  stampModal: document.getElementById('stamp-modal'),
  stampDialog: document.getElementById('stamp-dialog'),
  stampKicker: document.getElementById('stamp-kicker'),
  stampName: document.getElementById('stamp-object-name'),
  stampMeta: document.getElementById('stamp-object-meta'),
  seal: document.getElementById('ceremony-seal'),
  stampActions: document.getElementById('stamp-actions'),
  stampExhibit: document.getElementById('stamp-open-exhibit'),
  stampTicket: document.getElementById('stamp-open-ticket')
};

function syncNextNo() {
  if (desk.editingId) {
    const editing = findExhibit(desk.editingId);
    dom.nextNo.textContent = editing ? `修订 ${editing.catalogNo}` : `下一件 ${Catalog.formatCatalogNo(state.nextSequence)}`;
    return;
  }
  dom.nextNo.textContent = `下一件 ${Catalog.formatCatalogNo(state.nextSequence)}`;
}

function syncMedia() {
  const upload = desk.mediaMode === 'upload';
  dom.modeIllustration.classList.toggle('is-active', !upload);
  dom.modeUpload.classList.toggle('is-active', upload);
  dom.modeIllustration.setAttribute('aria-selected', upload ? 'false' : 'true');
  dom.modeUpload.setAttribute('aria-selected', upload ? 'true' : 'false');
  dom.illustrationPanel.hidden = upload;
  dom.uploadPanel.hidden = !upload;
}

function visibleIllustrations() {
  return [...dom.illustrationPicker.querySelectorAll('.illus-option')].filter((btn) => !btn.closest('[hidden]'));
}

function renderPicker() {
  const buttons = [...dom.illustrationPicker.querySelectorAll('.illus-option')];
  const selected = document.getElementById(`illus-opt-${desk.selectedIllustrationId}`);
  const visible = visibleIllustrations();
  const tabTarget = selected && !selected.closest('[hidden]') ? selected : visible[0];
  buttons.forEach((btn) => {
    const on = btn === selected;
    btn.classList.toggle('is-selected', on);
    btn.setAttribute('aria-checked', on ? 'true' : 'false');
    btn.tabIndex = btn === tabTarget ? 0 : -1;
  });
}

function selectIllustration(illus, options = {}) {
  desk.selectedIllustrationId = illus.id;
  desk.mediaMode = 'illustration';
  if (!desk.categoryTouched && !desk.editingId && illus.category) dom.category.value = illus.category;
  syncMedia();
  renderPicker();
  renderPreview();
  scheduleDraftSave();
  if (!options.focus) return;
  const btn = document.getElementById(`illus-opt-${illus.id}`);
  if (!btn) return;
  btn.focus({ preventScroll: true });
  btn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function applyIllusFilter() {
  const filtering = desk.illusFilter !== '全部';
  dom.illustrationPicker.querySelectorAll('.illus-group').forEach((group) => {
    group.hidden = filtering && group.dataset.illusCat !== desk.illusFilter;
  });
  dom.illustrationPicker.querySelectorAll('.illus-group-label').forEach((label) => {
    label.hidden = filtering;
  });
  dom.illusFilters.querySelectorAll('.illus-filter-btn').forEach((btn) => {
    const on = btn.dataset.illusFilter === desk.illusFilter;
    btn.classList.toggle('is-active', on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  renderPicker();
}

function renderPreview() {
  const usePhoto = desk.mediaMode === 'upload' && desk.uploadedPhotoDataUrl;
  if (usePhoto) {
    dom.preview.innerHTML = `<img src="${escapeHtml(desk.uploadedPhotoDataUrl)}" alt="旧物照片预览" />`;
    dom.previewMode.textContent = '照片存档';
  } else {
    dom.preview.innerHTML = Catalog.getIllustrationById(desk.selectedIllustrationId).svg;
    dom.previewMode.textContent = desk.mediaMode === 'upload' ? '还没有照片，先用线描占位' : '静物线描';
  }
  dom.previewTitle.textContent = dom.name.value.trim() || '未命名旧物';
  syncDraftMark();
}

function updateDuration() {
  const start = parseInt(dom.startYear.value, 10);
  const end = parseInt(dom.endYear.value, 10);
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    dom.durationValue.textContent = '请填写起止年份';
    dom.duration.classList.remove('is-warn');
    return;
  }
  if (start < 1950 || start > 2035 || end < 1950 || end > 2035) {
    dom.durationValue.textContent = '年份请落在 1950 到 2035 之间';
    dom.duration.classList.add('is-warn');
    return;
  }
  if (end < start) {
    dom.durationValue.textContent = '退役年份不能早于开始陪伴的年份';
    dom.duration.classList.add('is-warn');
    return;
  }
  const dur = Catalog.computeServiceDuration(start, end);
  dom.durationValue.textContent = `服役 ${dur.yearsLabel} · ${dur.daysLabel}`;
  dom.duration.classList.remove('is-warn');
}

function updateCounts() {
  if (dom.countName) dom.countName.textContent = `${dom.name.value.length}/32`;
  dom.countHighlight.textContent = `${dom.highlight.value.length}/240`;
  dom.countEulogy.textContent = `${dom.eulogy.value.length}/220`;
}

function clearInvalid() {
  [dom.name, dom.startYear, dom.endYear, dom.highlight, dom.eulogy].forEach((el) => {
    el.classList.remove('is-invalid');
    el.removeAttribute('aria-invalid');
    el.removeAttribute('aria-describedby');
  });
}

function draftPending() {
  return Boolean(
    desk.editingId
    || desk.ceremonyStep > 1
    || desk.uploadedPhotoDataUrl
    || dom.name.value.trim()
    || dom.highlight.value.trim()
    || dom.eulogy.value.trim()
  );
}

function syncDraftMark() {
  const mark = document.getElementById('ceremony-draft-mark');
  if (mark) mark.hidden = !draftPending();
  const banner = document.getElementById('draft-banner');
  if (!banner) return;
  const show = draftPending() && !desk.editingId;
  banner.hidden = !show;
  if (show) {
    const text = document.getElementById('draft-banner-text');
    if (text) {
      text.textContent = desk.ceremonyStep > 1 || dom.name.value.trim()
        ? '这份退役草稿还留在本机，刷新或关掉标签页后再来也能接着写。'
        : '草稿已自动保存到本机。';
    }
  }
}

function clearDraftStorage() {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch (err) {
    /* ignore */
  }
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch (err) {
    /* ignore */
  }
}

function readDraftStorage() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY) || sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    clearDraftStorage();
    return null;
  }
}

function writeDraftStorage(payload) {
  const tryWrite = (storage, data) => {
    try {
      storage.setItem(DRAFT_KEY, JSON.stringify(data));
      return true;
    } catch (err) {
      return false;
    }
  };
  if (tryWrite(localStorage, payload)) return true;
  if (payload.uploadedPhotoDataUrl && tryWrite(localStorage, { ...payload, uploadedPhotoDataUrl: null })) return true;
  if (tryWrite(sessionStorage, payload)) return true;
  if (payload.uploadedPhotoDataUrl && tryWrite(sessionStorage, { ...payload, uploadedPhotoDataUrl: null })) return true;
  return false;
}

function collectDraft() {
  const destination = dom.form.querySelector('input[name="destination"]:checked');
  return {
    editingId: desk.editingId,
    mediaMode: desk.mediaMode,
    selectedIllustrationId: desk.selectedIllustrationId,
    uploadedPhotoDataUrl: desk.uploadedPhotoDataUrl,
    categoryTouched: desk.categoryTouched,
    ceremonyStep: desk.ceremonyStep,
    illusFilter: desk.illusFilter,
    name: dom.name.value,
    category: dom.category.value,
    startYear: dom.startYear.value,
    endYear: dom.endYear.value,
    highlight: dom.highlight.value,
    eulogy: dom.eulogy.value,
    destination: destination ? destination.value : '安心告别'
  };
}

function saveDraftNow() {
  if (desk.restoring) return;
  if (!draftPending()) {
    clearDraftStorage();
    syncDraftMark();
    return;
  }
  writeDraftStorage(collectDraft());
  syncDraftMark();
}

function scheduleDraftSave() {
  if (desk.restoring) return;
  syncDraftMark();
  window.clearTimeout(draftTimer);
  draftTimer = window.setTimeout(saveDraftNow, 180);
}

function applyDraft(data) {
  if (!data || typeof data !== 'object') return false;
  desk.restoring = true;
  try {
    if (data.editingId) {
      const exhibit = findExhibit(data.editingId);
      if (!exhibit || exhibit.isBuiltIn) {
        clearDraftStorage();
        return false;
      }
      desk.editingId = exhibit.id;
      dom.editBanner.hidden = false;
      dom.editBannerText.textContent = `正在修订 ${exhibit.catalogNo}「${exhibit.name}」。保存后仍沿用原编号。`;
      dom.submit.textContent = '保存修订';
    }
    desk.mediaMode = data.mediaMode === 'upload' ? 'upload' : 'illustration';
    desk.selectedIllustrationId = Catalog.getIllustrationById(data.selectedIllustrationId).id;
    desk.uploadedPhotoDataUrl = typeof data.uploadedPhotoDataUrl === 'string' ? data.uploadedPhotoDataUrl : null;
    desk.categoryTouched = Boolean(data.categoryTouched);
    desk.illusFilter = Catalog.CATEGORIES.includes(data.illusFilter) ? data.illusFilter : '全部';
    desk.ceremonyStep = Math.min(3, Math.max(1, Number(data.ceremonyStep) || 1));
    if (typeof data.name === 'string') dom.name.value = data.name;
    if (Catalog.CATEGORIES.includes(data.category)) dom.category.value = data.category;
    if (data.startYear != null) dom.startYear.value = String(data.startYear);
    if (data.endYear != null) dom.endYear.value = String(data.endYear);
    if (typeof data.highlight === 'string') dom.highlight.value = data.highlight;
    if (typeof data.eulogy === 'string') dom.eulogy.value = data.eulogy;
    const radio = dom.form.querySelector(`input[name="destination"][value="${CSS.escape(data.destination || '安心告别')}"]`);
    if (radio) radio.checked = true;
    dom.uploadStatus.textContent = desk.uploadedPhotoDataUrl ? '已恢复草稿中的照片' : '尚未上传照片';
    dom.clearPhoto.hidden = !desk.uploadedPhotoDataUrl;
    syncMedia();
    applyIllusFilter();
    renderPreview();
    updateDuration();
    updateCounts();
    syncNextNo();
    if (desk.ceremonyStep === 3) {
      const name = dom.name.value.trim();
      const startYear = parseInt(dom.startYear.value, 10);
      const endYear = parseInt(dom.endYear.value, 10);
      const highlight = dom.highlight.value.trim();
      const eulogy = dom.eulogy.value.trim();
      const destination = dom.form.querySelector('input[name="destination"]:checked');
      const ready = name
        && Number.isFinite(startYear)
        && Number.isFinite(endYear)
        && endYear >= startYear
        && destination
        && highlight
        && eulogy;
      if (!ready) desk.ceremonyStep = 2;
    }
    renderStep();
    if (desk.ceremonyStep === 3) renderReview();
    dom.error.textContent = '';
    clearInvalid();
    return draftPending();
  } finally {
    desk.restoring = false;
  }
}

function restoreDraft() {
  const data = readDraftStorage();
  if (!data) return false;
  const ok = applyDraft(data);
  if (ok) showToast(data.editingId ? '已恢复未完成的修订草稿。' : '已恢复未完成的退役草稿。');
  else clearDraftStorage();
  syncDraftMark();
  return ok;
}

function renderStep() {
  dom.step1.hidden = desk.ceremonyStep !== 1;
  dom.step2.hidden = desk.ceremonyStep !== 2;
  dom.step3.hidden = desk.ceremonyStep !== 3;
  dom.stepper.querySelectorAll('[data-step-item]').forEach((item) => {
    const step = Number(item.dataset.stepItem);
    item.classList.toggle('is-current', step === desk.ceremonyStep);
    item.classList.toggle('is-done', step < desk.ceremonyStep);
    const button = item.querySelector('button');
    if (!button) return;
    if (step === desk.ceremonyStep) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
  syncDraftMark();
}

function goToStep(target) {
  const next = Math.min(3, Math.max(1, target));
  if (next === 3 && !validateStory()) return;
  desk.ceremonyStep = next;
  renderStep();
  if (next === 3) renderReview();
  if (next !== 2) dom.error.textContent = '';
  scheduleDraftSave();
  const anchor = document.querySelector('#view-ceremony .section-head') || document.querySelector('.ceremony-top');
  if (anchor) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    anchor.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }
}

function validateStory() {
  clearInvalid();
  const name = dom.name.value.trim();
  const startYear = parseInt(dom.startYear.value, 10);
  const endYear = parseInt(dom.endYear.value, 10);
  const highlight = dom.highlight.value.trim();
  const eulogy = dom.eulogy.value.trim();
  const destination = dom.form.querySelector('input[name="destination"]:checked');
  const fail = (el, message) => {
    dom.error.textContent = message;
    desk.ceremonyStep = 2;
    renderStep();
    if (el) {
      el.classList.add('is-invalid');
      el.setAttribute('aria-invalid', 'true');
      el.setAttribute('aria-describedby', 'retire-form-error');
      el.focus({ preventScroll: true });
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    }
    return false;
  };
  if (!name) return fail(dom.name, '请先写下这件旧物的名字。');
  if (!Number.isFinite(startYear) || startYear < 1950 || startYear > 2035) {
    return fail(dom.startYear, '年份请落在 1950 到 2035 之间。');
  }
  if (!Number.isFinite(endYear) || endYear < 1950 || endYear > 2035) {
    return fail(dom.endYear, '年份请落在 1950 到 2035 之间。');
  }
  if (endYear < startYear) return fail(dom.endYear, '退役年份不能早于开始陪伴的那一年。');
  if (!destination) return fail(null, '请选择它的告别去向。');
  if (!highlight) return fail(dom.highlight, '请记下一段它的高光瞬间。');
  if (!eulogy) return fail(dom.eulogy, '请写下一句送给它的退役感言。');
  dom.error.textContent = '';
  return true;
}

function readFields() {
  const dest = dom.form.querySelector('input[name="destination"]:checked');
  return {
    name: dom.name.value.trim(),
    category: dom.category.value,
    startYear: parseInt(dom.startYear.value, 10),
    endYear: parseInt(dom.endYear.value, 10),
    destination: dest ? dest.value : '安心告别',
    highlight: dom.highlight.value.trim(),
    eulogy: dom.eulogy.value.trim(),
    illustrationId: desk.selectedIllustrationId,
    photoDataUrl: desk.mediaMode === 'upload' ? desk.uploadedPhotoDataUrl : null
  };
}

function renderReview() {
  const fields = readFields();
  const dur = Catalog.computeServiceDuration(fields.startYear, fields.endYear);
  const editing = findExhibit(desk.editingId);
  const no = editing ? editing.catalogNo : Catalog.formatCatalogNo(state.nextSequence);
  const visual = fields.photoDataUrl
    ? `<img src="${escapeHtml(fields.photoDataUrl)}" alt="" />`
    : Catalog.getIllustrationById(fields.illustrationId).svg;
  dom.review.innerHTML = `
    <div class="review-visual">${visual}</div>
    <div class="review-copy">
      <p class="review-no">${escapeHtml(no)} · ${editing ? '修订存档' : '即将入馆'}</p>
      <h3>${escapeHtml(fields.name)}</h3>
      <p class="review-meta">${escapeHtml(fields.category)} · ${escapeHtml(fields.destination)}<br />${fields.startYear} — ${fields.endYear} · 服役 ${escapeHtml(dur.yearsLabel)} · ${escapeHtml(dur.daysLabel)}</p>
      <p class="review-label">高光瞬间</p>
      <p>${escapeHtml(fields.highlight)}</p>
      <p class="review-label">退役感言</p>
      <blockquote>${escapeHtml(fields.eulogy)}</blockquote>
    </div>`;
}

let hooks = {
  onOpen() {},
  onEdited() {}
};

function resetForm() {
  desk.editingId = null;
  desk.uploadedPhotoDataUrl = null;
  desk.mediaMode = 'illustration';
  desk.selectedIllustrationId = Catalog.ILLUSTRATIONS[0].id;
  desk.categoryTouched = false;
  desk.ceremonyStep = 1;
  desk.illusFilter = '全部';
  dom.form.reset();
  dom.category.value = Catalog.ILLUSTRATIONS[0].category || '器物';
  dom.startYear.value = String(Math.max(1950, CURRENT_YEAR - 4));
  dom.endYear.value = String(CURRENT_YEAR);
  const defaultDest = dom.form.querySelector('input[name="destination"][value="安心告别"]');
  if (defaultDest) defaultDest.checked = true;
  dom.fileInput.value = '';
  dom.uploadStatus.textContent = '尚未上传照片';
  dom.clearPhoto.hidden = true;
  dom.editBanner.hidden = true;
  dom.submit.textContent = '加盖印章，正式入馆';
  dom.error.textContent = '';
  clearInvalid();
  clearDraftStorage();
  syncMedia();
  applyIllusFilter();
  renderPreview();
  updateDuration();
  updateCounts();
  renderStep();
  syncNextNo();
}

function beginEdit(exhibit) {
  desk.editingId = exhibit.id;
  desk.categoryTouched = true;
  desk.selectedIllustrationId = exhibit.illustrationId;
  desk.illusFilter = Catalog.getIllustrationById(exhibit.illustrationId).category || '全部';
  desk.uploadedPhotoDataUrl = exhibit.photoDataUrl || null;
  desk.mediaMode = exhibit.photoDataUrl ? 'upload' : 'illustration';
  dom.name.value = exhibit.name;
  dom.category.value = exhibit.category;
  dom.startYear.value = String(exhibit.startYear);
  dom.endYear.value = String(exhibit.endYear);
  dom.highlight.value = exhibit.highlight;
  dom.eulogy.value = exhibit.eulogy;
  const radio = dom.form.querySelector(`input[name="destination"][value="${CSS.escape(exhibit.destination)}"]`);
  if (radio) radio.checked = true;
  dom.editBanner.hidden = false;
  dom.editBannerText.textContent = `正在修订 ${exhibit.catalogNo}「${exhibit.name}」。保存后仍沿用原编号。`;
  dom.submit.textContent = '保存修订';
  dom.uploadStatus.textContent = exhibit.photoDataUrl ? '沿用已存档的照片，可重新上传替换' : '尚未上传照片';
  dom.clearPhoto.hidden = !exhibit.photoDataUrl;
  dom.error.textContent = '';
  clearInvalid();
  syncMedia();
  applyIllusFilter();
  renderPreview();
  updateDuration();
  updateCounts();
  syncNextNo();
  goToStep(2);
  scheduleDraftSave();
}

function openStamp(exhibit) {
  const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);
  dom.stampKicker.textContent = `已入馆 · ${exhibit.catalogNo}`;
  dom.stampName.textContent = exhibit.name;
  dom.stampMeta.textContent = `${exhibit.startYear} — ${exhibit.endYear} · 服役 ${dur.yearsLabel} · ${exhibit.destination}`;
  dom.stampExhibit.onclick = () => {
    closeModal(dom.stampModal, { restoreFocus: false });
    hooks.onOpen(exhibit.id);
  };
  dom.stampTicket.onclick = () => {
    closeModal(dom.stampModal, { restoreFocus: false });
    hooks.onOpen(exhibit.id, { ticket: true });
  };
  const galleryBtn = document.getElementById('stamp-view-gallery');
  if (galleryBtn) {
    galleryBtn.onclick = () => {
      closeModal(dom.stampModal, { restoreFocus: false });
      if (hooks.onGallery) hooks.onGallery(exhibit.id);
    };
  }
  dom.seal.classList.remove('is-stamped');
  dom.stampDialog.classList.remove('is-impact');
  dom.stampActions.classList.remove('is-visible');
  openModal(dom.stampModal);
  setTimeout(() => dom.seal.classList.add('is-stamped'), 180);
  setTimeout(() => dom.stampDialog.classList.add('is-impact'), 420);
  setTimeout(() => dom.stampActions.classList.add('is-visible'), 620);
}

function commitExhibit() {
  if (!validateStory()) return;
  const fields = readFields();
  if (desk.editingId) {
    const index = state.exhibits.findIndex((item) => item.id === desk.editingId);
    if (index === -1) {
      showToast('没有找到要修订的展品。');
      resetForm();
      return;
    }
    const prev = state.exhibits[index];
    const saved = commitArchive(() => {
      state.exhibits[index] = { ...prev, ...fields };
    });
    if (!saved) return;
    const savedId = prev.id;
    resetForm();
    showToast(`已修订 ${prev.catalogNo} 的馆藏详签。`);
    hooks.onEdited(savedId);
    return;
  }
  const created = {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    catalogNo: Catalog.formatCatalogNo(state.nextSequence),
    ...fields,
    tributes: 1,
    isBuiltIn: false,
    retiredAt: todayIsoDate()
  };
  const saved = commitArchive(() => {
    state.exhibits.unshift(created);
    state.nextSequence += 1;
  });
  if (!saved) return;
  resetForm();
  renderCounts();
  openStamp(created);
}

function drawCompressedImage(img) {
  const maxDim = 960;
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    if (width >= height) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#EEF2F4';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
  return {
    dataUrl,
    width: canvas.width,
    height: canvas.height,
    approxKb: Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024))
  };
}

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('请选择 JPG、PNG 或 WebP 图片。'));
      return;
    }
    const loadFromSrc = (src, cleanup) => {
      const img = new Image();
      img.onerror = () => {
        if (cleanup) cleanup();
        reject(new Error('无法解析这张图片。'));
      };
      img.onload = () => {
        try {
          resolve(drawCompressedImage(img));
        } catch (err) {
          reject(new Error('图片处理失败，请重试。'));
        } finally {
          if (cleanup) cleanup();
        }
      };
      img.src = src;
    };
    if (typeof URL !== 'undefined' && URL.createObjectURL) {
      const objectUrl = URL.createObjectURL(file);
      loadFromSrc(objectUrl, () => URL.revokeObjectURL(objectUrl));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('读取图片失败，请重试。'));
    reader.onload = () => loadFromSrc(reader.result);
    reader.readAsDataURL(file);
  });
}

async function handlePhoto(file) {
  if (!file) return;
  if (file.size > 12 * 1024 * 1024) {
    dom.fileInput.value = '';
    dom.uploadStatus.textContent = '照片超过 12 MB';
    showToast('这张照片超过 12 MB，请换一张小一些的。');
    return;
  }
  dom.uploadStatus.textContent = '正在压缩照片…';
  try {
    const result = await compressImageFile(file);
    desk.uploadedPhotoDataUrl = result.dataUrl;
    desk.mediaMode = 'upload';
    syncMedia();
    renderPreview();
    dom.uploadStatus.textContent = `已压缩为 ${result.width}×${result.height}，约 ${result.approxKb} KB`;
    dom.clearPhoto.hidden = false;
    scheduleDraftSave();
    showToast('照片已放上留影台。');
  } catch (err) {
    dom.uploadStatus.textContent = err.message || '图片处理失败';
    showToast(err.message || '图片处理失败，请重试。');
  }
}

function fillCategories() {
  const current = dom.category.value;
  dom.category.replaceChildren();
  Catalog.CATEGORIES.filter((cat) => cat !== '全部').forEach((cat) => {
    const option = document.createElement('option');
    option.value = cat;
    option.textContent = cat;
    dom.category.appendChild(option);
  });
  dom.category.value = Catalog.CATEGORIES.includes(current) ? current : Catalog.CATEGORIES[1];
}

function bootForm() {
  fillCategories();
  dom.endYear.value = String(CURRENT_YEAR);
  dom.startYear.value = String(Math.max(1950, CURRENT_YEAR - 4));
  updateDuration();
  updateCounts();
  const illusCategories = Catalog.CATEGORIES.filter((cat) => cat === '全部' || Catalog.ILLUSTRATIONS.some((item) => item.category === cat));
  illusCategories.forEach((cat) => {
    const count = cat === '全部' ? Catalog.ILLUSTRATIONS.length : Catalog.ILLUSTRATIONS.filter((item) => item.category === cat).length;
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'illus-filter-btn' + (cat === desk.illusFilter ? ' is-active' : '');
    chip.dataset.illusFilter = cat;
    chip.setAttribute('aria-pressed', cat === desk.illusFilter ? 'true' : 'false');
    chip.innerHTML = `<span>${escapeHtml(cat)}</span><em>${count}</em>`;
    chip.addEventListener('click', () => {
      desk.illusFilter = cat;
      applyIllusFilter();
      scheduleDraftSave();
    });
    dom.illusFilters.appendChild(chip);
  });
  illusCategories.filter((cat) => cat !== '全部').forEach((cat) => {
    const group = document.createElement('section');
    group.className = 'illus-group';
    group.dataset.illusCat = cat;
    const label = document.createElement('p');
    label.className = 'illus-group-label';
    label.textContent = cat;
    const grid = document.createElement('div');
    grid.className = 'illus-grid';
    Catalog.ILLUSTRATIONS.filter((item) => item.category === cat).forEach((illus) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'illus-option';
      btn.id = `illus-opt-${illus.id}`;
      btn.setAttribute('role', 'radio');
      btn.innerHTML = `${illus.svg.replace('<svg ', '<svg aria-hidden="true" ')}<span>${escapeHtml(illus.name)}</span>`;
      btn.addEventListener('click', () => selectIllustration(illus));
      grid.appendChild(btn);
    });
    group.appendChild(label);
    group.appendChild(grid);
    dom.illustrationPicker.appendChild(group);
  });
  dom.illustrationPicker.addEventListener('keydown', (event) => {
    const current = event.target.closest('.illus-option');
    if (!current) return;
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    const buttons = visibleIllustrations();
    const index = buttons.indexOf(current);
    if (index < 0) return;
    const grid = current.closest('.illus-grid');
    const cols = grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 1;
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % buttons.length;
    if (event.key === 'ArrowLeft') next = (index - 1 + buttons.length) % buttons.length;
    if (event.key === 'ArrowDown') next = Math.min(buttons.length - 1, index + cols);
    if (event.key === 'ArrowUp') next = Math.max(0, index - cols);
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = buttons.length - 1;
    if (next === index) return;
    event.preventDefault();
    const illus = Catalog.ILLUSTRATIONS.find((item) => `illus-opt-${item.id}` === buttons[next].id);
    if (illus) selectIllustration(illus, { focus: true });
  });
  renderPicker();
  Catalog.DESTINATIONS.forEach((dest, idx) => {
    const label = document.createElement('label');
    label.className = 'dest-option';
    label.innerHTML = `
      <input type="radio" name="destination" value="${escapeHtml(dest.value)}" ${dest.value === '安心告别' ? 'checked' : ''} />
      <span class="dest-card"><strong>${escapeHtml(dest.label)}</strong><small>${escapeHtml(dest.note)}</small></span>`;
    label.querySelector('input').id = `dest-opt-${idx}`;
    dom.destinations.appendChild(label);
  });
  syncMedia();
  renderPreview();
  renderStep();
  syncNextNo();
}

export function refreshCeremony() {
  syncNextNo();
  syncDraftMark();
}

export function startEdit(id) {
  const exhibit = findExhibit(id);
  if (!exhibit || exhibit.isBuiltIn) {
    showToast(exhibit ? '常设馆藏保留原文，不能修订。' : '没有找到要修订的展品。');
    return;
  }
  beginEdit(exhibit);
}

export function mountCeremony(nextHooks) {
  hooks = nextHooks;
  bootForm();
  restoreDraft();
  bindModalDismiss(dom.stampModal);

dom.stepper.addEventListener('click', (event) => {
  const button = event.target.closest('[data-step]');
  if (button) goToStep(parseInt(button.dataset.step, 10));
});
document.getElementById('btn-to-story').addEventListener('click', () => goToStep(2));
document.getElementById('btn-back-photo').addEventListener('click', () => goToStep(1));
document.getElementById('btn-to-review').addEventListener('click', () => goToStep(3));
document.getElementById('btn-back-story').addEventListener('click', () => goToStep(2));
document.getElementById('btn-cancel-edit').addEventListener('click', () => {
  const id = desk.editingId;
  resetForm();
  if (id) hooks.onEdited(id);
});
document.getElementById('btn-clear-draft').addEventListener('click', () => {
  resetForm();
  showToast('草稿已清空。');
});
dom.modeIllustration.addEventListener('click', () => {
  desk.mediaMode = 'illustration';
  syncMedia();
  renderPreview();
  scheduleDraftSave();
});
dom.modeUpload.addEventListener('click', () => {
  desk.mediaMode = 'upload';
  syncMedia();
  renderPreview();
  scheduleDraftSave();
});
dom.dropzone.addEventListener('click', () => dom.fileInput.click());
dom.dropzone.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    dom.fileInput.click();
  }
});
dom.fileInput.addEventListener('change', (event) => {
  const file = event.target.files && event.target.files[0];
  if (file) handlePhoto(file);
});
['dragenter', 'dragover'].forEach((name) => {
  dom.dropzone.addEventListener(name, (event) => {
    event.preventDefault();
    dom.dropzone.classList.add('is-dragover');
  });
});
['dragleave', 'drop'].forEach((name) => {
  dom.dropzone.addEventListener(name, (event) => {
    event.preventDefault();
    dom.dropzone.classList.remove('is-dragover');
  });
});
dom.dropzone.addEventListener('drop', (event) => {
  const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
  if (file) handlePhoto(file);
});
dom.clearPhoto.addEventListener('click', () => {
  desk.uploadedPhotoDataUrl = null;
  dom.fileInput.value = '';
  dom.uploadStatus.textContent = '已清除照片';
  dom.clearPhoto.hidden = true;
  renderPreview();
  scheduleDraftSave();
});
dom.name.addEventListener('input', () => {
  dom.name.classList.remove('is-invalid');
  updateCounts();
  renderPreview();
  scheduleDraftSave();
});
if (dom.eulogyPrompt) {
  dom.eulogyPrompt.addEventListener('click', () => {
    const current = dom.eulogy.value.trim();
    if (current && !EULOGY_PROMPTS.includes(current)) {
      showToast('已写下自己的话，清空后可再换开头。');
      dom.eulogy.focus();
      return;
    }
    promptIndex = (promptIndex + 1) % EULOGY_PROMPTS.length;
    dom.eulogy.value = EULOGY_PROMPTS[promptIndex];
    dom.eulogy.classList.remove('is-invalid');
    updateCounts();
    scheduleDraftSave();
    dom.eulogy.focus();
    dom.eulogy.setSelectionRange(dom.eulogy.value.length, dom.eulogy.value.length);
  });
}
dom.category.addEventListener('change', () => {
  desk.categoryTouched = true;
  scheduleDraftSave();
});
dom.startYear.addEventListener('input', () => {
  dom.startYear.classList.remove('is-invalid');
  updateDuration();
  scheduleDraftSave();
});
dom.endYear.addEventListener('input', () => {
  dom.endYear.classList.remove('is-invalid');
  updateDuration();
  scheduleDraftSave();
});
dom.highlight.addEventListener('input', () => {
  dom.highlight.classList.remove('is-invalid');
  updateCounts();
  scheduleDraftSave();
});
dom.eulogy.addEventListener('input', () => {
  dom.eulogy.classList.remove('is-invalid');
  updateCounts();
  scheduleDraftSave();
});
dom.destinations.addEventListener('change', () => scheduleDraftSave());
dom.form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (desk.ceremonyStep < 3) {
    goToStep(desk.ceremonyStep + 1);
    return;
  }
  commitExhibit();
});
window.addEventListener('beforeunload', (event) => {
  if (!draftPending()) return;
  saveDraftNow();
  event.preventDefault();
  event.returnValue = '';
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveDraftNow();
});
document.addEventListener('paste', (event) => {
  const ceremony = document.getElementById('view-ceremony');
  if (!ceremony || !ceremony.classList.contains('is-active')) return;
  if (document.querySelector('.modal-backdrop.is-open')) return;
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (!event.clipboardData) return;
  const item = Array.from(event.clipboardData.items || []).find((entry) => entry.type.startsWith('image/'));
  if (!item) return;
  const file = item.getAsFile();
  if (!file) return;
  desk.mediaMode = 'upload';
  syncMedia();
  if (desk.ceremonyStep !== 1) goToStep(1);
  handlePhoto(file);
});
}
