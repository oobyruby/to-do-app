import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";

const STORAGE_KEY = "todomatics_tasks_v1";

//load tasks from localStorage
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

//save tasks to localStorage
function saveTasks(tasks) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

//generate a unique id for each task 
function makeId() {
  return crypto?.randomUUID?.() ?? String(Date.now() + Math.random());
}

export default function App() {
  //all tasks stored in state
  const [tasks, setTasks] = useState(() => loadTasks());
  //text input for new tasks
  const [text, setText] = useState("");
  // filter state: all | active | completed
  const [filter, setFilter] = useState("all");
  //reference to the input field 
  const inputRef = useRef(null);

  //track last inserted task ID
  const [lastInsertedId, setLastInsertedId] = useState(null);

  //whenever tasks change, save them to localStorage
  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  //update a task with location data
  function locateTask(id, { latitude, longitude, error }) {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, location: { latitude, longitude, error } }
          : t
      )
    );
  }

  //geolocation function - ask browser for users current location
  const geoFindMe = () => {
    if (!navigator.geolocation) {
      console.log("Geolocation is not supported by your browser");
    } else {
      console.log("Locating...");
      navigator.geolocation.getCurrentPosition(success, geoError);
    }
  };

  //called when geolocation succeeds
  const success = (position) => {
    const latitude = position.coords.latitude;
    const longitude = position.coords.longitude;

    console.log(`Latitude: ${latitude}°, Longitude: ${longitude}°`);
    console.log(
      `Try here: https://www.openstreetmap.org/#map=18/${latitude}/${longitude}`
    );

    locateTask(lastInsertedId, {
      latitude,
      longitude,
      error: "",
    });
  };

  //called when geolocation fails
  const geoError = () => {
    console.log("Unable to retrieve your location");

    locateTask(lastInsertedId, {
      latitude: null,
      longitude: null,
      error: "Unable to retrieve location",
    });
  };

  //create a new task and triggers geolocation
  function addTask(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;

    const newTask = {
      id: makeId(),
      title: trimmed,
      completed: false,
      createdAt: Date.now(),

      //placeholder location while geolocation completes
      location: { latitude: null, longitude: null, error: "pending" },
    };

    //add new task to the top of the list
    setTasks((prev) => [newTask, ...prev]);

    //remember which tasks need geolocation data
    setLastInsertedId(newTask.id);

    //get location immediately
    geoFindMe();

    setText("");
    inputRef.current?.focus();
  }

  //update (toggle)
  function toggleTask(id) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  }

  //update (edit title)
  function updateTaskTitle(id, newTitle) {
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, title: trimmed } : t))
    );
  }

  //delete task from list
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
        <h1 className="title">To Do .✦ ݁˖⋅</h1>

        <form onSubmit={addTask} className="form">
          <label className="label" htmlFor="new-todo">
            Enter tasks below!
          </label>
          <input
            id="new-todo"
            ref={inputRef}
            className="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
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
          <input type="checkbox" checked={task.completed} onChange={onToggle} />
          <span className={`taskText ${task.completed ? "done" : ""}`}>
            {task.title}
          </span>
        </label>
      </div>

      {/* ⭐ NEW — show location */}
      {task.location && (
        <p className="location">
          la {task.location.latitude} | lo {task.location.longitude}
        </p>
      )}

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