const API = "http://localhost:3000";

// ── State ──────────────────────────────────────────────
let allNotes = [];
let editingId = null;
let deletingId = null;

// ── Init ───────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
    getNotes();
    setupTilt();
});

// ── Fetch Notes ────────────────────────────────────────
async function getNotes() {
    showLoading(true);
    try {
        const res = await fetch(`${API}/notes`);
        const data = await res.json();
        allNotes = data.notes || [];
        renderNotes(allNotes);
    } catch {
        showLoading(false);
        showEmptyState(true);
        showToast("⚠️ Could not connect to server", "error");
    }
}

// ── Render ─────────────────────────────────────────────
function renderNotes(notes) {
    showLoading(false);
    const container = document.getElementById("notes-container");
    const emptyState = document.getElementById("emptyState");
    const countEl = document.getElementById("noteCount");

    countEl.textContent = notes.length;

    if (!notes.length) {
        container.innerHTML = "";
        emptyState.classList.remove("hidden");
        return;
    }

    emptyState.classList.add("hidden");

    const colors = [
        ["#7c3aed","#ec4899"],
        ["#06b6d4","#7c3aed"],
        ["#f59e0b","#ec4899"],
        ["#10b981","#06b6d4"],
        ["#ec4899","#f59e0b"],
    ];

    container.innerHTML = notes.map((note, i) => {
        const [c1, c2] = colors[i % colors.length];
        return `
        <div class="note-card" data-id="${note._id}"
             style="animation-delay:${i * 0.06}s"
             onmousemove="tilt(event,this)"
             onmouseleave="resetTilt(this)">
            <div class="note-card-accent"
                 style="background:linear-gradient(135deg,${c1},${c2});
                        box-shadow:0 0 10px ${c1}66;"></div>
            <h3>${escapeHtml(note.title)}</h3>
            <p>${escapeHtml(note.description)}</p>
            <div class="note-card-footer">
                <button class="btn-icon btn-edit"
                        onclick="openEditModal('${note._id}')"
                        title="Edit note">
                    <i class="fas fa-pen"></i>
                </button>
                <button class="btn-icon btn-delete"
                        onclick="openDeleteModal('${note._id}')"
                        title="Delete note">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>`;
    }).join("");
}

// ── Search / Filter ─────────────────────────────────────
function filterNotes() {
    const q = document.getElementById("searchInput").value.toLowerCase().trim();
    const filtered = allNotes.filter(n =>
        n.title.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q)
    );
    renderNotes(filtered);
    document.getElementById("noteCount").textContent = filtered.length;
}

// ── Add Note ────────────────────────────────────────────
async function addNote() {
    const title = document.getElementById("title").value.trim();
    const description = document.getElementById("description").value.trim();

    if (!title || !description) {
        shakeField(!title ? "title" : "description");
        showToast("⚠️ Please fill in both fields", "error");
        return;
    }

    const btn = document.querySelector(".btn-add");
    btn.disabled = true;
    btn.querySelector("span span:last-child").textContent = "Adding...";

    try {
        await fetch(`${API}/notes`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title, description })
        });

        document.getElementById("title").value = "";
        document.getElementById("description").value = "";
        document.getElementById("searchInput").value = "";
        showToast("✅ Note created successfully", "success");
        await getNotes();
    } catch {
        showToast("❌ Failed to create note", "error");
    } finally {
        btn.disabled = false;
        btn.querySelector("span span:last-child").textContent = "Add Note";
    }
}

// ── Delete Flow ─────────────────────────────────────────
function openDeleteModal(id) {
    deletingId = id;
    document.getElementById("deleteModal").classList.add("active");
}

function closeDeleteModal() {
    deletingId = null;
    document.getElementById("deleteModal").classList.remove("active");
}

function closeDeleteModalOutside(e) {
    if (e.target.id === "deleteModal") closeDeleteModal();
}

