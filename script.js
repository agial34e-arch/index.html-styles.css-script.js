// script.js - simple todo app with localStorage
// storage key
const STORAGE_KEY = 'todos-v1';

// app state
let todos = [];
let filter = 'all'; // all | active | completed

// DOM
const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const list = document.getElementById('todo-list');
const itemsLeft = document.getElementById('items-left');
const filterButtons = document.querySelectorAll('.filter-btn');
const clearCompletedBtn = document.getElementById('clear-completed');

// helpers
const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
const load = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    todos = raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('Failed to parse todos from localStorage', e);
    todos = [];
  }
};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,7);

// rendering
function render() {
  // apply filter
  let visible = todos;
  if (filter === 'active') visible = todos.filter(t => !t.completed);
  if (filter === 'completed') visible = todos.filter(t => t.completed);

  // render list
  list.innerHTML = '';
  visible.forEach(todo => {
    const li = document.createElement('li');
    li.className = 'todo-item' + (todo.completed ? ' completed' : '');
    li.dataset.id = todo.id;

    li.innerHTML = `
      <input type="checkbox" class="toggle" aria-label="Mark ${escapeHtml(todo.text)} as completed" ${todo.completed ? 'checked' : ''}>
      <div class="label-wrap">
        <span class="label" tabindex="0">${escapeHtml(todo.text)}</span>
      </div>
      <div class="btns" role="group" aria-label="Item actions">
        <button class="btn edit-btn" title="Edit">✏️</button>
        <button class="btn delete-btn" title="Delete">🗑️</button>
      </div>
    `;
    list.appendChild(li);
  });

  // items left
  const left = todos.filter(t => !t.completed).length;
  itemsLeft.textContent = `${left} item${left !== 1 ? 's' : ''} left`;

  // update filter buttons aria-selected
  filterButtons.forEach(b => {
    const isActive = b.dataset.filter === filter;
    b.classList.toggle('active', isActive);
    b.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });
}

// basic escaping to avoid injecting HTML text
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// operations
function addTodo(text) {
  const trimmed = text.trim();
  if (!trimmed) return;
  todos.unshift({ id: uid(), text: trimmed, completed: false, createdAt: Date.now() });
  save();
  render();
}

function toggleTodo(id) {
  const t = todos.find(x => x.id === id);
  if (t) t.completed = !t.completed;
  save();
  render();
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  save();
  render();
}

function updateTodoText(id, newText) {
  const t = todos.find(x => x.id === id);
  if (t) t.text = newText.trim();
  save();
  render();
}

function clearCompleted() {
  todos = todos.filter(t => !t.completed);
  save();
  render();
}

// events
form.addEventListener('submit', e => {
  e.preventDefault();
  addTodo(input.value);
  input.value = '';
  input.focus();
});

list.addEventListener('click', e => {
  const li = e.target.closest('li.todo-item');
  if (!li) return;
  const id = li.dataset.id;

  if (e.target.matches('.toggle')) {
    toggleTodo(id);
    return;
  }
  if (e.target.matches('.delete-btn')) {
    if (confirm('Delete this todo?')) deleteTodo(id);
    return;
  }
  if (e.target.matches('.edit-btn')) {
    startEditing(li, id);
    return;
  }
});

// allow toggling by clicking the label
list.addEventListener('dblclick', e => {
  const li = e.target.closest('li.todo-item');
  if (!li) return;
  const id = li.dataset.id;
  startEditing(li, id);
});

// filter buttons
filterButtons.forEach(b => {
  b.addEventListener('click', () => {
    filter = b.dataset.filter;
    render();
  });
});

// clear completed
clearCompletedBtn.addEventListener('click', () => {
  const hasCompleted = todos.some(t => t.completed);
  if (!hasCompleted) return alert('No completed items to clear.');
  if (confirm('Clear all completed items?')) clearCompleted();
});

// inline editing
function startEditing(li, id) {
  const label = li.querySelector('.label');
  const oldText = label.textContent;
  // create input
  const inputEl = document.createElement('input');
  inputEl.type = 'text';
  inputEl.value = oldText;
  inputEl.className = 'edit-input';
  // replace label
  const wrap = li.querySelector('.label-wrap');
  wrap.replaceChild(inputEl, label);
  inputEl.focus();
  // select entire text
  inputEl.setSelectionRange(0, inputEl.value.length);

  function finish(saveChange) {
    if (saveChange) {
      const val = inputEl.value.trim();
      if (val) updateTodoText(id, val);
      else { // if empty, delete
        if (confirm('Empty todo — delete it?')) deleteTodo(id);
        else updateTodoText(id, oldText);
      }
    } else {
      // cancel - restore old label
      wrap.replaceChild(label, inputEl);
    }
    cleanup();
  }

  function onKey(e) {
    if (e.key === 'Enter') finish(true);
    if (e.key === 'Escape') finish(false);
  }

  function onBlur() { finish(true); }

  function cleanup() {
    inputEl.removeEventListener('keydown', onKey);
    inputEl.removeEventListener('blur', onBlur);
  }

  inputEl.addEventListener('keydown', onKey);
  inputEl.addEventListener('blur', onBlur);
}

// init
function init() {
  load();
  render();
  // accessibility hint: focus the input on load
  input.focus();
}

init();