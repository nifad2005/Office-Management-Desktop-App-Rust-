import { invoke } from "@tauri-apps/api/core";

async function renderTaskStatusChart() {
    try {
        const counts = await invoke('get_task_status_counts');
        
        const ctx = document.getElementById('task-status-chart').getContext('2d');
        new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: Object.keys(counts),
                datasets: [{
                    label: 'Task Status',
                    data: Object.values(counts),
                    backgroundColor: [
                        '#ffc107', // todo
                        '#007bff', // doing
                        '#28a745', // done
                    ],
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
            }
        });
    } catch (error) {
        console.error("Failed to render task status chart:", error);
    }
}

async function renderProductivityChart() {
    // This is a placeholder. A real implementation would fetch
    // data about tasks completed over time.
    const ctx = document.getElementById('productivity-chart').getContext('2d');
    new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
            datasets: [{
                label: 'Tasks Completed',
                data: [5, 8, 3, 6, 9], // dummy data
                backgroundColor: 'rgba(40, 167, 69, 0.2)',
                borderColor: 'rgba(40, 167, 69, 1)',
                borderWidth: 1,
                tension: 0.1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}


// --- Initial Load ---
renderTaskStatusChart();
renderProductivityChart();
