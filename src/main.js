// ============================================
// CUET Course Helper — Main App Bootstrap
// ============================================

import { registerRoute, initRouter, navigate } from './utils/router.js';
import { isAuthenticated, getUser, initAuthListener, handleAuthCallback } from './utils/auth.js';
import { initStorage } from './utils/storage.js';
import { createSidebar, closeMobileSidebar } from './components/sidebar.js';
import { createTopbar } from './components/topbar.js';
import { createPDFViewer, openPDFViewer } from './components/pdfviewer.js';
import { renderLoginPage } from './pages/login.js';
import { renderRestrictedPage } from './pages/restricted.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderMaterials } from './pages/materials.js';
import { renderCalculators } from './pages/calculators.js';
import { renderTools } from './pages/tools.js';
import { renderCommunity } from './pages/community.js';
import { renderAdmin } from './pages/admin.js';
import { renderCRDirectory } from './pages/cr_directory.js';
import { renderAssessmentsPage } from './pages/assessments.js';

// ─── Handle Supabase Auth Callback (magic link / email confirmation) ───
// Supabase puts auth tokens in the URL hash (#access_token=...).
// We MUST intercept them before the hash-based router overwrites them.
(async () => {
    const hash = window.location.hash;
    if (hash && (hash.includes('access_token=') || hash.includes('type='))) {
        try {
            await handleAuthCallback(hash);
        } catch (e) {
            console.error('Auth callback failed:', e);
        }
        // Replace the auth hash with the dashboard route
        window.history.replaceState(null, '', '/dashboard');
        // Let the router render the new page
        navigate('/dashboard', true);
        return;
    }

    // Normal boot — only runs if NOT an auth callback
    bootApp();
})();

