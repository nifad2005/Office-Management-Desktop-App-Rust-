window.addEventListener("DOMContentLoaded", () => {
    const mainContent = document.getElementById('main-content');
    const links = document.querySelectorAll('.sidebar-menu a');

    function loadPage(page: string) {
        if (mainContent) {
            fetch(`/src/pages/${page}.html`)
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`Could not load page: ${page}`);
                    }
                    return response.text();
                })
                .then(html => {
                    mainContent.innerHTML = html;
                    setActiveLink(page);
                })
                .catch(error => {
                    mainContent.innerHTML = `<p>Error loading page: ${error.message}</p>`;
                });
        }
    }

    function setActiveLink(page: string) {
        links.forEach(link => {
            if (link.getAttribute('data-page') === page) {
                link.classList.add('active');
            } else {
                link.classList.remove('active');
            }
        });
    }

    links.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const page = link.getAttribute('data-page');
            if (page) {
                loadPage(page);
            }
        });
    });

    // Load initial page
    loadPage('dashboard');
});