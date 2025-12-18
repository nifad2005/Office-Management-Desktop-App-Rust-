import { invoke } from "@tauri-apps/api/core";

const modal = document.getElementById("add-task-modal");
const btn = document.getElementById("add-task-btn");
const span = document.getElementsByClassName("close-btn")[0];
const form = document.getElementById('add-task-form');
const columns = document.querySelectorAll('.kanban-column');

// --- Modal Logic ---
btn.onclick = function() {
  modal.style.display = "block";
}
span.onclick = function() {
  modal.style.display = "none";
}
window.onclick = function(event) {
  if (event.target == modal) {
    modal.style.display = "none";
  }
}

// --- Tauri Commands ---

async function getTasks() {
    try {
        const tasks = await invoke('get_tasks');
        renderTasks(tasks);
    } catch (error) {
        console.error("Failed to get tasks:", error);
    }
}

async function addTask(title, description, priority, deadline) {
    try {
        await invoke('add_task', { title, description, priority, deadline });
        getTasks(); // Refresh the list
        form.reset();
        modal.style.display = "none";
    } catch (error) {
        console.error("Failed to add task:", error);
    }
}

async function updateTaskStatus(id, status) {
    try {
        await invoke('update_task_status', { id, status });
        getTasks(); // Refresh the list
    } catch (error) {
        console.error("Failed to update task status:", error);
    }
}


// --- UI Rendering ---

function renderTasks(tasks) {
    document.querySelectorAll('.kanban-tasks').forEach(col => col.innerHTML = '');

    tasks.forEach(task => {
        // The status from the DB is 'todo', 'doing', 'done'. The column ID is 'todo-tasks'.
        const columnId = `${task.status.replace('in-progress', 'doing')}-tasks`;
        const column = document.getElementById(columnId);

        if (column) {
            const taskCard = document.createElement('div');
            taskCard.className = `task-card priority-${task.priority || 'low'}`;
            taskCard.setAttribute('draggable', true);
            taskCard.setAttribute('data-id', task.id);
            taskCard.innerHTML = `
                <h4>${task.title}</h4>
                <p>${task.description || ''}</p>
                <p><strong>Deadline:</strong> ${task.deadline || 'N/A'}</p>
            `;
            column.appendChild(taskCard);
        }
    });
     addDragAndDropListeners();
}

// --- Drag and Drop ---
let draggedItemId = null;

function addDragAndDropListeners() {
    const draggables = document.querySelectorAll('.task-card');
    const droppables = document.querySelectorAll('.kanban-tasks');

    draggables.forEach(draggable => {
        draggable.addEventListener('dragstart', () => {
            draggedItemId = parseInt(draggable.dataset.id);
            draggable.classList.add('dragging');
        });

        draggable.addEventListener('dragend', () => {
            draggable.classList.remove('dragging');
            draggedItemId = null;
        });
    });

    droppables.forEach(droppable => {
        droppable.addEventListener('dragover', e => {
            e.preventDefault(); // Necessary to allow dropping
            const afterElement = getDragAfterElement(droppable, e.clientY);
            const draggable = document.querySelector('.dragging');
            if (afterElement == null) {
                droppable.appendChild(draggable);
            } else {
                droppable.insertBefore(draggable, afterElement);
            }
        });

        droppable.addEventListener('drop', (e) => {
            e.preventDefault();
            const newStatus = droppable.id.replace('-tasks', ''); // 'todo', 'doing', 'done'
            if (draggedItemId) {
                updateTaskStatus(draggedItemId, newStatus);
            }
        });
    });
}

function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.task-card:not(.dragging)')];

    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}


// --- Event Listeners ---

form.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = form.elements['title'].value;
    const description = form.elements['description'].value;
    const priority = form.elements['priority'].value;
    const deadline = form.elements['deadline'].value;
    
    addTask(title, description, priority, deadline);
});

// --- Initial Load ---
getTasks();