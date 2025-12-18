import { invoke } from "@tauri-apps/api/core";

const modal = document.getElementById("add-employee-modal");
const btn = document.getElementById("add-employee-btn");
const span = document.getElementsByClassName("close-btn")[0];
const form = document.getElementById('add-employee-form');
const tableBody = document.getElementById('employee-table-body');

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

async function getEmployees() {
    try {
        const employees = await invoke('get_employees');
        renderEmployees(employees);
    } catch (error) {
        console.error("Failed to get employees:", error);
    }
}

async function addEmployee(name, role, department, skills) {
    try {
        await invoke('add_employee', { name, role, department, skills });
        getEmployees(); // Refresh the list
        form.reset();
        modal.style.display = "none";
    } catch (error) {
        console.error("Failed to add employee:", error);
    }
}

async function deleteEmployee(id) {
    if (!confirm("Are you sure you want to delete this employee?")) {
        return;
    }
    try {
        await invoke('delete_employee', { id });
        getEmployees(); // Refresh the list
    } catch (error) {
        console.error("Failed to delete employee:", error);
    }
}

// --- UI Rendering ---

function renderEmployees(employees) {
    tableBody.innerHTML = ''; // Clear existing rows
    employees.forEach(emp => {
        const row = tableBody.insertRow();
        row.innerHTML = `
            <td>${emp.name}</td>
            <td>${emp.role}</td>
            <td>${emp.department}</td>
            <td><span class="status-${emp.status.toLowerCase()}">${emp.status}</span></td>
            <td>
                <button class="btn-secondary btn-view" data-id="${emp.id}">View</button>
                <button class="btn-danger btn-delete" data-id="${emp.id}">Delete</button>
            </td>
        `;
    });
}


// --- Event Listeners ---

form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.elements['name'].value;
    const role = form.elements['role'].value;
    const department = form.elements['department'].value;
    const skills = form.elements['skills'].value;
    addEmployee(name, role, department, skills);
});

tableBody.addEventListener('click', (e) => {
    const target = e.target;
    if (target.classList.contains('btn-delete')) {
        const id = parseInt(target.getAttribute('data-id'));
        deleteEmployee(id);
    }
    // Add logic for 'View' button later
});


// --- Initial Load ---
getEmployees();