async function bootApp() {
    console.log('[bootApp] Starting application bootstrap...');
    try {
        // Init storage (fetches from cloud if authenticated, sets theme/font)
        console.log('[bootApp] Initializing storage...');
        await initStorage();
        console.log('[bootApp] Storage initialized.');

        // Listen for Supabase auth state changes (session restore, sign-out, etc.)
        console.log('[bootApp] Initializing auth listener...');
        initAuthListener();


        // Register routes
        registerRoute('/login', () => {
            renderLoginPage();
        });

        registerRoute('/restricted', () => {
            renderRestrictedPage();
        });

        registerRoute('/dashboard', (params = {}) => {
            if (!isAuthenticated()) { navigate('/login'); return; }
            ensureAppLayout();
            const main = document.getElementById('main-content');
            if (main) renderDashboard(main, params);
        });

        registerRoute('/materials', (params = {}) => {
            if (!isAuthenticated()) { navigate('/login'); return; }
            ensureAppLayout();
            const main = document.getElementById('main-content');
            if (main) renderMaterials(main, params);
        });

        registerRoute('/quick-access', (params = {}) => {
            if (!isAuthenticated()) { navigate('/login'); return; }
            ensureAppLayout();
            const main = document.getElementById('main-content');
            if (main) renderMaterials(main, params);
        });

        registerRoute('/calculators', (params = {}) => {
            if (!isAuthenticated()) { navigate('/login'); return; }
            ensureAppLayout();
            const main = document.getElementById('main-content');
            if (main) renderCalculators(main, params);
        });

        registerRoute('/tools', (params = {}) => {
            if (!isAuthenticated()) { navigate('/login'); return; }
            ensureAppLayout();
            const main = document.getElementById('main-content');
            if (main) renderTools(main, params);
        });

        registerRoute('/community', (params = {}) => {
            if (!isAuthenticated()) { navigate('/login'); return; }
            ensureAppLayout();
            const main = document.getElementById('main-content');
            if (main) renderCommunity(main, params);
        });

        registerRoute('/admin', (params = {}) => {
            if (!isAuthenticated()) { navigate('/login'); return; }
            const user = getUser();
            if (user?.role !== 'admin') {
                navigate('/dashboard');
                return;
            }
            ensureAppLayout();
            const main = document.getElementById('main-content');
            if (main) renderAdmin(main, params);
        });

        registerRoute('/cr-directory', (params = {}) => {
            if (!isAuthenticated()) { navigate('/login'); return; }
            ensureAppLayout();
            const main = document.getElementById('main-content');
            if (main) renderCRDirectory(main, params);
        });

        registerRoute('/assessments', (params = {}) => {
            if (!isAuthenticated()) { navigate('/login'); return; }
            ensureAppLayout();
            const main = document.getElementById('main-content');
            if (main) renderAssessmentsPage(main, params);
        });

        // App layout setup (runs once)
        let layoutReady = false;

        function ensureAppLayout() {
            if (layoutReady && document.querySelector('.app-layout')) return;

            const app = document.getElementById('app');
            app.innerHTML = '';

            // Create layout container
            const layout = document.createElement('div');
            layout.className = 'app-layout';

            // Sidebar
            const sidebar = createSidebar(handleNavigation);
            layout.appendChild(sidebar);

            // Sidebar overlay (mobile)
            const sidebarOverlay = document.createElement('div');
            sidebarOverlay.className = 'sidebar-overlay';
            sidebarOverlay.id = 'sidebar-overlay';
            sidebarOverlay.addEventListener('click', closeMobileSidebar);

            // Topbar
            const topbar = createTopbar();
            layout.appendChild(topbar);

            // Main content area
            const main = document.createElement('main');
            main.className = 'main-content';
            main.id = 'main-content';
            layout.appendChild(main);

            app.appendChild(layout);
            app.appendChild(sidebarOverlay);

            // PDF viewer
            const { panel, overlay } = createPDFViewer();
            app.appendChild(overlay);
            app.appendChild(panel);

            // Smart global search
            const searchInput = document.getElementById('global-search');
            if (searchInput) {
                // Searchable items: tools, pages, and quick access
                const searchableItems = [
                    { label: 'Dashboard', icon: 'fas fa-home', page: 'dashboard', params: {}, keywords: 'dashboard home overview' },
                    { label: 'GPA Calculator', icon: 'fas fa-calculator', page: 'calculators', params: { tab: 'gpa' }, keywords: 'gpa grade point average calculator' },
                    { label: 'CGPA Target', icon: 'fas fa-bullseye', page: 'calculators', params: { tab: 'cgpa' }, keywords: 'cgpa target cumulative grade calculator' },
                    { label: 'Required Marks', icon: 'fas fa-chart-line', page: 'calculators', params: { tab: 'marks' }, keywords: 'marks required final exam' },
                    { label: 'Exam Countdown', icon: 'fa-solid fa-clock', page: 'tools', params: { tab: 'countdown' }, keywords: 'exam countdown timer date' },
                    { label: 'Unit Converter', icon: 'fa-solid fa-exchange-alt', page: 'tools', params: { tab: 'converter' }, keywords: 'unit converter length mass temperature' },
                    { label: 'Scientific Calculator', icon: 'fa-solid fa-square-root-variable', page: 'tools', params: { tab: 'scientific' }, keywords: 'scientific calculator sin cos tan log degree' },
                    { label: 'Request a File', icon: 'fa-solid fa-file-circle-plus', page: 'community', params: { tab: 'request' }, keywords: 'request file upload' },
                    { label: 'Report Broken Link', icon: 'fa-solid fa-flag', page: 'community', params: { tab: 'report' }, keywords: 'report broken link' },
                    { label: 'Upload Materials', icon: 'fa-solid fa-cloud-upload-alt', page: 'community', params: { tab: 'upload' }, keywords: 'upload materials share' },
                    { label: 'Announcements', icon: 'fa-solid fa-bullhorn', page: 'community', params: { tab: 'announcements' }, keywords: 'announcements news' },
                ];

                // Build file items from Drive API (lazy loaded)
                let fileItems = [];
                let fileItemsLoaded = false;

                async function ensureFileItems() {
                    if (fileItemsLoaded) return;
                    try {
                        const { apiGetDriveFiles, apiDriveBrowse } = await import('./utils/api.js');
                        const driveRes = await apiGetDriveFiles();
                        if (!driveRes?.success || !driveRes.semesters) return;

                        for (const sem of driveRes.semesters) {
                            // Add subject folders as searchable
                            for (const sub of sem.subjects) {
                                fileItems.push({
                                    label: sub.file_name,
                                    detail: sem.semester,
                                    icon: 'fa-solid fa-folder-open',
                                    page: 'materials',
                                    params: { mappingId: sem.mappingId, folderId: sub.file_id, folderName: sub.file_name },
                                    keywords: (sub.file_name + ' ' + sem.semester).toLowerCase()
                                });

                                // Load files inside each subject for deep search
                                try {
                                    const browse = await apiDriveBrowse(sem.mappingId, sub.file_id);
                                    if (browse?.success && browse.files) {
                                        for (const f of browse.files) {
                                            if (!f.is_folder) {
                                                fileItems.push({
                                                    label: f.file_name,
                                                    detail: sub.file_name + ' · ' + sem.semester,
                                                    icon: 'fa-solid fa-file-lines',
                                                    page: 'materials',
                                                    params: { mappingId: sem.mappingId, folderId: sub.file_id, folderName: sub.file_name },
                                                    keywords: (f.file_name + ' ' + sub.file_name + ' ' + sem.semester).toLowerCase()
                                                });
                                            }
                                        }
                                    }
                                } catch (_) { /* skip if browse fails */ }
                            }
                        }
                        fileItemsLoaded = true;
                    } catch (_) { /* silently fail */ }
                }

                // Start loading file items in background
                ensureFileItems();

                // Create dropdown
                let dropdown = document.createElement('div');
                dropdown.className = 'search-dropdown';
                dropdown.id = 'search-dropdown';
                searchInput.parentElement.style.position = 'relative';
                searchInput.parentElement.appendChild(dropdown);

                let debounceTimer = null;

                searchInput.addEventListener('input', () => {
                    clearTimeout(debounceTimer);
                    debounceTimer = setTimeout(() => {
                        const query = searchInput.value.toLowerCase().trim();
                        if (!query) { dropdown.innerHTML = ''; dropdown.classList.remove('visible'); return; }

                        // Search tools/pages
                        const toolResults = searchableItems.filter(item =>
                            item.label.toLowerCase().includes(query) || item.keywords.includes(query)
                        ).slice(0, 5);

                        // Search files & subjects
                        const fileResults = fileItems.filter(item =>
                            item.label.toLowerCase().includes(query) || item.keywords.includes(query)
                        ).slice(0, 8);

                        if (toolResults.length === 0 && fileResults.length === 0) {
                            dropdown.innerHTML = `<div class="search-dropdown-empty"><i class="fas fa-search"></i> No results for "${query}"</div>`;
                            dropdown.classList.add('visible');
                            return;
                        }

                        let html = '';
                        if (toolResults.length > 0) {
                            html += `<div class="search-dropdown-section">Tools & Pages</div>`;
                            html += toolResults.map(item => `
                        <div class="search-dropdown-item" data-page="${item.page}" data-params='${JSON.stringify(item.params)}'>
                            <span>${item.label}</span>
                        </div>
                    `).join('');
                        }
                        if (fileResults.length > 0) {
                            html += `<div class="search-dropdown-section">Subjects & Files</div>`;
                            html += fileResults.map(item => `
                        <div class="search-dropdown-item" data-page="${item.page}" data-params='${JSON.stringify(item.params)}'>
                            <div style="flex:1;min-width:0">
                                <div style="word-break:break-word;line-height:1.3">${item.label}</div>
                                ${item.detail ? `<div style="font-size:0.65rem;color:var(--text-tertiary)">${item.detail}</div>` : ''}
                            </div>
                        </div>
                    `).join('');
                        }
                        dropdown.innerHTML = html;
                        dropdown.classList.add('visible');

                        // Click handlers for results
                        dropdown.querySelectorAll('.search-dropdown-item').forEach(el => {
                            el.addEventListener('click', () => {
                                const page = el.dataset.page;
                                const params = JSON.parse(el.dataset.params);
                                dropdown.innerHTML = '';
                                dropdown.classList.remove('visible');
                                searchInput.value = '';

                                if (page === 'pdf-viewer') {
                                    openPDFViewer(params);
                                } else {
                                    const qs = new URLSearchParams(params).toString();
                                    const path = '/' + page + (qs ? '?' + qs : '');
                                    navigate(path, true);
                                }
                            });
                        });
                    }, 150);
                });

                // Enter key — go to first result or materials
                searchInput.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        const firstItem = dropdown.querySelector('.search-dropdown-item');
                        if (firstItem) {
                            firstItem.click();
                        } else {
                            const query = searchInput.value.trim();
                            if (query) {
                                navigate('/materials?searchQuery=' + encodeURIComponent(query), true);
                            }
                        }
                        dropdown.innerHTML = '';
                        dropdown.classList.remove('visible');
                    }
                    if (e.key === 'Escape') {
                        dropdown.innerHTML = '';
                        dropdown.classList.remove('visible');
                        searchInput.blur();
                    }
                });

                // Close dropdown on click outside
                document.addEventListener('click', (e) => {
                    if (!searchInput.parentElement.contains(e.target)) {
                        dropdown.innerHTML = '';
                        dropdown.classList.remove('visible');
                    }
                });
            }

            layoutReady = true;
        }

        function handleNavigation(page, params = {}) {
            closeMobileSidebar();
            const qs = new URLSearchParams(params).toString();
            const path = '/' + page + (qs ? '?' + qs : '');
            navigate(path, true);
        }

        // Initialize router
        const defaultRoute = isAuthenticated() ? '/dashboard' : '/login';
        initRouter(defaultRoute);
    } catch (e) {
        console.error('[bootApp] Critical error during initialization:', e);
    }
}
