const STORAGE_KEY = "page-save-bookmarks";
const THEME_KEY = "page-save-theme";
const LANG_KEY = "page-save-language";
const MAX_TITLE_LENGTH = 80;
const COLLAPSED_COMMENT_LENGTH = 90;

let bookmarks = loadBookmarks();
let currentMode = "add";
let searchQuery = "";
let editingBookmarkId = null;
let currentScreenshot = null;
let currentScreenshotSize = null;
let currentLanguage = localStorage.getItem(LANG_KEY) || "ru";
let cropPosition = { x: 50, y: 50 };
let dragState = null;

const translations = {
  ru: {
    appTitle: "Мои закладки",
    toggleTheme: "Переключить тему",
    lightTheme: "Включить светлую тему",
    darkTheme: "Включить тёмную тему",
    close: "Закрыть",
    addMode: "Добавить",
    savedMode: "Сохранённые",
    urlLabel: "Ссылка",
    currentTab: "Текущая вкладка",
    titleLabel: "Название",
    titlePlaceholder: "Название страницы",
    titleWarning: `Название не должно быть длиннее ${MAX_TITLE_LENGTH} символов.`,
    commentLabel: "Комментарий",
    commentPlaceholder: "Для чего нужна эта закладка?",
    screenshotSection: "Скриншот страницы",
    screenshotPlaceholder: "Скриншот появится здесь",
    screenshotButton: "Скриншот сайта",
    screenshotHint: "Сделать снимок текущей вкладки",
    uploadImage: "Выбрать изображение",
    zoomLabel: "Масштаб",
    cropHelp: "Потяните изображение в превью, чтобы выбрать область.",
    clearImage: "Убрать изображение",
    saveBookmark: "Сохранить закладку",
    updateBookmark: "Обновить закладку",
    searchPlaceholder: "Поиск по закладкам...",
    screenshotFallback: "Скриншот",
    untitledPage: "Без названия",
    noComment: "Комментария пока нет.",
    showMore: "Показать полностью",
    showLess: "Свернуть",
    showFullTitle: "Развернуть название",
    hideFullTitle: "Свернуть название",
    edit: "Редактировать",
    editTitle: "Редактировать",
    delete: "2x Удалить",
    deleteTitle: "Двойной клик для удаления",
    open: "Открыть",
    emptySearch: "Закладки не найдены.",
    emptySaved: "Пока нет сохранённых закладок.",
    exampleTitle: "Пример страницы",
  },
  en: {
    appTitle: "My bookmarks",
    toggleTheme: "Toggle theme",
    lightTheme: "Switch to light theme",
    darkTheme: "Switch to dark theme",
    close: "Close",
    addMode: "Add",
    savedMode: "Saved",
    urlLabel: "Link",
    currentTab: "Current tab",
    titleLabel: "Title",
    titlePlaceholder: "Page title",
    titleWarning: `Title must be ${MAX_TITLE_LENGTH} characters or less.`,
    commentLabel: "Comment",
    commentPlaceholder: "Why do you need this bookmark?",
    screenshotSection: "Page screenshot",
    screenshotPlaceholder: "Screenshot will appear here",
    screenshotButton: "Site screenshot",
    screenshotHint: "Capture the current tab",
    uploadImage: "Choose image",
    zoomLabel: "Zoom",
    cropHelp: "Drag the image in the preview to choose the area.",
    clearImage: "Remove image",
    saveBookmark: "Save bookmark",
    updateBookmark: "Update bookmark",
    searchPlaceholder: "Search bookmarks...",
    screenshotFallback: "Screenshot",
    untitledPage: "Untitled page",
    noComment: "No comment yet.",
    showMore: "Show more",
    showLess: "Show less",
    showFullTitle: "Expand title",
    hideFullTitle: "Collapse title",
    edit: "Edit",
    editTitle: "Edit",
    delete: "2x Delete",
    deleteTitle: "Double-click to delete",
    open: "Open",
    emptySearch: "No bookmarks found.",
    emptySaved: "No bookmarks saved yet.",
    exampleTitle: "Example page",
  },
};

if (!translations[currentLanguage]) {
  currentLanguage = "ru";
}

const addModeBtn = document.getElementById("add-mode-btn");
const savedModeBtn = document.getElementById("saved-mode-btn");
const addModeView = document.querySelector(".add-view");
const savedModeView = document.querySelector(".saved-view");

