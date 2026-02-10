import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

const STORAGE_KEY = "todomatics_tasks_v1";

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function makeId() {
  // Good enough for local apps; avoids needing a library
  return crypto?.randomUUID?.() ?? String(Date.now() + Math.random());
}

export default function App() {
  const [tasks, setTasks] = useState(() => loadTasks());
  const [text, setText] = useState("");
  const [filter, setFilter] = useState("all"); // all | active | completed
  const inputRef = useRef(null);

  // Persist to localStorage whenever tasks change
  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  // CREATE
  function addTask(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    const newTask = {
      id: makeId(),
      title: trimmed,
      completed: false,
      createdAt: Date.now(),
    };

    setTasks((prev) => [newTask, ...prev]);
    setText("");
    inputRef.current?.focus();
  }

  // UPDATE (toggle)
  function toggleTask(id) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  }

  // UPDATE (edit title)
  function updateTaskTitle(id, newTitle) {
    const trimmed = newTitle.trim();
    if (!trimmed) return; // don’t allow empty titles
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, title: trimmed } : t)));
  }

  // DELETE
  function deleteTask(id) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }

  const remainingCount = useMemo(
    () => tasks.filter((t) => !t.completed).length,
    [tasks]
  );

  const filteredTasks = useMemo(() => {
    if (filter === "active") return tasks.filter((t) => !t.completed);
    if (filter === "completed") return tasks.filter((t) => t.completed);
    return tasks;
  }, [tasks, filter]);

  return (
    <div className="page">
      <div className="card">
        <h1 className="title">TodoMatic</h1>

        <form onSubmit={addTask} className="form">
          <label className="label" htmlFor="new-todo">
            What needs to be done?
          </label>
          <input
            id="new-todo"
            ref={inputRef}
            className="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder=""
            autoComplete="off"
          />
          <button className="addBtn" type="submit">
            Add
          </button>
        </form>

        <div className="filters">
          <button
            className={`filterBtn ${filter === "all" ? "active" : ""}`}
            onClick={() => setFilter("all")}
            type="button"
          >
            All
          </button>
          <button
            className={`filterBtn ${filter === "active" ? "active" : ""}`}
            onClick={() => setFilter("active")}
            type="button"
          >
            Active
          </button>
          <button
            className={`filterBtn ${filter === "completed" ? "active" : ""}`}
            onClick={() => setFilter("completed")}
            type="button"
          >
            Completed
          </button>
        </div>

        <h2 className="remaining">
          {remainingCount} {remainingCount === 1 ? "task" : "tasks"} remaining
        </h2>

        <ul className="list">
          {filteredTasks.map((task) => (
            <TodoItem
              key={task.id}
              task={task}
              onToggle={() => toggleTask(task.id)}
              onDelete={() => deleteTask(task.id)}
              onSave={(newTitle) => updateTaskTitle(task.id, newTitle)}
            />
          ))}
        </ul>

        {tasks.length === 0 && (
          <p className="empty">No tasks yet. Add one above.</p>
        )}
      </div>
    </div>
  );
}

function TodoItem({ task, onToggle, onDelete, onSave }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);
  const editRef = useRef(null);

  useEffect(() => {
    setDraft(task.title);
  }, [task.title]);

  useEffect(() => {
    if (isEditing) editRef.current?.focus();
  }, [isEditing]);

  function startEdit() {
    setIsEditing(true);
  }

  function cancelEdit() {
    setDraft(task.title);
    setIsEditing(false);
  }

  function submitEdit(e) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSave(trimmed);
    setIsEditing(false);
  }

  return (
    <li className="item">
      <div className="itemTop">
        <label className="checkWrap">
          <input
            type="checkbox"
            checked={task.completed}
            onChange={onToggle}
            aria-label={`Mark ${task.title} as ${task.completed ? "incomplete" : "complete"}`}
          />
          <span className={`taskText ${task.completed ? "done" : ""}`}>
            {task.title}
          </span>
        </label>
      </div>

      <div className="actions">
        {!isEditing ? (
          <>
            <button className="editBtn" type="button" onClick={startEdit}>
              Edit
            </button>
            <button className="deleteBtn" type="button" onClick={onDelete}>
              Delete
            </button>
          </>
        ) : (
          <form className="editForm" onSubmit={submitEdit}>
            <input
              ref={editRef}
              className="editInput"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button className="saveBtn" type="submit">
              Save
            </button>
            <button className="cancelBtn" type="button" onClick={cancelEdit}>
              Cancel
            </button>
          </form>
        )}
      </div>
    </li>
  );
}