async function confirmDelete() {
    if (!deletingId) return;
    const id = deletingId;
    closeDeleteModal();

    // Animate card out
    const card = document.querySelector(`[data-id="${id}"]`);
    if (card) {
        card.style.transition = "all 0.3s ease";
        card.style.opacity = "0";
        card.style.transform = "scale(0.85) translateY(-10px)";
    }

    try {
        await fetch(`${API}/notes/${id}`, { method: "DELETE" });
        showToast("🗑️ Note deleted", "success");
        setTimeout(() => getNotes(), 300);
    } catch {
        showToast("❌ Failed to delete note", "error");
        getNotes();
    }
}

// ── Edit Flow ────────────────────────────────────────────
function openEditModal(id) {
    const note = allNotes.find(n => n._id === id);
    if (!note) return;
    editingId = id;
    document.getElementById("editTitle").value = note.title;
    document.getElementById("editDescription").value = note.description;
    document.getElementById("editModal").classList.add("active");
    setTimeout(() => document.getElementById("editTitle").focus(), 300);
}

function closeModal() {
    editingId = null;
    document.getElementById("editModal").classList.remove("active");
}

function closeModalOutside(e) {
    if (e.target.id === "editModal") closeModal();
}

async function saveEdit() {
    const title = document.getElementById("editTitle").value.trim();
    const description = document.getElementById("editDescription").value.trim();

    if (!title || !description) {
        showToast("⚠️ Both fields are required", "error");
        return;
    }

    const btn = document.querySelector(".btn-save");
    btn.disabled = true;
    btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Saving...`;

    try {
        await fetch(`${API}/notes/${editingId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title, description })
        });
        closeModal();
        showToast("✏️ Note updated successfully", "success");
        await getNotes();
    } catch {
        showToast("❌ Failed to update note", "error");
    } finally {
        btn.disabled = false;
        btn.innerHTML = `<i class="fas fa-check"></i> Save Changes`;
    }
}

// ── Keyboard shortcuts ────────────────────────────────
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        closeModal();
        closeDeleteModal();
    }
    if (e.key === "Enter" && e.ctrlKey) {
        if (document.getElementById("editModal").classList.contains("active")) {
            saveEdit();
        }
    }
});

// ── 3D Tilt Effect ────────────────────────────────────
function tilt(e, card) {
    const rect = card.getBoundingClientRect();
    const x = ((e.clientY - rect.top) / rect.height - 0.5) * 8;
    const y = ((e.clientX - rect.left) / rect.width - 0.5) * -8;
    card.style.transform = `perspective(800px) rotateX(${x}deg) rotateY(${y}deg) translateY(-6px) scale(1.01)`;
}

function resetTilt(card) {
    card.style.transform = "perspective(800px) rotateX(0deg) rotateY(0deg) translateY(0) scale(1)";
}

function setupTilt() {
    // Applied dynamically via onmousemove on each card
}

// ── UI Helpers ────────────────────────────────────────
function showLoading(show) {
    document.getElementById("loadingState").style.display = show ? "block" : "none";
    if (show) document.getElementById("emptyState").classList.add("hidden");
}

function showEmptyState(show) {
    const el = document.getElementById("emptyState");
    show ? el.classList.remove("hidden") : el.classList.add("hidden");
}

function shakeField(id) {
    const el = document.getElementById(id);
    el.style.animation = "none";
    el.style.borderColor = "#ef4444";
    el.style.boxShadow = "0 0 0 3px rgba(239,68,68,0.2)";
    setTimeout(() => {
        el.style.borderColor = "";
        el.style.boxShadow = "";
    }, 1800);
}

let toastTimer;
function showToast(msg, type = "success") {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.className = `toast ${type} show`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        t.classList.remove("show");
    }, 3000);
}

function escapeHtml(str) {
    const d = document.createElement("div");
    d.appendChild(document.createTextNode(str || ""));
    return d.innerHTML;
}x``