const bookmarkForm = document.querySelector(".bookmark-form");
const urlInput = document.getElementById("url-input");
const titleInput = document.getElementById("title-input");
const titleWarning = document.getElementById("title-warning");
const commentInput = document.getElementById("comment-input");
const searchInput = document.getElementById("search-input");
const currentTabBtn = document.getElementById("current-tab-btn");
const bookmarksList = document.getElementById("bookmarks-list");
const charCount = document.querySelector(".char-count");
const saveBtn = document.getElementById("save-btn");
const themeBtn = document.getElementById("theme-btn");
const langBtn = document.getElementById("lang-btn");
const closeBtn = document.getElementById("close-btn");
const screenshotBtn = document.getElementById("screenshot-btn");
const screenshotPreview = document.getElementById("screenshot-preview");
const imageInput = document.getElementById("image-input");
const cropControls = document.getElementById("crop-controls");
const cropZoom = document.getElementById("crop-zoom");
const clearScreenshotBtn = document.getElementById("clear-screenshot-btn");

function loadBookmarks() {
  const savedBookmarks = localStorage.getItem(STORAGE_KEY);

  if (!savedBookmarks) {
    return [];
  }

  try {
    const parsedBookmarks = JSON.parse(savedBookmarks);

    if (!Array.isArray(parsedBookmarks)) {
      return [];
    }

    return parsedBookmarks.map((bookmark) => ({
      id: bookmark.id || createId(),
      url: bookmark.url || "",
      title: bookmark.title || "",
      comment: bookmark.comment || "",
      screenshot: bookmark.screenshot || null,
    }));
  } catch (error) {
    console.warn("Could not read saved bookmarks", error);
    return [];
  }
}

function saveBookmarks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookmarks));
}

function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function t(key) {
  return translations[currentLanguage][key] || translations.ru[key] || key;
}

function applyLanguage() {
  document.documentElement.lang = currentLanguage;
  langBtn.textContent = currentLanguage.toUpperCase();

  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    element.placeholder = t(element.dataset.i18nPlaceholder);
  });

  document.querySelectorAll("[data-i18n-aria]").forEach((element) => {
    element.setAttribute("aria-label", t(element.dataset.i18nAria));
  });

  saveBtn.textContent = editingBookmarkId ? t("updateBookmark") : t("saveBookmark");
  applyTheme(localStorage.getItem(THEME_KEY) || "light");
  renderScreenshotPreview();
  renderBookmarks();
}

function toggleLanguage() {
  currentLanguage = currentLanguage === "ru" ? "en" : "ru";
  localStorage.setItem(LANG_KEY, currentLanguage);
  applyLanguage();
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.classList.toggle("dark-theme", isDark);
  document.body.classList.toggle("dark-theme", isDark);
  themeBtn.textContent = isDark ? "☾" : "☀";
  themeBtn.setAttribute("aria-label", isDark ? t("lightTheme") : t("darkTheme"));
}

function toggleTheme() {
  const nextTheme = document.body.classList.contains("dark-theme") ? "light" : "dark";
  localStorage.setItem(THEME_KEY, nextTheme);
  applyTheme(nextTheme);
}

function switchMode(mode) {
  currentMode = mode;

  const isAddMode = currentMode === "add";

  addModeView.classList.toggle("hidden", !isAddMode);
  savedModeView.classList.toggle("hidden", isAddMode);
  document.body.classList.toggle("saved-mode", !isAddMode);

  addModeBtn.classList.toggle("active", isAddMode);
  savedModeBtn.classList.toggle("active", !isAddMode);
}

function createBookmark() {
  return {
    id: editingBookmarkId || createId(),
    url: urlInput.value.trim(),
    title: normalizeTitle(titleInput.value),
    comment: commentInput.value.trim(),
    screenshot: currentScreenshot,
  };
}

function getVisibleBookmarks() {
  const normalizedSearch = searchQuery.toLowerCase().trim();

  if (!normalizedSearch) {
    return bookmarks;
  }

  return bookmarks.filter((bookmark) => {
    const title = bookmark.title.toLowerCase();
    const url = bookmark.url.toLowerCase();
    const comment = bookmark.comment.toLowerCase();

    return (
      title.includes(normalizedSearch) ||
      url.includes(normalizedSearch) ||
      comment.includes(normalizedSearch)
    );
  });
}

