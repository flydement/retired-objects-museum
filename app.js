/**
 * 旧物退役博物馆 · 核心交互与纪念门票渲染引擎
 * Museum of Retired Objects — Application Logic & Canvas Ticket Engine
 */
(function () {
  'use strict';

  const Catalog = window.MuseumCatalog;
  if (!Catalog) {
    console.error('MuseumCatalog is not loaded.');
    return;
  }

  const STORAGE_KEY = 'retired_objects_museum_v1';
  const CURRENT_YEAR = new Date().getFullYear();

  /* ========================================================================
     Application State
     ======================================================================== */
  const state = {
    exhibits: [],
    nextSequence: 7,
    activeCategory: '全部',
    searchQuery: '',
    activeDetailId: null,
    activeTicketExhibit: null,
    lastRetiredExhibit: null,
    mediaMode: 'illustration', // 'illustration' | 'upload'
    selectedIllustrationId: Catalog.ILLUSTRATIONS[0].id,
    uploadedPhotoDataUrl: null,
    resetConfirmTimer: null,
    isResetArmed: false
  };

  /* ========================================================================
     DOM References
     ======================================================================== */
  const dom = {
    statTotalObjects: document.getElementById('stat-total-objects'),
    statTotalYears: document.getElementById('stat-total-years'),
    statTotalTributes: document.getElementById('stat-total-tributes'),
    archiveSummaryText: document.getElementById('archive-summary-text'),

    categoryTabs: document.getElementById('category-tabs'),
    searchInput: document.getElementById('gallery-search-input'),
    searchClear: document.getElementById('gallery-search-clear'),
    galleryCountLabel: document.getElementById('gallery-count-label'),
    galleryFilterLabel: document.getElementById('gallery-filter-label'),
    exhibitGrid: document.getElementById('exhibit-grid'),

    workbenchNextNo: document.getElementById('workbench-next-no'),
    modeIllustrationBtn: document.getElementById('mode-illustration-btn'),
    modeUploadBtn: document.getElementById('mode-upload-btn'),
    specimenPreview: document.getElementById('specimen-preview'),
    previewModeCaption: document.getElementById('preview-mode-caption'),
    previewTitleCaption: document.getElementById('preview-title-caption'),
    illustrationPanel: document.getElementById('illustration-panel'),
    illustrationPicker: document.getElementById('illustration-picker'),
    uploadPanel: document.getElementById('upload-panel'),
    photoDropzone: document.getElementById('photo-dropzone'),
    photoFileInput: document.getElementById('photo-file-input'),
    uploadStatusText: document.getElementById('upload-status-text'),
    btnClearPhoto: document.getElementById('btn-clear-photo'),

    retireForm: document.getElementById('retire-form'),
    inputName: document.getElementById('input-name'),
    inputCategory: document.getElementById('input-category'),
    inputStartYear: document.getElementById('input-start-year'),
    inputEndYear: document.getElementById('input-end-year'),
    durationReadoutValue: document.getElementById('duration-readout-value'),
    destinationGrid: document.getElementById('destination-grid'),
    inputHighlight: document.getElementById('input-highlight'),
    inputEulogy: document.getElementById('input-eulogy'),
    retireFormError: document.getElementById('retire-form-error'),

    btnExportJson: document.getElementById('btn-export-json'),
    btnImportJson: document.getElementById('btn-import-json'),
    importJsonInput: document.getElementById('import-json-input'),
    btnResetArchive: document.getElementById('btn-reset-archive'),

    detailModal: document.getElementById('detail-modal'),
    detailCloseBtn: document.getElementById('detail-close-btn'),
    detailArtFrame: document.getElementById('detail-art-frame'),
    detailCatalogNo: document.getElementById('detail-catalog-no'),
    detailHeaderNo: document.getElementById('detail-header-no'),
    detailCategory: document.getElementById('detail-category'),
    detailDestination: document.getElementById('detail-destination'),
    detailRetiredAt: document.getElementById('detail-retired-at'),
    detailCollectionType: document.getElementById('detail-collection-type'),
    detailTitle: document.getElementById('detail-title'),
    detailStartYear: document.getElementById('detail-start-year'),
    detailEndYear: document.getElementById('detail-end-year'),
    detailDurationText: document.getElementById('detail-duration-text'),
    detailHighlight: document.getElementById('detail-highlight'),
    detailEulogy: document.getElementById('detail-eulogy'),
    detailTributeBtn: document.getElementById('detail-tribute-btn'),
    detailTributeCount: document.getElementById('detail-tribute-count'),
    detailTributeFeedback: document.getElementById('detail-tribute-feedback'),
    detailTicketBtn: document.getElementById('detail-ticket-btn'),
    detailDeleteGroup: document.getElementById('detail-delete-group'),
    detailDeleteBtn: document.getElementById('detail-delete-btn'),
    detailDeleteConfirmBtn: document.getElementById('detail-delete-confirm-btn'),
    detailDeleteCancelBtn: document.getElementById('detail-delete-cancel-btn'),

    ticketModal: document.getElementById('ticket-modal'),
    ticketCloseBtn: document.getElementById('ticket-close-btn'),
    ticketModalTitle: document.getElementById('ticket-modal-title'),
    ticketCanvas: document.getElementById('ticket-canvas'),
    ticketBackBtn: document.getElementById('ticket-back-btn'),
    btnDownloadTicket: document.getElementById('btn-download-ticket'),

    stampModal: document.getElementById('stamp-modal'),
    stampDialog: document.getElementById('stamp-dialog'),
    stampKicker: document.getElementById('stamp-kicker'),
    stampObjectName: document.getElementById('stamp-object-name'),
    stampObjectMeta: document.getElementById('stamp-object-meta'),
    ceremonySeal: document.getElementById('ceremony-seal'),
    stampActions: document.getElementById('stamp-actions'),
    stampOpenTicketBtn: document.getElementById('stamp-open-ticket-btn'),
    stampViewGalleryBtn: document.getElementById('stamp-view-gallery-btn'),

    toastContainer: document.getElementById('toast-container')
  };

  /* ========================================================================
     Utilities
     ======================================================================== */
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cloneDefaults() {
    return Catalog.DEFAULT_EXHIBITS.map((item) => ({ ...item }));
  }

  function todayIsoDate() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function showToast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    dom.toastContainer.appendChild(el);
    requestAnimationFrame(() => {
      el.classList.add('is-shown');
    });
    setTimeout(() => {
      el.classList.remove('is-shown');
      setTimeout(() => el.remove(), 260);
    }, 3200);
  }

  function sanitizeExhibit(raw, fallbackSeq) {
    if (!raw || typeof raw !== 'object') return null;
    const name = String(raw.name || '').trim().slice(0, 48);
    if (!name) return null;

    const validCategories = Catalog.CATEGORIES.filter((c) => c !== '全部');
    const category = validCategories.includes(raw.category) ? raw.category : '纪念';

    const validDestinations = Catalog.DESTINATIONS.map((d) => d.value);
    const destination = validDestinations.includes(raw.destination) ? raw.destination : '安心告别';

    const startYear = Math.min(2035, Math.max(1950, Number(raw.startYear) || CURRENT_YEAR - 3));
    const endYear = Math.min(2035, Math.max(startYear, Number(raw.endYear) || CURRENT_YEAR));

    const validIllus = Catalog.ILLUSTRATIONS.some((i) => i.id === raw.illustrationId);
    const illustrationId = validIllus ? raw.illustrationId : Catalog.ILLUSTRATIONS[0].id;

    const photoDataUrl =
      typeof raw.photoDataUrl === 'string' && raw.photoDataUrl.startsWith('data:image/')
        ? raw.photoDataUrl
        : null;

    return {
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `item-${Date.now()}-${fallbackSeq}`,
      catalogNo:
        typeof raw.catalogNo === 'string' && /^NO\.\d{3,}$/.test(raw.catalogNo.trim())
          ? raw.catalogNo.trim()
          : Catalog.formatCatalogNo(fallbackSeq),
      name,
      category,
      startYear,
      endYear,
      destination,
      illustrationId,
      photoDataUrl,
      highlight: String(raw.highlight || '曾安静陪伴过一段珍贵的日常岁月。').trim().slice(0, 300),
      eulogy: String(raw.eulogy || '感谢这些年的默默相伴，请安心退役。').trim().slice(0, 300),
      tributes: Math.max(0, parseInt(raw.tributes, 10) || 0),
      isBuiltIn: Boolean(raw.isBuiltIn),
      retiredAt:
        typeof raw.retiredAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.retiredAt)
          ? raw.retiredAt
          : todayIsoDate()
    };
  }

  function extractMaxSequence(exhibits) {
    let maxSeq = 6;
    for (const item of exhibits) {
      const m = String(item.catalogNo || '').match(/NO\.(\d+)/);
      if (m) {
        const num = parseInt(m[1], 10);
        if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
      }
    }
    return maxSeq;
  }

  /* ========================================================================
     Persistence (localStorage)
     ======================================================================== */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        state.exhibits = cloneDefaults();
        state.nextSequence = 7;
        return;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.exhibits) && parsed.exhibits.length > 0) {
        const sanitized = parsed.exhibits
          .map((item, idx) => sanitizeExhibit(item, idx + 1))
          .filter(Boolean);
        if (sanitized.length > 0) {
          state.exhibits = sanitized;
          const computedNext = extractMaxSequence(sanitized) + 1;
          state.nextSequence = Math.max(computedNext, parseInt(parsed.nextSequence, 10) || computedNext);
          return;
        }
      }
    } catch (err) {
      console.warn('Failed to parse localStorage state, restoring defaults.', err);
    }
    state.exhibits = cloneDefaults();
    state.nextSequence = 7;
  }

  function saveState() {
    const payload = {
      version: 1,
      updatedAt: new Date().toISOString(),
      nextSequence: state.nextSequence,
      exhibits: state.exhibits
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (err) {
      console.error('Failed to persist state to localStorage:', err);
      showToast('本地存储空间不足，建议导出 JSON 备份后清理旧照片。');
      return false;
    }
  }

  /* ========================================================================
     Rendering: Stats, Filters, Exhibition Hall
     ======================================================================== */
  function renderStats() {
    const totalObjects = state.exhibits.length;
    const totalYears = state.exhibits.reduce((sum, item) => {
      return sum + Catalog.computeServiceDuration(item.startYear, item.endYear).years;
    }, 0);
    const totalTributes = state.exhibits.reduce((sum, item) => sum + (item.tributes || 0), 0);
    const customCount = state.exhibits.filter((e) => !e.isBuiltIn).length;

    dom.statTotalObjects.textContent = String(totalObjects);
    dom.statTotalYears.textContent = String(totalYears);
    dom.statTotalTributes.textContent = String(totalTributes);
    dom.workbenchNextNo.textContent = `NEXT ${Catalog.formatCatalogNo(state.nextSequence)}`;

    dom.archiveSummaryText.textContent =
      `当前馆内共陈列 ${totalObjects} 件旧物（含个人登记 ${customCount} 件），累计承载 ${totalYears} 年服役光阴与 ${totalTributes} 次温柔致敬。可随时导出 JSON 备份或从本地档案恢复。`;
  }

  function renderCategoryTabs() {
    dom.categoryTabs.innerHTML = '';
    Catalog.CATEGORIES.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'category-tab' + (state.activeCategory === cat ? ' is-active' : '');
      btn.id = `filter-cat-${cat}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', state.activeCategory === cat ? 'true' : 'false');
      btn.textContent = cat;
      btn.addEventListener('click', () => {
        state.activeCategory = cat;
        renderCategoryTabs();
        renderGallery();
      });
      dom.categoryTabs.appendChild(btn);
    });
  }

  function getFilteredExhibits() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.exhibits.filter((item) => {
      const matchesCat = state.activeCategory === '全部' || item.category === state.activeCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      const haystack = [
        item.catalogNo,
        item.name,
        item.category,
        item.destination,
        item.highlight,
        item.eulogy,
        String(item.startYear),
        String(item.endYear)
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  function renderExhibitVisualMarkup(exhibit) {
    if (exhibit.photoDataUrl) {
      return `<img src="${escapeHtml(exhibit.photoDataUrl)}" alt="${escapeHtml(exhibit.name)}" loading="lazy" />`;
    }
    const illus = Catalog.getIllustrationById(exhibit.illustrationId);
    return illus.svg;
  }

  function renderGallery() {
    const items = getFilteredExhibits();
    dom.galleryCountLabel.textContent = `SHOWING ${items.length} OF ${state.exhibits.length} EXHIBITS`;
    dom.galleryFilterLabel.textContent = `CATEGORY: ${state.activeCategory}`;

    dom.exhibitGrid.innerHTML = '';

    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-gallery';
      empty.innerHTML = `
        <p>展厅里暂未检索到符合「${escapeHtml(state.searchQuery || state.activeCategory)}」的旧物档案。</p>
        <button type="button" class="btn btn-outline btn-sm" id="btn-reset-gallery-filters">显示全部馆藏</button>
      `;
      dom.exhibitGrid.appendChild(empty);
      const resetBtn = empty.querySelector('#btn-reset-gallery-filters');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          state.activeCategory = '全部';
          state.searchQuery = '';
          dom.searchInput.value = '';
          dom.searchClear.hidden = true;
          renderCategoryTabs();
          renderGallery();
        });
      }
      return;
    }

    items.forEach((item) => {
      const dur = Catalog.computeServiceDuration(item.startYear, item.endYear);
      const card = document.createElement('article');
      card.className = 'exhibit-card';
      card.id = `exhibit-card-${item.id}`;
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `查看展品 ${item.catalogNo} ${item.name} 的详细馆签`);

      const personalBadge = !item.isBuiltIn ? '<span class="card-new-badge">个人入馆</span>' : '';

      card.innerHTML = `
        <div class="card-topbar">
          <span class="catalog-no">${escapeHtml(item.catalogNo)}</span>
          <span class="card-category">${escapeHtml(item.category)}</span>
        </div>
        <div class="card-stage">
          ${renderExhibitVisualMarkup(item)}
          ${personalBadge}
        </div>
        <div class="card-body">
          <h3 class="card-title">${escapeHtml(item.name)}</h3>
          <div class="card-meta">
            <span class="card-years">${item.startYear} — ${item.endYear} · 服役 ${escapeHtml(dur.yearsLabel)}</span>
            <span class="card-dest">${escapeHtml(item.destination)}</span>
          </div>
          <p class="card-eulogy">“${escapeHtml(item.eulogy)}”</p>
          <div class="card-footer">
            <span class="card-tribute-count" title="收到致敬次数">
              <span aria-hidden="true">❀</span>
              <span>${item.tributes}</span>
            </span>
            <span class="card-read-cue">翻阅详签 →</span>
          </div>
        </div>
      `;

      const openHandler = () => openDetailModal(item.id);
      card.addEventListener('click', openHandler);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openHandler();
        }
      });

      dom.exhibitGrid.appendChild(card);
    });
  }

  /* ========================================================================
     Retirement Ceremony Workbench
     ======================================================================== */
  function initWorkbenchControls() {
    // Populate default end year
    dom.inputEndYear.value = String(CURRENT_YEAR);
    dom.inputStartYear.value = String(Math.max(1950, CURRENT_YEAR - 4));
    updateDurationReadout();

    // Populate 8 built-in illustrations
    dom.illustrationPicker.innerHTML = '';
    Catalog.ILLUSTRATIONS.forEach((illus) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'illus-option' + (illus.id === state.selectedIllustrationId ? ' is-selected' : '');
      btn.id = `illus-opt-${illus.id}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', illus.id === state.selectedIllustrationId ? 'true' : 'false');
      btn.innerHTML = `${illus.svg}<span>${escapeHtml(illus.name)}</span>`;
      btn.addEventListener('click', () => {
        state.selectedIllustrationId = illus.id;
        state.mediaMode = 'illustration';
        syncMediaModeUI();
        renderIllustrationSelection();
        renderSpecimenPreview();
      });
      dom.illustrationPicker.appendChild(btn);
    });

    // Populate farewell destinations
    dom.destinationGrid.innerHTML = '';
    Catalog.DESTINATIONS.forEach((dest, idx) => {
      const label = document.createElement('label');
      label.className = 'dest-option';
      label.innerHTML = `
        <input
          type="radio"
          name="destination"
          id="dest-opt-${idx}"
          value="${escapeHtml(dest.value)}"
          ${dest.value === '安心告别' ? 'checked' : ''}
        />
        <span class="dest-card">
          <strong>${escapeHtml(dest.label)}</strong>
          <small>${escapeHtml(dest.note)}</small>
        </span>
      `;
      dom.destinationGrid.appendChild(label);
    });

    syncMediaModeUI();
    renderSpecimenPreview();
  }

  function renderIllustrationSelection() {
    const buttons = dom.illustrationPicker.querySelectorAll('.illus-option');
    buttons.forEach((btn) => {
      const isSelected = btn.id === `illus-opt-${state.selectedIllustrationId}`;
      btn.classList.toggle('is-selected', isSelected);
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
    });
  }

  function syncMediaModeUI() {
    const isUpload = state.mediaMode === 'upload';
    dom.modeIllustrationBtn.classList.toggle('is-active', !isUpload);
    dom.modeIllustrationBtn.setAttribute('aria-selected', !isUpload ? 'true' : 'false');
    dom.modeUploadBtn.classList.toggle('is-active', isUpload);
    dom.modeUploadBtn.setAttribute('aria-selected', isUpload ? 'true' : 'false');

    dom.illustrationPanel.hidden = isUpload;
    dom.uploadPanel.hidden = !isUpload;
  }

  function renderSpecimenPreview() {
    const usePhoto = state.mediaMode === 'upload' && state.uploadedPhotoDataUrl;
    if (usePhoto) {
      dom.specimenPreview.innerHTML = `<img src="${escapeHtml(state.uploadedPhotoDataUrl)}" alt="旧物照片预览" />`;
      dom.previewModeCaption.textContent = 'PHOTOGRAPHIC ARCHIVE';
    } else {
      const illus = Catalog.getIllustrationById(state.selectedIllustrationId);
      dom.specimenPreview.innerHTML = illus.svg;
      dom.previewModeCaption.textContent =
        state.mediaMode === 'upload' ? 'WAITING FOR PHOTO · DEFAULTING TO LINE ART' : 'STILL-LIFE LINE DRAWING';
    }
    const typedName = dom.inputName.value.trim();
    dom.previewTitleCaption.textContent = typedName || '未命名旧物';
  }

  function updateDurationReadout() {
    const start = parseInt(dom.inputStartYear.value, 10);
    const end = parseInt(dom.inputEndYear.value, 10);
    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      dom.durationReadoutValue.textContent = '请填写完整起止年份';
      return;
    }
    if (end < start) {
      dom.durationReadoutValue.textContent = '退役年份不能早于开始服役年份';
      return;
    }
    const dur = Catalog.computeServiceDuration(start, end);
    dom.durationReadoutValue.textContent = `服役 ${dur.yearsLabel} · ${dur.daysLabel}`;
  }

  /**
   * Compress uploaded photo with Canvas so it stays compact and safe in localStorage.
   */
  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type.startsWith('image/')) {
        reject(new Error('请选择 JPG、PNG 或 WebP 格式的图片文件。'));
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('读取图片失败，请重试。'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('无法解析该图片文件。'));
        img.onload = () => {
          const maxDim = 640;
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
          // Paint warm archival paper backdrop for transparent PNGs
          ctx.fillStyle = '#F7F4EC';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
          const approxKb = Math.max(1, Math.round((dataUrl.length * 3) / 4 / 1024));
          resolve({ dataUrl, width: canvas.width, height: canvas.height, approxKb });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handlePhotoUpload(file) {
    if (!file) return;
    dom.uploadStatusText.textContent = '正在通过 Canvas 等比压缩…';
    try {
      const result = await compressImageFile(file);
      state.uploadedPhotoDataUrl = result.dataUrl;
      state.mediaMode = 'upload';
      syncMediaModeUI();
      renderSpecimenPreview();
      dom.uploadStatusText.textContent = `已存档压缩：${result.width}×${result.height}px（约 ${result.approxKb} KB）`;
      dom.btnClearPhoto.hidden = false;
      showToast('旧物照片已自动压缩并置入留影台座。');
    } catch (err) {
      dom.uploadStatusText.textContent = err.message || '图片处理失败';
      showToast(err.message || '图片处理失败，请重试。');
    }
  }

  function handleRetireFormSubmit(event) {
    event.preventDefault();
    dom.retireFormError.textContent = '';

    const name = dom.inputName.value.trim();
    const category = dom.inputCategory.value;
    const startYear = parseInt(dom.inputStartYear.value, 10);
    const endYear = parseInt(dom.inputEndYear.value, 10);
    const destChecked = dom.retireForm.querySelector('input[name="destination"]:checked');
    const destination = destChecked ? destChecked.value : '安心告别';
    const highlight = dom.inputHighlight.value.trim();
    const eulogy = dom.inputEulogy.value.trim();

    if (!name) {
      dom.retireFormError.textContent = '请填写这件旧物的名称。';
      dom.inputName.focus();
      return;
    }
    if (!Number.isFinite(startYear) || !Number.isFinite(endYear) || startYear < 1950 || endYear > 2035) {
      dom.retireFormError.textContent = '请填写有效的开始服役年份与退役年份（1950–2035）。';
      dom.inputStartYear.focus();
      return;
    }
    if (endYear < startYear) {
      dom.retireFormError.textContent = '退役年份不能早于开始服役年份。';
      dom.inputEndYear.focus();
      return;
    }
    if (!highlight) {
      dom.retireFormError.textContent = '请记录一段它的高光瞬间。';
      dom.inputHighlight.focus();
      return;
    }
    if (!eulogy) {
      dom.retireFormError.textContent = '请写下送给它的退役感言。';
      dom.inputEulogy.focus();
      return;
    }

    const catalogNo = Catalog.formatCatalogNo(state.nextSequence);
    const newExhibit = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      catalogNo,
      name,
      category,
      startYear,
      endYear,
      destination,
      illustrationId: state.selectedIllustrationId,
      photoDataUrl: state.mediaMode === 'upload' ? state.uploadedPhotoDataUrl : null,
      highlight,
      eulogy,
      tributes: 1,
      isBuiltIn: false,
      retiredAt: todayIsoDate()
    };

    state.exhibits.unshift(newExhibit);
    state.nextSequence += 1;
    state.lastRetiredExhibit = newExhibit;

    // Ensure gallery shows the new item at the very first slot
    state.activeCategory = '全部';
    state.searchQuery = '';
    dom.searchInput.value = '';
    dom.searchClear.hidden = true;

    saveState();
    renderStats();
    renderCategoryTabs();
    renderGallery();

    // Reset form cleanly
    dom.retireForm.reset();
    dom.inputStartYear.value = String(Math.max(1950, CURRENT_YEAR - 4));
    dom.inputEndYear.value = String(CURRENT_YEAR);
    const defaultDest = dom.retireForm.querySelector('input[name="destination"][value="安心告别"]');
    if (defaultDest) defaultDest.checked = true;
    state.uploadedPhotoDataUrl = null;
    state.mediaMode = 'illustration';
    dom.photoFileInput.value = '';
    dom.uploadStatusText.textContent = '尚未上传照片';
    dom.btnClearPhoto.hidden = true;
    syncMediaModeUI();
    renderSpecimenPreview();
    updateDurationReadout();

    // Trigger ceremonial stamp accession overlay
    openStampCeremony(newExhibit);
  }

  /* ========================================================================
     Ceremonial Stamp Accession Overlay
     ======================================================================== */
  function openStampCeremony(exhibit) {
    const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);
    dom.stampKicker.textContent = `ACCESSION RECORDED · ${exhibit.catalogNo}`;
    dom.stampObjectName.textContent = exhibit.name;
    dom.stampObjectMeta.textContent = `${exhibit.startYear} — ${exhibit.endYear} · 服役 ${dur.yearsLabel} · 去向：${exhibit.destination}`;

    // Reset animations
    dom.ceremonySeal.classList.remove('is-stamped');
    dom.stampDialog.classList.remove('is-impact');
    dom.stampActions.classList.remove('is-visible');

    openModalElement(dom.stampModal);

    // Drop vermilion seal with tactile settle
    setTimeout(() => {
      dom.ceremonySeal.classList.add('is-stamped');
    }, 220);

    setTimeout(() => {
      dom.stampDialog.classList.add('is-impact');
    }, 460);

    setTimeout(() => {
      dom.stampActions.classList.add('is-visible');
    }, 640);
  }

  /* ========================================================================
     Modal Management & Exhibit Detail Plaque
     ======================================================================== */
  function openModalElement(modalEl) {
    modalEl.hidden = false;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        modalEl.classList.add('is-open');
      });
    });
    document.body.style.overflow = 'hidden';
  }

  function closeModalElement(modalEl) {
    modalEl.classList.remove('is-open');
    setTimeout(() => {
      if (!modalEl.classList.contains('is-open')) {
        modalEl.hidden = true;
      }
      const anyOpen = [dom.detailModal, dom.ticketModal, dom.stampModal].some((m) =>
        m.classList.contains('is-open')
      );
      if (!anyOpen) {
        document.body.style.overflow = '';
      }
    }, 240);
  }

  function resetDeleteConfirmUI() {
    dom.detailDeleteBtn.hidden = false;
    dom.detailDeleteConfirmBtn.hidden = true;
    dom.detailDeleteCancelBtn.hidden = true;
  }

  function openDetailModal(exhibitId) {
    const exhibit = state.exhibits.find((item) => item.id === exhibitId);
    if (!exhibit) return;

    state.activeDetailId = exhibit.id;
    const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);

    dom.detailArtFrame.innerHTML = `
      ${renderExhibitVisualMarkup(exhibit)}
      <span class="detail-seal-inline">已温柔退役</span>
    `;
    dom.detailCatalogNo.textContent = exhibit.catalogNo;
    dom.detailHeaderNo.textContent = exhibit.catalogNo;
    dom.detailCategory.textContent = exhibit.category;
    dom.detailDestination.textContent = exhibit.destination;
    dom.detailRetiredAt.textContent = exhibit.retiredAt;
    dom.detailCollectionType.textContent = exhibit.isBuiltIn ? '常设馆藏' : '个人入馆';
    dom.detailTitle.textContent = exhibit.name;
    dom.detailStartYear.textContent = String(exhibit.startYear);
    dom.detailEndYear.textContent = String(exhibit.endYear);
    dom.detailDurationText.textContent = `服役 ${dur.yearsLabel} · ${dur.daysLabel}`;
    dom.detailHighlight.textContent = exhibit.highlight;
    dom.detailEulogy.textContent = exhibit.eulogy;
    dom.detailTributeCount.textContent = String(exhibit.tributes);
    dom.detailTributeFeedback.textContent = '';
    dom.detailTributeBtn.classList.remove('is-pulsing');

    // Only custom exhibits can be deleted
    dom.detailDeleteGroup.hidden = Boolean(exhibit.isBuiltIn);
    resetDeleteConfirmUI();

    openModalElement(dom.detailModal);
  }

  function handleTributeClick() {
    if (!state.activeDetailId) return;
    const exhibit = state.exhibits.find((item) => item.id === state.activeDetailId);
    if (!exhibit) return;

    exhibit.tributes = (exhibit.tributes || 0) + 1;
    saveState();

    dom.detailTributeCount.textContent = String(exhibit.tributes);
    dom.detailTributeBtn.classList.add('is-pulsing');
    dom.detailTributeFeedback.textContent = '已轻放一枝素花，致敬这段安静的陪伴。';

    // Spawn floating botanical flower animation
    const blossom = document.createElement('span');
    blossom.className = 'floating-blossom';
    blossom.setAttribute('aria-hidden', 'true');
    blossom.textContent = '❀';
    dom.detailTributeBtn.appendChild(blossom);
    setTimeout(() => blossom.remove(), 920);

    renderStats();
    renderGallery();
  }

  function handleDeleteCustomExhibit() {
    if (!state.activeDetailId) return;
    const idx = state.exhibits.findIndex((item) => item.id === state.activeDetailId);
    if (idx === -1) return;
    const target = state.exhibits[idx];
    if (target.isBuiltIn) return;

    state.exhibits.splice(idx, 1);
    saveState();
    renderStats();
    renderGallery();
    closeModalElement(dom.detailModal);
    showToast(`已将 ${target.catalogNo}「${target.name}」移出个人馆藏。`);
  }

  /* ========================================================================
     High-Resolution Physical Museum Ticket Renderer (Canvas PNG)
     ======================================================================== */
  function createSeededRandom(seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return function next() {
      h += 0x6d2b79f5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function loadImageSafe(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function wrapTextLines(ctx, text, maxWidth, maxLines) {
    const chars = Array.from(String(text || '').replace(/\s+/g, ' ').trim());
    const lines = [];
    let current = '';

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const test = current + ch;
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = ch;
        if (lines.length === maxLines) {
          let last = lines[maxLines - 1];
          while (last.length > 1 && ctx.measureText(last + '…').width > maxWidth) {
            last = last.slice(0, -1);
          }
          lines[maxLines - 1] = last + '…';
          return lines;
        }
      } else {
        current = test;
      }
    }
    if (current && lines.length < maxLines) {
      lines.push(current);
    }
    return lines;
  }

  /**
   * Traces the die-cut physical museum ticket silhouette with rounded corners
   * and semicircular punch notches on left, right, and top/bottom of the tear-off line.
   */
  function traceTicketPath(ctx, w, h, stubX, cornerR, notchR) {
    const midY = h / 2;
    ctx.beginPath();
    // Top-left corner
    ctx.moveTo(cornerR, 0);
    // Top edge to perforation notch
    ctx.lineTo(stubX - notchR, 0);
    ctx.arc(stubX, 0, notchR, Math.PI, 0, true);
    // Top edge to top-right corner
    ctx.lineTo(w - cornerR, 0);
    ctx.quadraticCurveTo(w, 0, w, cornerR);
    // Right edge to side notch
    ctx.lineTo(w, midY - notchR);
    ctx.arc(w, midY, notchR, -Math.PI / 2, Math.PI / 2, true);
    // Right edge to bottom-right corner
    ctx.lineTo(w, h - cornerR);
    ctx.quadraticCurveTo(w, h, w - cornerR, h);
    // Bottom edge to perforation notch
    ctx.lineTo(stubX + notchR, h);
    ctx.arc(stubX, h, notchR, 0, Math.PI, true);
    // Bottom edge to bottom-left corner
    ctx.lineTo(cornerR, h);
    ctx.quadraticCurveTo(0, h, 0, h - cornerR);
    // Left edge to side notch
    ctx.lineTo(0, midY + notchR);
    ctx.arc(0, midY, notchR, Math.PI / 2, -Math.PI / 2, true);
    // Left edge back to top-left corner
    ctx.lineTo(0, cornerR);
    ctx.quadraticCurveTo(0, 0, cornerR, 0);
    ctx.closePath();
  }

  function drawVermilionSeal(ctx, cx, cy, rand) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);

    const size = 116;
    const half = size / 2;
    const red = '#B83B28';

    // Subtle ink wash backing
    ctx.fillStyle = 'rgba(184, 59, 40, 0.045)';
    ctx.fillRect(-half, -half, size, size);

    // Outer thick hanko border
    ctx.strokeStyle = 'rgba(184, 59, 40, 0.88)';
    ctx.lineWidth = 4;
    ctx.strokeRect(-half, -half, size, size);

    // Inner hairline border
    ctx.strokeStyle = 'rgba(184, 59, 40, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(-half + 7, -half + 7, size - 14, size - 14);

    // Seal characters
    ctx.fillStyle = red;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 24px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText('已温柔', 0, -18);
    ctx.font = '700 26px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText('退 役', 0, 14);

    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(184, 59, 40, 0.82)';
    ctx.fillText('ARCHIVED', 0, 39);

    // Subtle organic paper-ink break flecks so seal feels hand-stamped
    ctx.fillStyle = '#F5F1E8';
    for (let i = 0; i < 42; i++) {
      const fx = (rand() - 0.5) * size;
      const fy = (rand() - 0.5) * size;
      const r = 0.6 + rand() * 1.1;
      ctx.beginPath();
      ctx.arc(fx, fy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawVintageBarcode(ctx, x, y, w, h, seedStr) {
    const rand = createSeededRandom(seedStr + '-barcode');
    ctx.save();
    ctx.fillStyle = '#1C1B18';
    let cursor = x;
    const endX = x + w;
    while (cursor < endX - 2) {
      const barW = rand() > 0.62 ? 4 : rand() > 0.3 ? 2.2 : 1.2;
      const gapW = rand() > 0.68 ? 4.2 : 2.1;
      if (cursor + barW <= endX) {
        const barH = h - (rand() > 0.85 ? 5 : 0);
        ctx.fillRect(cursor, y, barW, barH);
      }
      cursor += barW + gapW;
    }
    ctx.restore();
  }

  async function renderTicketCanvas(exhibit) {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch (_) {
        // Proceed with available system fallback fonts
      }
    }

    const canvas = dom.ticketCanvas;
    const ctx = canvas.getContext('2d');
    const W = 1600;
    const H = 680;
    const STUB_X = 1152;
    const CORNER_R = 14;
    const NOTCH_R = 26;

    const rand = createSeededRandom(`${exhibit.catalogNo}-${exhibit.name}`);
    const dur = Catalog.computeServiceDuration(exhibit.startYear, exhibit.endYear);

    ctx.clearRect(0, 0, W, H);
    ctx.save();

    // 1. Clip to die-cut physical ticket silhouette
    traceTicketPath(ctx, W, H, STUB_X, CORNER_R, NOTCH_R);
    ctx.clip();

    // 2. Warm archival cotton paper gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#FAF7F0');
    bgGrad.addColorStop(0.55, '#F4EFE4');
    bgGrad.addColorStop(1, '#ECE5D6');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle archival cotton speckles & fine paper fibers
    for (let i = 0; i < 650; i++) {
      const px = rand() * W;
      const py = rand() * H;
      const alpha = 0.025 + rand() * 0.04;
      ctx.fillStyle = rand() > 0.45 ? `rgba(28,27,24,${alpha})` : `rgba(158,123,59,${alpha})`;
      ctx.fillRect(px, py, 1.3, 1.3);
    }
    ctx.strokeStyle = 'rgba(158, 123, 59, 0.06)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 40; i++) {
      const fx = rand() * W;
      const fy = rand() * H;
      const len = 8 + rand() * 18;
      const ang = rand() * Math.PI;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
      ctx.stroke();
    }

    // 3. Double architectural museum frames (Main body & Stub)
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 28, STUB_X - 64, H - 56);

    ctx.strokeStyle = 'rgba(158, 123, 59, 0.46)';
    ctx.lineWidth = 1;
    ctx.strokeRect(44, 36, STUB_X - 80, H - 72);

    ctx.strokeStyle = 'rgba(28, 27, 24, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(STUB_X + 28, 28, W - STUB_X - 64, H - 56);

    // 4. Vertical tear-off perforation line
    ctx.save();
    ctx.beginPath();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.34)';
    ctx.lineWidth = 1.6;
    ctx.moveTo(STUB_X, NOTCH_R + 6);
    ctx.lineTo(STUB_X, H - NOTCH_R - 6);
    ctx.stroke();
    ctx.restore();

    // 5. Main Ticket Header
    ctx.fillStyle = '#1C1B18';
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.font = '600 22px "Noto Serif SC", "Songti SC", serif';
    ctx.fillText('旧物退役博物馆  ·  温柔告别馆', 68, 82);

    ctx.fillStyle = '#6C6860';
    ctx.font = '400 13px "JetBrains Mono", monospace';
    ctx.fillText('MUSEUM OF RETIRED OBJECTS  /  COMMEMORATIVE PASS', 68, 105);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#9E7B3B';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText(exhibit.catalogNo, STUB_X - 58, 88);

    // Header divider hairline
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(68, 124);
    ctx.lineTo(STUB_X - 58, 124);
    ctx.stroke();

    // 6. Framed Specimen Artwork (Photo or Bespoke Still-Life SVG)
    const artX = 68;
    const artY = 152;
    const artW = 326;
    const artH = 344;

    ctx.fillStyle = '#FCFBF8';
    ctx.fillRect(artX, artY, artW, artH);
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(artX, artY, artW, artH);

    const innerPad = 16;
    const matX = artX + innerPad;
    const matY = artY + innerPad;
    const matW = artW - innerPad * 2;
    const matH = artH - 64;

    ctx.fillStyle = '#F5F1E7';
    ctx.fillRect(matX, matY, matW, matH);
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.1)';
    ctx.lineWidth = 1;
    ctx.strokeRect(matX, matY, matW, matH);

    const imgSrc = exhibit.photoDataUrl
      ? exhibit.photoDataUrl
      : Catalog.svgToDataUrl(Catalog.getIllustrationById(exhibit.illustrationId).svg);
    const loadedImg = await loadImageSafe(imgSrc);

    if (loadedImg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(matX + 1, matY + 1, matW - 2, matH - 2);
      ctx.clip();

      if (exhibit.photoDataUrl) {
        // Cover-crop uploaded photograph neatly inside mat
        const scale = Math.max(matW / loadedImg.width, matH / loadedImg.height);
        const drawW = loadedImg.width * scale;
        const drawH = loadedImg.height * scale;
        const drawX = matX + (matW - drawW) / 2;
        const drawY = matY + (matH - drawH) / 2;
        ctx.drawImage(loadedImg, drawX, drawY, drawW, drawH);
      } else {
        // Contain-center crisp minimalist still-life SVG illustration
        const pad = 16;
        const scale = Math.min((matW - pad * 2) / loadedImg.width, (matH - pad * 2) / loadedImg.height);
        const drawW = loadedImg.width * scale;
        const drawH = loadedImg.height * scale;
        const drawX = matX + (matW - drawW) / 2;
        const drawY = matY + (matH - drawH) / 2;
        ctx.drawImage(loadedImg, drawX, drawY, drawW, drawH);
      }
      ctx.restore();
    }

    // Caption inside mat frame
    ctx.fillStyle = '#6C6860';
    ctx.textAlign = 'center';
    ctx.font = '400 13px "JetBrains Mono", monospace';
    ctx.fillText(`SPECIMEN ${exhibit.catalogNo}  ·  ${exhibit.category}`, artX + artW / 2, artY + artH - 18);

    // 7. Right Editorial Text Column in Main Ticket
    const colX = 434;
    const colMaxW = STUB_X - colX - 66;

    // Category & Destination subtitle
    ctx.textAlign = 'left';
    ctx.fillStyle = '#9E7B3B';
    ctx.font = '500 15px "Noto Sans SC", sans-serif';
    ctx.fillText(`馆藏分类：${exhibit.category}   ·   告别去向：${exhibit.destination}`, colX, 178);

    // Exhibit Title (1-2 lines)
    ctx.fillStyle = '#1C1B18';
    ctx.font = '600 36px "Noto Serif SC", "Songti SC", serif';
    const titleLines = wrapTextLines(ctx, exhibit.name, colMaxW, 2);
    let cursorY = 230;
    titleLines.forEach((line) => {
      ctx.fillText(line, colX, cursorY);
      cursorY += 48;
    });

    // Service Timeline Brass Strip
    const barY = cursorY + 4;
    ctx.fillStyle = 'rgba(158, 123, 59, 0.1)';
    ctx.fillRect(colX, barY, colMaxW, 44);
    ctx.fillStyle = '#9E7B3B';
    ctx.fillRect(colX, barY, 4, 44);

    ctx.fillStyle = '#1C1B18';
    ctx.font = '500 17px "JetBrains Mono", "Noto Sans SC", monospace';
    ctx.fillText(
      `${exhibit.startYear} — ${exhibit.endYear}   |   服役 ${dur.yearsLabel}（${dur.daysLabel}）`,
      colX + 18,
      barY + 28
    );

    // Poignant Farewell Eulogy Quote
    const quoteTop = barY + 80;
    ctx.fillStyle = '#6C6860';
    ctx.font = '400 13px "JetBrains Mono", monospace';
    ctx.fillText('FAREWELL NOTE · 退役感言', colX, quoteTop);

    ctx.fillStyle = '#2F2D28';
    ctx.font = '400 20px "Noto Serif SC", "Songti SC", serif';
    const eulogyLines = wrapTextLines(ctx, `“${exhibit.eulogy}”`, colMaxW - 24, 4);
    let qY = quoteTop + 36;
    eulogyLines.forEach((line) => {
      ctx.fillText(line, colX, qY);
      qY += 34;
    });

    // 8. Main Ticket Footer Strip
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(68, H - 96);
    ctx.lineTo(STUB_X - 58, H - 96);
    ctx.stroke();

    ctx.fillStyle = '#6C6860';
    ctx.font = '400 14px "Noto Serif SC", serif';
    ctx.fillText('物尽其用，温柔道别 · 凭此券留念一段安静陪伴的岁月', 68, H - 62);

    ctx.textAlign = 'right';
    ctx.font = '400 13px "JetBrains Mono", monospace';
    ctx.fillText(`ARCHIVED ${exhibit.retiredAt}`, STUB_X - 58, H - 62);

    // 9. Vermilion Seal Stamp overlapping lower right of main ticket
    drawVermilionSeal(ctx, STUB_X - 134, H - 186, rand);

    // 10. Right Tear-Off Stub
    const stubLeft = STUB_X + 54;
    const stubRight = W - 58;
    const stubCenter = (stubLeft + stubRight) / 2;
    const stubInnerW = stubRight - stubLeft;

    ctx.textAlign = 'center';
    ctx.fillStyle = '#9E7B3B';
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText('ARCHIVE STUB · 纪念副券', stubCenter, 76);

    ctx.fillStyle = '#1C1B18';
    ctx.font = '500 42px "JetBrains Mono", monospace';
    ctx.fillText(exhibit.catalogNo, stubCenter, 134);

    ctx.strokeStyle = 'rgba(28, 27, 24, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(stubLeft, 158);
    ctx.lineTo(stubRight, 158);
    ctx.stroke();

    // Structured stub metadata rows
    const stubNameLines = wrapTextLines(ctx, exhibit.name, stubInnerW - 72, 1);
    const metaRows = [
      ['品名', stubNameLines[0] || exhibit.name],
      ['分类', exhibit.category],
      ['服役', `${exhibit.startYear}–${exhibit.endYear}`],
      ['时长', dur.yearsLabel],
      ['去向', exhibit.destination],
      ['日期', exhibit.retiredAt]
    ];

    let rowY = 200;
    metaRows.forEach(([label, val]) => {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6C6860';
      ctx.font = '400 14px "Noto Sans SC", sans-serif';
      ctx.fillText(label, stubLeft, rowY);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#1C1B18';
      ctx.font = '500 15px "Noto Serif SC", serif';
      ctx.fillText(val, stubRight, rowY);

      ctx.strokeStyle = 'rgba(28, 27, 24, 0.08)';
      ctx.beginPath();
      ctx.moveTo(stubLeft, rowY + 14);
      ctx.lineTo(stubRight, rowY + 14);
      ctx.stroke();

      rowY += 42;
    });

    // Vintage deterministic barcode
    const barcodeY = 468;
    drawVintageBarcode(ctx, stubLeft + 6, barcodeY, stubInnerW - 12, 86, `${exhibit.catalogNo}-${exhibit.retiredAt}`);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#413F3A';
    ctx.font = '400 13px "JetBrains Mono", monospace';
    const serialCode = `MRO-${exhibit.endYear}-${exhibit.catalogNo.replace('NO.', '')}-FAREWELL`;
    ctx.fillText(serialCode, stubCenter, barcodeY + 108);

    ctx.fillStyle = '#6C6860';
    ctx.font = '400 12px "Noto Serif SC", serif';
    ctx.fillText('旧物退役博物馆印制', stubCenter, H - 56);

    ctx.restore();

    // Outer subtle outline around die-cut ticket silhouette
    ctx.save();
    traceTicketPath(ctx, W, H, STUB_X, CORNER_R, NOTCH_R);
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.28)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  async function openTicketModal(exhibit) {
    if (!exhibit) return;
    state.activeTicketExhibit = exhibit;
    dom.ticketModalTitle.textContent = `${exhibit.catalogNo} · ${exhibit.name}`;
    openModalElement(dom.ticketModal);
    await renderTicketCanvas(exhibit);
  }

  function downloadCurrentTicket() {
    if (!state.activeTicketExhibit) return;
    const exhibit = state.activeTicketExhibit;
    try {
      const url = dom.ticketCanvas.toDataURL('image/png');
      const a = document.createElement('a');
      const safeName = exhibit.name.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 20);
      a.href = url;
      a.download = `旧物退役纪念门票_${exhibit.catalogNo}_${safeName}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      showToast(`已保存 ${exhibit.catalogNo} 实体感纪念门票（PNG）。`);
    } catch (err) {
      console.error('Ticket PNG export failed:', err);
      showToast('纪念门票导出失败，请重试。');
    }
  }

  /* ========================================================================
     Archival Backup (JSON Export / Import / Reset)
     ======================================================================== */
  function handleExportJson() {
    const payload = {
      museum: '旧物退役博物馆 · Museum of Retired Objects',
      version: 1,
      exportedAt: new Date().toISOString(),
      nextSequence: state.nextSequence,
      exhibits: state.exhibits
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `retired-objects-museum-backup-${todayIsoDate().replace(/-/g, '')}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('已导出个人馆藏 JSON 档案备份。');
  }

  function handleImportJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = () => showToast('读取备份文件失败，请检查文件格式。');
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ''));
        const list = Array.isArray(parsed) ? parsed : parsed.exhibits;
        if (!Array.isArray(list) || list.length === 0) {
          showToast('备份文件中未找到有效的馆藏记录。');
          return;
        }
        const sanitized = list
          .map((item, idx) => sanitizeExhibit(item, idx + 1))
          .filter(Boolean);
        if (sanitized.length === 0) {
          showToast('备份记录格式无效，已取消导入。');
          return;
        }
        state.exhibits = sanitized;
        const maxSeq = extractMaxSequence(sanitized);
        state.nextSequence = Math.max(maxSeq + 1, parseInt(parsed.nextSequence, 10) || maxSeq + 1);
        state.activeCategory = '全部';
        state.searchQuery = '';
        dom.searchInput.value = '';
        dom.searchClear.hidden = true;

        saveState();
        renderStats();
        renderCategoryTabs();
        renderGallery();
        showToast(`已成功恢复 ${sanitized.length} 件馆藏旧物档案。`);
      } catch (err) {
        console.error('JSON import parse error:', err);
        showToast('无法解析 JSON 文件，请确认选择的是本馆导出的备份。');
      } finally {
        dom.importJsonInput.value = '';
      }
    };
    reader.readAsText(file, 'utf-8');
  }

  function handleResetArchiveClick() {
    if (!state.isResetArmed) {
      state.isResetArmed = true;
      dom.btnResetArchive.textContent = '再次点击确认恢复默认';
      dom.btnResetArchive.classList.add('btn-danger-outline');
      clearTimeout(state.resetConfirmTimer);
      state.resetConfirmTimer = setTimeout(() => {
        state.isResetArmed = false;
        dom.btnResetArchive.textContent = '恢复默认馆藏';
        dom.btnResetArchive.classList.remove('btn-danger-outline');
      }, 4200);
      return;
    }

    clearTimeout(state.resetConfirmTimer);
    state.isResetArmed = false;
    dom.btnResetArchive.textContent = '恢复默认馆藏';
    dom.btnResetArchive.classList.remove('btn-danger-outline');

    state.exhibits = cloneDefaults();
    state.nextSequence = 7;
    state.activeCategory = '全部';
    state.searchQuery = '';
    dom.searchInput.value = '';
    dom.searchClear.hidden = true;

    saveState();
    renderStats();
    renderCategoryTabs();
    renderGallery();
    showToast('已恢复默认 6 件常设馆藏展品。');
  }

  /* ========================================================================
     Event Binding
     ======================================================================== */
  function bindEvents() {
    // Search input
    dom.searchInput.addEventListener('input', () => {
      state.searchQuery = dom.searchInput.value;
      dom.searchClear.hidden = state.searchQuery.length === 0;
      renderGallery();
    });

    dom.searchClear.addEventListener('click', () => {
      state.searchQuery = '';
      dom.searchInput.value = '';
      dom.searchClear.hidden = true;
      dom.searchInput.focus();
      renderGallery();
    });

    // Workbench media mode tabs
    dom.modeIllustrationBtn.addEventListener('click', () => {
      state.mediaMode = 'illustration';
      syncMediaModeUI();
      renderSpecimenPreview();
    });

    dom.modeUploadBtn.addEventListener('click', () => {
      state.mediaMode = 'upload';
      syncMediaModeUI();
      renderSpecimenPreview();
    });

    // Photo dropzone click, keyboard & drag-drop
    dom.photoDropzone.addEventListener('click', () => dom.photoFileInput.click());
    dom.photoDropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        dom.photoFileInput.click();
      }
    });

    dom.photoFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handlePhotoUpload(file);
    });

    ['dragenter', 'dragover'].forEach((evt) => {
      dom.photoDropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dom.photoDropzone.classList.add('is-dragover');
      });
    });

    ['dragleave', 'drop'].forEach((evt) => {
      dom.photoDropzone.addEventListener(evt, (e) => {
        e.preventDefault();
        dom.photoDropzone.classList.remove('is-dragover');
      });
    });

    dom.photoDropzone.addEventListener('drop', (e) => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handlePhotoUpload(file);
    });

    dom.btnClearPhoto.addEventListener('click', () => {
      state.uploadedPhotoDataUrl = null;
      dom.photoFileInput.value = '';
      dom.uploadStatusText.textContent = '已清除照片';
      dom.btnClearPhoto.hidden = true;
      renderSpecimenPreview();
    });

    // Live form previews
    dom.inputName.addEventListener('input', renderSpecimenPreview);
    dom.inputStartYear.addEventListener('input', updateDurationReadout);
    dom.inputEndYear.addEventListener('input', updateDurationReadout);
    dom.retireForm.addEventListener('submit', handleRetireFormSubmit);

    // Detail modal events
    dom.detailCloseBtn.addEventListener('click', () => closeModalElement(dom.detailModal));
    dom.detailModal.addEventListener('click', (e) => {
      if (e.target === dom.detailModal) closeModalElement(dom.detailModal);
    });
    dom.detailTributeBtn.addEventListener('click', handleTributeClick);
    dom.detailTicketBtn.addEventListener('click', () => {
      const exhibit = state.exhibits.find((item) => item.id === state.activeDetailId);
      if (exhibit) {
        closeModalElement(dom.detailModal);
        setTimeout(() => openTicketModal(exhibit), 250);
      }
    });

    dom.detailDeleteBtn.addEventListener('click', () => {
      dom.detailDeleteBtn.hidden = true;
      dom.detailDeleteConfirmBtn.hidden = false;
      dom.detailDeleteCancelBtn.hidden = false;
    });
    dom.detailDeleteCancelBtn.addEventListener('click', resetDeleteConfirmUI);
    dom.detailDeleteConfirmBtn.addEventListener('click', handleDeleteCustomExhibit);

    // Ticket modal events
    dom.ticketCloseBtn.addEventListener('click', () => closeModalElement(dom.ticketModal));
    dom.ticketBackBtn.addEventListener('click', () => closeModalElement(dom.ticketModal));
    dom.ticketModal.addEventListener('click', (e) => {
      if (e.target === dom.ticketModal) closeModalElement(dom.ticketModal);
    });
    dom.btnDownloadTicket.addEventListener('click', downloadCurrentTicket);

    // Stamp ceremony overlay events
    dom.stampModal.addEventListener('click', (e) => {
      if (e.target === dom.stampModal) closeModalElement(dom.stampModal);
    });
    dom.stampOpenTicketBtn.addEventListener('click', () => {
      closeModalElement(dom.stampModal);
      if (state.lastRetiredExhibit) {
        setTimeout(() => openTicketModal(state.lastRetiredExhibit), 250);
      }
    });
    dom.stampViewGalleryBtn.addEventListener('click', () => {
      closeModalElement(dom.stampModal);
      const gallery = document.getElementById('gallery-section');
      if (gallery) {
        gallery.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    // Archive backup & stewardship
    dom.btnExportJson.addEventListener('click', handleExportJson);
    dom.btnImportJson.addEventListener('click', () => dom.importJsonInput.click());
    dom.importJsonInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleImportJsonFile(file);
    });
    dom.btnResetArchive.addEventListener('click', handleResetArchiveClick);

    // Global ESC to close open modals
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (dom.ticketModal.classList.contains('is-open')) {
        closeModalElement(dom.ticketModal);
      } else if (dom.stampModal.classList.contains('is-open')) {
        closeModalElement(dom.stampModal);
      } else if (dom.detailModal.classList.contains('is-open')) {
        closeModalElement(dom.detailModal);
      }
    });
  }

  /* ========================================================================
     Bootstrap
     ======================================================================== */
  function init() {
    loadState();
    initWorkbenchControls();
    renderStats();
    renderCategoryTabs();
    renderGallery();
    bindEvents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
