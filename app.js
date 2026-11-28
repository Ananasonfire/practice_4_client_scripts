'use strict';

/*  Ключи хранилищ  */
const LS_LIST_KEY = 'readingList.items';    // список записей (localStorage, JSON)
const LS_FILTER_KEY = 'readingList.filter'; // выбранный фильтр (localStorage)
const SS_DRAFT_KEY = 'readingList.draft';   // черновик названия (sessionStorage)

const VALID_FILTERS = ['all', 'toRead', 'read'];

const STATUS_LABELS = {
  toRead: 'К прочтению',
  read: 'Прочитано',
};

/*  Состояние  */
let items = [];            // массив записей: { id, title, status }
let currentFilter = 'all';

/*  Элементы DOM  */
const form = document.getElementById('add-form');
const titleInput = document.getElementById('title-input');
const inputError = document.getElementById('input-error');
const filterButtons = [...document.querySelectorAll('.filter-btn')];
const list = document.getElementById('list');
const emptyMessage = document.getElementById('empty-message');
const warning = document.getElementById('warning');

/*  Предупреждение об ошибке хранения  */
function showWarning(message) {
  warning.textContent = message;
  warning.hidden = false;
}

/*  Проверка записи после JSON.parse  */
function isValidItem(item) {
  return (
    item !== null &&
    typeof item === 'object' &&
    (typeof item.id === 'string' || typeof item.id === 'number') &&
    typeof item.title === 'string' &&
    (item.status === 'toRead' || item.status === 'read')
  );
}

/*  Загрузка списка  */
function loadList() {
  let raw = null;
  try {
    raw = localStorage.getItem(LS_LIST_KEY);
  } catch (err) {
    showWarning('Не удалось прочитать localStorage. Список открыт пустым.');
    return;
  }

  if (raw === null) return; // сохранённых данных нет — остаёмся с пустым списком

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isValidItem)) {
      showWarning('Сохранённый список повреждён — открыт пустой список.');
      return;
    }
    items = parsed;
  } catch (err) {
    showWarning('Сохранённый список повреждён (ошибка JSON) — открыт пустой список.');
  }
}

/*  Загрузка фильтра  */
function loadFilter() {
  try {
    const saved = localStorage.getItem(LS_FILTER_KEY);
    if (VALID_FILTERS.includes(saved)) currentFilter = saved;
  } catch (err) {
    /* фильтр не критичен — остаётся «Все» */
  }
}

/* Сохранение (с обработкой ошибок записи)*/
function saveList() {
  try {
    localStorage.setItem(LS_LIST_KEY, JSON.stringify(items));
  } catch (err) {
    showWarning('Не удалось сохранить список. Продолжаем работу с данными в памяти.');
  }
}

function saveFilter() {
  try {
    localStorage.setItem(LS_FILTER_KEY, currentFilter);
  } catch (err) {
    showWarning('Не удалось сохранить выбранный фильтр.');
  }
}

/*  Отрисовка по данным массива  */
function render() {
  list.textContent = '';

  const visible = items.filter(item =>
    currentFilter === 'all' ? true : item.status === currentFilter
  );

  visible.forEach(item => {
    const li = document.createElement('li');
    li.className = 'item' + (item.status === 'read' ? ' item--read' : '');

    const title = document.createElement('span');
    title.className = 'item__title';
    title.textContent = item.title; // textContent — безопасный вывод

    const status = document.createElement('span');
    status.className = 'item__status';
    status.textContent = STATUS_LABELS[item.status];

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'item__btn';
    toggleBtn.textContent = item.status === 'read' ? 'К прочтению' : 'Прочитано';
    toggleBtn.addEventListener('click', () => {
      item.status = item.status === 'read' ? 'toRead' : 'read';
      saveList();
      render();
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'item__btn item__btn--delete';
    deleteBtn.textContent = 'Удалить';
    deleteBtn.addEventListener('click', () => {
      items = items.filter(other => other.id !== item.id);
      saveList();
      render();
    });

    li.append(title, status, toggleBtn, deleteBtn);
    list.append(li);
  });

  emptyMessage.hidden = visible.length !== 0;
  if (visible.length === 0) {
    emptyMessage.textContent = currentFilter === 'all'
      ? 'Список пуст. Добавьте первую запись.'
      : 'В режиме «' + STATUS_LABELS[currentFilter] + '» записей нет.';
  }

  filterButtons.forEach(btn => {
    const isActive = btn.dataset.filter === currentFilter;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });
}

/*  Добавление записи  */
function generateId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

form.addEventListener('submit', event => {
  event.preventDefault();

  const title = titleInput.value.trim(); // убираем пробелы по краям
  if (title === '') {                    // отклоняем пустой ввод
    inputError.hidden = false;
    titleInput.focus();
    return;
  }

  items.push({ id: generateId(), title: title, status: 'toRead' });
  saveList();

  titleInput.value = '';
  inputError.hidden = true;

  try {
    sessionStorage.removeItem(SS_DRAFT_KEY); // черновик больше не нужен
  } catch (err) { /* не критично */ }

  render();
});

titleInput.addEventListener('input', () => {
  inputError.hidden = true;
  try {
    sessionStorage.setItem(SS_DRAFT_KEY, titleInput.value); // черновик
  } catch (err) { /* не критично */ }
});

/*  Фильтры  */
filterButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;
    saveFilter();
    render();
  });
});

/*  Восстановление черновика  */
function restoreDraft() {
  try {
    const draft = sessionStorage.getItem(SS_DRAFT_KEY);
    if (draft !== null) titleInput.value = draft;
  } catch (err) { /* не критично */ }
}

/*  Инициализация  */
loadList();
loadFilter();
restoreDraft();
render();