function normalizeTitle(value) {
  return value.trim().slice(0, MAX_TITLE_LENGTH);
}

function updateTitleWarning() {
  const isTooLong = titleInput.value.trim().length > MAX_TITLE_LENGTH;
  titleWarning.classList.toggle("hidden", !isTooLong);
}

function createExternalLinkIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "external-link-icon");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");

  const box = document.createElementNS("http://www.w3.org/2000/svg", "path");
  box.setAttribute("d", "M9 5H6.8C5.25 5 4 6.25 4 7.8v9.4C4 18.75 5.25 20 6.8 20h9.4c1.55 0 2.8-1.25 2.8-2.8V15");

  const arrow = document.createElementNS("http://www.w3.org/2000/svg", "path");
  arrow.setAttribute("d", "M13 4h7v7M20 4 10 14");

  svg.append(box, arrow);

  return svg;
}

function createChevronIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M7 10l5 5 5-5");

  svg.append(path);

  return svg;
}

function hasTitleOverflow(title) {
  if (!title.classList.contains("is-collapsed")) {
    return false;
  }

  const collapsedHeight = title.getBoundingClientRect().height;

  title.classList.remove("is-collapsed");
  const fullHeight = title.getBoundingClientRect().height;
  title.classList.add("is-collapsed");

  return fullHeight > collapsedHeight + 1;
}

function updateTitleExpandButton(title, button) {
  const update = () => {
    const shouldShow = hasTitleOverflow(title);
    button.classList.toggle("hidden", !shouldShow);
  };

  requestAnimationFrame(update);
  setTimeout(update, 80);
  setTimeout(update, 240);
}

function createBookmarkCard(bookmark) {
  const card = document.createElement("li");
  card.className = "bookmark-card";
  card.dataset.bookmarkId = bookmark.id;

  const preview = document.createElement("div");
  preview.className = "bookmark-preview";

  if (bookmark.screenshot) {
    const previewImage = document.createElement("img");
    previewImage.src = bookmark.screenshot;
    previewImage.alt = "";
    preview.append(previewImage);
  } else {
    const previewText = document.createElement("span");
    previewText.textContent = t("screenshotFallback");
    preview.append(previewText);
  }

  const content = document.createElement("div");
  content.className = "bookmark-content";

  const title = document.createElement("h2");
  title.className = "bookmark-title";
  title.textContent = bookmark.title || t("untitledPage");

  const link = document.createElement("a");
  link.className = "bookmark-link";
  link.href = bookmark.url;
  link.target = "_blank";
  link.rel = "noreferrer";
  link.textContent = bookmark.url;

  const comment = document.createElement("p");
  comment.className = "bookmark-comment";
  comment.textContent = bookmark.comment || t("noComment");

  content.append(title);

  title.classList.add("is-collapsed");

  const expandTitleButton = document.createElement("button");
  expandTitleButton.className = "expand-title-btn hidden";
  expandTitleButton.type = "button";
  expandTitleButton.title = t("showFullTitle");
  expandTitleButton.setAttribute("aria-label", t("showFullTitle"));
  expandTitleButton.append(createChevronIcon());

  expandTitleButton.addEventListener("click", () => {
    const isCollapsed = title.classList.toggle("is-collapsed");
    expandTitleButton.classList.toggle("is-expanded", !isCollapsed);
    expandTitleButton.title = isCollapsed ? t("showFullTitle") : t("hideFullTitle");
    expandTitleButton.setAttribute("aria-label", isCollapsed ? t("showFullTitle") : t("hideFullTitle"));
  });

  content.append(expandTitleButton);
  updateTitleExpandButton(title, expandTitleButton);

  content.append(link, comment);

  if (bookmark.comment.length > COLLAPSED_COMMENT_LENGTH) {
    comment.classList.add("is-collapsed");

    const expandButton = document.createElement("button");
    expandButton.className = "expand-text-btn";
    expandButton.type = "button";
    expandButton.textContent = t("showMore");

    expandButton.addEventListener("click", () => {
      const isCollapsed = comment.classList.toggle("is-collapsed");
      expandButton.textContent = isCollapsed ? t("showMore") : t("showLess");
    });

    content.append(expandButton);
  }

  const actions = document.createElement("div");
  actions.className = "bookmark-actions";

  const editButton = document.createElement("button");
  editButton.className = "card-menu-btn";
  editButton.type = "button";
  editButton.textContent = "✎";
  editButton.title = t("editTitle");
  editButton.setAttribute("aria-label", t("editTitle"));

  const deleteButton = document.createElement("button");
  deleteButton.className = "delete-bookmark-btn";
  deleteButton.type = "button";
  deleteButton.textContent = "×";
  deleteButton.title = t("deleteTitle");
  deleteButton.setAttribute("aria-label", t("deleteTitle"));

  const openLink = document.createElement("a");
  openLink.className = "open-link-btn";
  openLink.href = bookmark.url;
  openLink.target = "_blank";
  openLink.rel = "noreferrer";
  openLink.title = t("open");
  openLink.setAttribute("aria-label", t("open"));
  openLink.append(createExternalLinkIcon());

  actions.append(editButton, deleteButton, openLink);
  card.append(preview, content, actions);

  return card;
}

