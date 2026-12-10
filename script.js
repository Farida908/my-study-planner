"use strict";

const STORAGE_KEY = "my_study_planner_v1";
const form = document.getElementById("taskForm");
const taskList = document.getElementById("taskList");
const emptyMessage = document.getElementById("emptyMessage");
const filters = document.querySelectorAll(".filter");
let activeFilter = "all";

function sampleTasks() {
  return [
    { id: "example1", title: "Réviser les proportions", subject: "Maths", due: "", priority: "high", done: false },
    { id: "example2", title: "Lire un article en français", subject: "Français", due: "", priority: "normal", done: true },
    { id: "example3", title: "Pratiquer Python pendant 20 minutes", subject: "Informatique", due: "", priority: "normal", done: false }
  ];
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return sampleTasks();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(t => t && typeof t.title === "string") : sampleTasks();
  } catch (error) {
    console.warn("Impossible de lire les tâches :", error);
    return sampleTasks();
  }
}

let tasks = loadTasks();

function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
  catch (error) { console.warn("Enregistrement impossible :", error); }
}

function makeId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;
}

function localToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function formatDate(iso) {
  if (!iso) return "";
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3) return iso;
  return new Date(parts[0], parts[1] - 1, parts[2]).toLocaleDateString("fr-CH");
}

function createTag(label, extra = "") {
  const node = document.createElement("span");
  node.className = `tag ${extra}`.trim();
  node.textContent = label;
  return node;
}

function render() {
  taskList.replaceChildren();
  document.getElementById("totalCount").textContent = tasks.length;
  const completed = tasks.filter(task => task.done).length;
  document.getElementById("doneCount").textContent = completed;
  document.getElementById("openCount").textContent = tasks.length - completed;
  const percent = tasks.length ? Math.round(100 * completed / tasks.length) : 0;
  document.getElementById("progressCount").textContent = `${percent}%`;
  document.getElementById("progressBar").style.width = `${percent}%`;

  const shown = tasks.filter(task => activeFilter === "all" || (activeFilter === "done" ? task.done : !task.done));
  shown.sort((a, b) => Number(a.done) - Number(b.done) || String(a.due || "9999").localeCompare(String(b.due || "9999")));
  emptyMessage.hidden = shown.length !== 0;

  for (const task of shown) {
    const row = document.createElement("article");
    row.className = `task${task.done ? " done" : ""}`;
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = Boolean(task.done);
    checkbox.setAttribute("aria-label", `Terminer : ${task.title}`);
    checkbox.addEventListener("change", () => {
      task.done = checkbox.checked;
      save(); render();
    });
    const main = document.createElement("div");
    main.className = "task-main";
    const title = document.createElement("div");
    title.className = "task-title";
    title.textContent = task.title;
    main.append(title);
    const tags = document.createElement("div");
    tags.className = "task-tags";
    tags.append(createTag(task.subject || "Autre"));
    if (task.due) {
      const overdue = !task.done && task.due < localToday();
      tags.append(createTag(`📅 ${formatDate(task.due)}`, overdue ? "overdue" : "date"));
    }
    if (task.priority === "high") tags.append(createTag("● Haute priorité", "high"));
    if (task.priority === "low") tags.append(createTag("Basse priorité", "low"));
    main.append(tags);
    const del = document.createElement("button");
    del.type = "button";
    del.className = "delete-button";
    del.textContent = "×";
    del.setAttribute("aria-label", `Supprimer : ${task.title}`);
    del.addEventListener("click", () => {
      tasks = tasks.filter(item => item.id !== task.id);
      save(); render();
    });
    row.append(checkbox, main, del);
    taskList.append(row);
  }
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const titleField = document.getElementById("taskTitle");
  const title = titleField.value.trim();
  if (!title) return;
  tasks.push({
    id: makeId(),
    title,
    subject: document.getElementById("subject").value,
    due: document.getElementById("dueDate").value,
    priority: document.getElementById("priority").value,
    done: false
  });
  save(); render();
  form.reset();
  titleField.focus();
});

filters.forEach(button => button.addEventListener("click", () => {
  activeFilter = button.dataset.filter;
  filters.forEach(item => {
    const selected = item === button;
    item.classList.toggle("active", selected);
    item.setAttribute("aria-pressed", String(selected));
  });
  render();
}));

document.getElementById("clearButton").addEventListener("click", () => {
  if (!tasks.length || !confirm("Supprimer toutes les tâches ?")) return;
  tasks = [];
  save(); render();
});

render();
