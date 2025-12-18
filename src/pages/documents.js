import { invoke } from "@tauri-apps/api/core";
import { readBinaryFile, writeBinaryFile, removeFile, exists, createDir } from '@tauri-apps/api/fs';
import { appDataDir } from '@tauri-apps/api/path';
import { open as openFile } from '@tauri-apps/plugin-opener';
import { open as openDialog } from '@tauri-apps/plugin-dialog';

const uploadBtn = document.getElementById('upload-file-btn');
const tableBody = document.getElementById('document-table-body');

// --- Helper Functions ---
function formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

async function getDocumentsDir() {
    const appData = await appDataDir();
    const documentsDir = `${appData}documents`;
    // Ensure the directory exists
    if (!(await exists(documentsDir))) {
        await createDir(documentsDir);
    }
    return documentsDir;
}

// --- Tauri Commands ---

async function listDocuments() {
    try {
        const documents = await invoke('list_documents');
        renderDocuments(documents);
    } catch (error) {
        console.error("Failed to list documents:", error);
    }
}

async function uploadFiles() {
    const selected = await openDialog({
        multiple: true,
        directory: false,
    });

    if (!selected) return;
    
    const documentsDir = await getDocumentsDir();

    const uploadPromises = selected.map(async (filePath) => {
        const contents = await readBinaryFile(filePath.path);
        const fileName = filePath.name;
        const destinationPath = `${documentsDir}\${fileName}`;
        return writeBinaryFile(destinationPath, contents);
    });

    try {
        await Promise.all(uploadPromises);
        listDocuments(); // Refresh the list
    } catch (error) {
        console.error("Failed to upload files:", error);
    }
}


async function deleteDocument(fileName) {
    if (!confirm(`Are you sure you want to delete ${fileName}?`)) {
        return;
    }
    try {
        const documentsDir = await getDocumentsDir();
        const filePath = `${documentsDir}\${fileName}`;
        await removeFile(filePath);
        listDocuments(); // Refresh list
    } catch (error) {
        console.error(`Failed to delete ${fileName}:`, error);
    }
}

async function openDocument(fileName) {
    try {
        const documentsDir = await getDocumentsDir();
        const filePath = `${documentsDir}\${fileName}`;
        await openFile(filePath);
    } catch (error) {
        console.error(`Failed to open ${fileName}:`, error);
    }
}


// --- UI Rendering ---

function renderDocuments(documents) {
    tableBody.innerHTML = '';
    documents.sort((a, b) => b.last_modified - a.last_modified); // Show newest first

    documents.forEach(doc => {
        const row = tableBody.insertRow();
        const lastModified = new Date(doc.last_modified * 1000).toLocaleString();

        row.innerHTML = `
            <td>${doc.name}</td>
            <td>${doc.file_type.toUpperCase()}</td>
            <td>${formatBytes(doc.size)}</td>
            <td>${lastModified}</td>
            <td>
                <button class="btn-secondary btn-open" data-name="${doc.name}">Open</button>
                <button class="btn-danger btn-delete" data-name="${doc.name}">Delete</button>
            </td>
        `;
    });
}

// --- Event Listeners ---

uploadBtn.addEventListener('click', uploadFiles);

tableBody.addEventListener('click', (e) => {
    const target = e.target;
    const fileName = target.dataset.name;

    if (target.classList.contains('btn-open')) {
        openDocument(fileName);
    } else if (target.classList.contains('btn-delete')) {
        deleteDocument(fileName);
    }
});


// --- Initial Load ---
listDocuments();