function renderBookmarks() {
  bookmarksList.innerHTML = "";

  const visibleBookmarks = getVisibleBookmarks();

  if (visibleBookmarks.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "empty-state";
    emptyItem.textContent = searchQuery
      ? t("emptySearch")
      : t("emptySaved");

    bookmarksList.append(emptyItem);
    return;
  }

  visibleBookmarks.forEach((bookmark) => {
    bookmarksList.append(createBookmarkCard(bookmark));
  });
}

function resetCropControls() {
  cropZoom.value = "1.15";
  cropPosition = { x: 50, y: 50 };
}

function getCoverSize(containerWidth, containerHeight, imageWidth, imageHeight) {
  const scale = Math.max(containerWidth / imageWidth, containerHeight / imageHeight);

  return {
    width: imageWidth * scale,
    height: imageHeight * scale,
  };
}

function updateScreenshotImageLayout(image) {
  if (!currentScreenshotSize) {
    return;
  }

  const bounds = screenshotPreview.getBoundingClientRect();
  const zoom = Number(cropZoom.value);
  const coverSize = getCoverSize(
    bounds.width,
    bounds.height,
    currentScreenshotSize.width,
    currentScreenshotSize.height
  );
  const imageWidth = coverSize.width * zoom;
  const imageHeight = coverSize.height * zoom;
  const maxX = Math.max(imageWidth - bounds.width, 0);
  const maxY = Math.max(imageHeight - bounds.height, 0);

  image.style.width = `${imageWidth}px`;
  image.style.height = `${imageHeight}px`;
  image.style.left = `${-maxX * (cropPosition.x / 100)}px`;
  image.style.top = `${-maxY * (cropPosition.y / 100)}px`;
}

function renderScreenshotPreview() {
  screenshotPreview.innerHTML = "";
  cropControls.classList.toggle("hidden", !currentScreenshot);

  if (!currentScreenshot) {
    const placeholder = document.createElement("span");
    placeholder.textContent = t("screenshotPlaceholder");
    screenshotPreview.append(placeholder);
    return;
  }

  const image = document.createElement("img");
  image.src = currentScreenshot;
  image.alt = t("screenshotFallback");
  image.addEventListener("load", () => {
    currentScreenshotSize = {
      width: image.naturalWidth,
      height: image.naturalHeight,
    };
    updateScreenshotImageLayout(image);
  });

  if (currentScreenshotSize) {
    updateScreenshotImageLayout(image);
  }

  screenshotPreview.append(image);
}

function resetForm() {
  bookmarkForm.reset();
  editingBookmarkId = null;
  currentScreenshot = null;
  currentScreenshotSize = null;
  saveBtn.textContent = t("saveBookmark");
  resetCropControls();
  renderScreenshotPreview();
  updateTitleWarning();
  updateCharCount();
}

function updateCharCount() {
  charCount.textContent = `${commentInput.value.length}/200`;
}

