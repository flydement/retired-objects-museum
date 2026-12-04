import { escapeHtml } from './html.js';
import { bindModalDismiss, closeModal, openModal } from './modal.js';
import { Catalog, commitArchive, findExhibit, renderCounts, state, todayIsoDate } from './store.js';
import { showToast } from './toast.js';

const CURRENT_YEAR = new Date().getFullYear();
const desk = {
  mediaMode: 'illustration',
  selectedIllustrationId: Catalog.ILLUSTRATIONS[0].id,
  uploadedPhotoDataUrl: null,
  categoryTouched: false,
  ceremonyStep: 1,
  editingId: null
};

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
  countHighlight: document.getElementById('count-highlight'),
  countEulogy: document.getElementById('count-eulogy'),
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

function renderPicker() {
  dom.illustrationPicker.querySelectorAll('.illus-option').forEach((btn) => {
    const selected = btn.id === `illus-opt-${desk.selectedIllustrationId}`;
    btn.classList.toggle('is-selected', selected);
    btn.setAttribute('aria-checked', selected ? 'true' : 'false');
  });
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
  dom.countHighlight.textContent = `${dom.highlight.value.length}/240`;
  dom.countEulogy.textContent = `${dom.eulogy.value.length}/220`;
}

function clearInvalid() {
  [dom.name, dom.startYear, dom.endYear, dom.highlight, dom.eulogy].forEach((el) => el.classList.remove('is-invalid'));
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
  const anchor = document.querySelector('.ceremony-top');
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
      el.focus();
    }
    return false;
  };
  if (!name) return fail(dom.name, '请先写下这件旧物的名字。');
  if (!Number.isFinite(startYear) || !Number.isFinite(endYear) || startYear < 1950 || endYear > 2035) {
    return fail(dom.startYear, '年份请落在 1950 到 2035 之间。');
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
  syncMedia();
  renderPicker();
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
  renderPicker();
  renderPreview();
  updateDuration();
  updateCounts();
  syncNextNo();
  goToStep(2);
}

function openStamp(exhibit) {
  const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);
  dom.stampKicker.textContent = `已入馆 · ${exhibit.catalogNo}`;
  dom.stampName.textContent = exhibit.name;
  dom.stampMeta.textContent = `${exhibit.startYear} — ${exhibit.endYear} · 服役 ${dur.yearsLabel} · ${exhibit.destination}`;
  dom.stampExhibit.onclick = () => {
    closeModal(dom.stampModal);
    hooks.onOpen(exhibit.id);
  };
  dom.stampTicket.onclick = () => {
    closeModal(dom.stampModal);
    hooks.onOpen(exhibit.id, { ticket: true });
  };
  const galleryBtn = document.getElementById('stamp-view-gallery');
  if (galleryBtn) {
    galleryBtn.onclick = () => {
      closeModal(dom.stampModal);
      if (hooks.onGallery) hooks.onGallery();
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

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('请选择 JPG、PNG 或 WebP 图片。'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('读取图片失败，请重试。'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('无法解析这张图片。'));
      img.onload = () => {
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
        ctx.fillStyle = '#F4EFE4';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve({
          dataUrl,
          width: canvas.width,
          height: canvas.height,
          approxKb: Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024))
        });
      };
      img.src = reader.result;
    };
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
    showToast('照片已放上留影台。');
  } catch (err) {
    dom.uploadStatus.textContent = err.message || '图片处理失败';
    showToast(err.message || '图片处理失败，请重试。');
  }
}

function bootForm() {
  dom.endYear.value = String(CURRENT_YEAR);
  dom.startYear.value = String(Math.max(1950, CURRENT_YEAR - 4));
  updateDuration();
  updateCounts();
  Catalog.ILLUSTRATIONS.forEach((illus) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'illus-option' + (illus.id === desk.selectedIllustrationId ? ' is-selected' : '');
    btn.id = `illus-opt-${illus.id}`;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', illus.id === desk.selectedIllustrationId ? 'true' : 'false');
    btn.innerHTML = `${illus.svg}<span>${escapeHtml(illus.name)}</span>`;
    btn.addEventListener('click', () => {
      desk.selectedIllustrationId = illus.id;
      desk.mediaMode = 'illustration';
      if (!desk.categoryTouched && !desk.editingId && illus.category) dom.category.value = illus.category;
      syncMedia();
      renderPicker();
      renderPreview();
    });
    dom.illustrationPicker.appendChild(btn);
  });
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
dom.modeIllustration.addEventListener('click', () => {
  desk.mediaMode = 'illustration';
  syncMedia();
  renderPreview();
});
dom.modeUpload.addEventListener('click', () => {
  desk.mediaMode = 'upload';
  syncMedia();
  renderPreview();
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
});
dom.name.addEventListener('input', () => {
  dom.name.classList.remove('is-invalid');
  renderPreview();
});
dom.category.addEventListener('change', () => {
  desk.categoryTouched = true;
});
dom.startYear.addEventListener('input', () => {
  dom.startYear.classList.remove('is-invalid');
  updateDuration();
});
dom.endYear.addEventListener('input', () => {
  dom.endYear.classList.remove('is-invalid');
  updateDuration();
});
dom.highlight.addEventListener('input', () => {
  dom.highlight.classList.remove('is-invalid');
  updateCounts();
});
dom.eulogy.addEventListener('input', () => {
  dom.eulogy.classList.remove('is-invalid');
  updateCounts();
});
dom.form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (desk.ceremonyStep < 3) {
    goToStep(desk.ceremonyStep + 1);
    return;
  }
  commitExhibit();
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
