import { invoke } from "@tauri-apps/api/core";

// --- Elements ---
const modal = document.getElementById("add-announcement-modal");
const addAnnouncementBtn = document.getElementById("add-announcement-btn");
const closeModalBtn = document.querySelector(".close-btn");
const form = document.getElementById('add-announcement-form');
const announcementsList = document.getElementById('announcements-list');
const notesList = document.getElementById('notes-list');
const addNoteBtn = document.getElementById('add-note-btn');
const noteTextarea = document.getElementById('note-textarea');


// --- Modal Logic ---
addAnnouncementBtn.onclick = () => modal.style.display = "block";
closeModalBtn.onclick = () => modal.style.display = "none";
window.onclick = (event) => {
  if (event.target == modal) {
    modal.style.display = "none";
  }
}

// --- Announcements ---
async function getAnnouncements() {
    try {
        const announcements = await invoke('get_announcements');
        renderAnnouncements(announcements);
    } catch (error) {
        console.error("Failed to get announcements:", error);
    }
}

async function addAnnouncement(title, content) {
    try {
        await invoke('add_announcement', { title, content });
        getAnnouncements(); // Refresh
        form.reset();
        modal.style.display = "none";
    } catch (error) {
        console.error("Failed to add announcement:", error);
    }
}

function renderAnnouncements(announcements) {
    announcementsList.innerHTML = '';
    announcements.forEach(item => {
        const card = document.createElement('div');
        card.className = 'announcement-card';
        const date = new Date(item.created_at * 1000).toLocaleString();
        card.innerHTML = `
            <h3>${item.title}</h3>
            <p>${item.content.replace(/\n/g, '<br>')}</p>
            <div class="meta">Posted on ${date}</div>
        `;
        announcementsList.appendChild(card);
    });
}

form.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = form.elements['title'].value;
    const content = form.elements['content'].value;
    addAnnouncement(title, content);
});

// --- Notes ---
async function getNotes() {
    try {
        const notes = await invoke('get_notes');
        renderNotes(notes);
    } catch (error) {
        console.error("Failed to get notes:", error);
    }
}

async function addNote(content) {
    if (!content.trim()) return;
    try {
        await invoke('add_note', { content });
        getNotes();
        noteTextarea.value = '';
    } catch (error) {
        console.error("Failed to add note:", error);
    }
}

function renderNotes(notes) {
    notesList.innerHTML = '';
    notes.forEach(item => {
        const card = document.createElement('div');
        card.className = 'note-card';
        const date = new Date(item.created_at * 1000).toLocaleTimeString();
        card.innerHTML = `<p>${item.content}</p><div class="meta">${date}</div>`;
        notesList.appendChild(card);
    });
    notesList.scrollTop = notesList.scrollHeight; // Scroll to bottom
}

addNoteBtn.addEventListener('click', () => {
    addNote(noteTextarea.value);
});

noteTextarea.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        addNote(noteTextarea.value);
    }
});


// --- Initial Load ---
getAnnouncements();
getNotes();