function startEditingBookmark(bookmarkId) {
  const bookmark = bookmarks.find((item) => item.id === bookmarkId);

  if (!bookmark) {
    return;
  }

  editingBookmarkId = bookmark.id;
  urlInput.value = bookmark.url;
  titleInput.value = bookmark.title;
  commentInput.value = bookmark.comment;
  currentScreenshot = bookmark.screenshot;
  currentScreenshotSize = null;
  saveBtn.textContent = t("updateBookmark");
  resetCropControls();
  renderScreenshotPreview();
  updateTitleWarning();
  updateCharCount();
  switchMode("add");
}

function deleteBookmark(bookmarkId) {
  bookmarks = bookmarks.filter((bookmark) => bookmark.id !== bookmarkId);

  if (editingBookmarkId === bookmarkId) {
    resetForm();
  }

  saveBookmarks();
  renderBookmarks();
}

async function getCurrentTab() {
  if (typeof chrome === "undefined" || !chrome.tabs) {
    return null;
  }

  const tabs = await chrome.tabs.query({
    active: true,
    currentWindow: true,
  });

  return tabs[0] || null;
}

async function fillCurrentTab() {
  try {
    const currentTab = await getCurrentTab();

    if (currentTab) {
      urlInput.value = currentTab.url || "";
      titleInput.value = currentTab.title || "";
      updateTitleWarning();
      await captureCurrentTabScreenshot();
      return;
    }
  } catch (error) {
    console.warn("Could not read the current tab", error);
  }

  urlInput.value = "https://example.com";
  titleInput.value = t("exampleTitle");
}

async function initializeCurrentPage() {
  try {
    const currentTab = await getCurrentTab();

    if (!currentTab) {
      return;
    }

    urlInput.value = currentTab.url || "";
    titleInput.value = currentTab.title || "";
    updateTitleWarning();
    await captureCurrentTabScreenshot();
  } catch (error) {
    console.warn("Could not initialize the current page", error);
  }
}

async function captureCurrentTabScreenshot() {
  screenshotBtn.disabled = true;

  try {
    if (typeof chrome === "undefined" || !chrome.tabs || !chrome.tabs.captureVisibleTab) {
      throw new Error("Screenshot API is not available");
    }

    const image = await chrome.tabs.captureVisibleTab(null, {
      format: "jpeg",
      quality: 75,
    });

    currentScreenshot = image;
    currentScreenshotSize = null;
    resetCropControls();
    renderScreenshotPreview();
  } catch (error) {
    console.warn("Could not capture screenshot", error);
  } finally {
    screenshotBtn.disabled = false;
  }
}

function readImageFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    return;
  }

  const reader = new FileReader();

  reader.addEventListener("load", () => {
    currentScreenshot = reader.result;
    currentScreenshotSize = null;
    resetCropControls();
    renderScreenshotPreview();
  });

  reader.readAsDataURL(file);
}

function clampCropPosition(value) {
  return Math.max(0, Math.min(100, value));
}

function startCropDrag(event) {
  if (!currentScreenshot) {
    return;
  }

  screenshotPreview.setPointerCapture(event.pointerId);
  screenshotPreview.classList.add("is-dragging");
  dragState = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    cropX: cropPosition.x,
    cropY: cropPosition.y,
  };
}

function moveCropDrag(event) {
  if (!dragState || dragState.pointerId !== event.pointerId) {
    return;
  }

  const bounds = screenshotPreview.getBoundingClientRect();
  const zoom = Number(cropZoom.value);
  const coverSize = currentScreenshotSize
    ? getCoverSize(bounds.width, bounds.height, currentScreenshotSize.width, currentScreenshotSize.height)
    : { width: bounds.width, height: bounds.height };
  const maxX = Math.max(coverSize.width * zoom - bounds.width, 1);
  const maxY = Math.max(coverSize.height * zoom - bounds.height, 1);
  const deltaX = ((event.clientX - dragState.startX) / maxX) * 100;
  const deltaY = ((event.clientY - dragState.startY) / maxY) * 100;

  cropPosition = {
    x: clampCropPosition(dragState.cropX - deltaX),
    y: clampCropPosition(dragState.cropY - deltaY),
  };

  renderScreenshotPreview();
}

function stopCropDrag(event) {
  if (!dragState || dragState.pointerId !== event.pointerId) {
    return;
  }

  screenshotPreview.classList.remove("is-dragging");
  dragState = null;
}

function cropScreenshot() {
  return new Promise((resolve) => {
    if (!currentScreenshot) {
      resolve(null);
      return;
    }

    const sourceImage = new Image();

    sourceImage.addEventListener("load", () => {
      const canvas = document.createElement("canvas");
      const canvasWidth = 640;
      const canvasHeight = 360;
      const targetAspect = canvasWidth / canvasHeight;
      const sourceAspect = sourceImage.width / sourceImage.height;
      const zoom = Number(cropZoom.value);
      const coverWidth = sourceAspect > targetAspect
        ? sourceImage.height * targetAspect
        : sourceImage.width;
      const coverHeight = sourceAspect > targetAspect
        ? sourceImage.height
        : sourceImage.width / targetAspect;
      const visibleWidth = coverWidth / zoom;
      const visibleHeight = coverHeight / zoom;
      const maxX = Math.max(sourceImage.width - visibleWidth, 0);
      const maxY = Math.max(sourceImage.height - visibleHeight, 0);
      const sourceX = maxX * (cropPosition.x / 100);
      const sourceY = maxY * (cropPosition.y / 100);
      const context = canvas.getContext("2d");

      canvas.width = canvasWidth;
      canvas.height = canvasHeight;
      context.drawImage(
        sourceImage,
        sourceX,
        sourceY,
        visibleWidth,
        visibleHeight,
        0,
        0,
        canvasWidth,
        canvasHeight
      );

      resolve(canvas.toDataURL("image/jpeg", 0.78));
    });

    sourceImage.addEventListener("error", () => {
      resolve(currentScreenshot);
    });

    sourceImage.src = currentScreenshot;
  });
}

addModeBtn.addEventListener("click", () => {
  switchMode("add");
});

savedModeBtn.addEventListener("click", () => {
  switchMode("saved");
});

themeBtn.addEventListener("click", toggleTheme);

langBtn.addEventListener("click", toggleLanguage);

closeBtn.addEventListener("click", () => {
  window.close();
});

commentInput.addEventListener("input", updateCharCount);

titleInput.addEventListener("input", updateTitleWarning);

searchInput.addEventListener("input", () => {
  searchQuery = searchInput.value;
  renderBookmarks();
});

currentTabBtn.addEventListener("click", fillCurrentTab);

screenshotBtn.addEventListener("click", captureCurrentTabScreenshot);

imageInput.addEventListener("change", () => {
  readImageFile(imageInput.files[0]);
});

clearScreenshotBtn.addEventListener("click", () => {
  currentScreenshot = null;
  currentScreenshotSize = null;
  imageInput.value = "";
  resetCropControls();
  renderScreenshotPreview();
});

cropZoom.addEventListener("input", renderScreenshotPreview);

screenshotPreview.addEventListener("pointerdown", startCropDrag);
screenshotPreview.addEventListener("pointermove", moveCropDrag);
screenshotPreview.addEventListener("pointerup", stopCropDrag);
screenshotPreview.addEventListener("pointercancel", stopCropDrag);

bookmarksList.addEventListener("click", (event) => {
  const card = event.target.closest(".bookmark-card");

  if (!card) {
    return;
  }

  const bookmarkId = card.dataset.bookmarkId;

  if (event.target.closest(".card-menu-btn")) {
    startEditingBookmark(bookmarkId);
  }
});

bookmarksList.addEventListener("dblclick", (event) => {
  const deleteButton = event.target.closest(".delete-bookmark-btn");
  const card = event.target.closest(".bookmark-card");

  if (!deleteButton || !card) {
    return;
  }

  deleteBookmark(card.dataset.bookmarkId);
});

bookmarkForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!urlInput.value.trim()) {
    urlInput.focus();
    return;
  }

  if (titleInput.value.trim().length > MAX_TITLE_LENGTH) {
    titleInput.value = normalizeTitle(titleInput.value);
    updateTitleWarning();
  }

  currentScreenshot = await cropScreenshot();
  const bookmark = createBookmark();

  if (editingBookmarkId) {
    bookmarks = bookmarks.map((savedBookmark) => {
      if (savedBookmark.id === editingBookmarkId) {
        return bookmark;
      }

      return savedBookmark;
    });
  } else {
    bookmarks.push(bookmark);
  }

  saveBookmarks();
  resetForm();
  renderBookmarks();
  switchMode("saved");
});

updateCharCount();
switchMode("add");
applyLanguage();
initializeCurrentPage();
