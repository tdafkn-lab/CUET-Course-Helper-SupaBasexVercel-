// ============================================
// Hash-based SPA Router — with force re-render
// ============================================

const routes = {};
let currentCleanup = null;
let handleRoute = null;

export function registerRoute(path, handler) {
    routes[path] = handler;
}

export function navigate(path, forceRerender = false) {
    const currentHash = window.location.hash.slice(1);
    if (currentHash === path && forceRerender && handleRoute) {
        // Same route — force re-render without hash change
        handleRoute();
    } else {
        window.location.hash = path;
    }
}

export function getCurrentRoute() {
    return window.location.hash.slice(1) || '/login';
}

export function initRouter(defaultRoute = '/login') {
    handleRoute = async () => {
        let path = getCurrentRoute();
        let params = {};

        // Parse query string inside the hash e.g. `/calculators?tab=cgpa`
        if (path.includes('?')) {
            const parts = path.split('?');
            path = parts[0];
            const qs = new URLSearchParams(parts[1]);
            for (const [key, val] of qs.entries()) {
                params[key] = val;
            }
        }

        // Run cleanup for previous page
        if (currentCleanup && typeof currentCleanup === 'function') {
            currentCleanup();
            currentCleanup = null;
        }

        // Find matching route
        let handler = routes[path];

        // Check for parameterized routes
        if (!handler) {
            for (const [pattern, h] of Object.entries(routes)) {
                if (pattern.includes(':')) {
                    const regex = new RegExp('^' + pattern.replace(/:[^/]+/g, '([^/]+)') + '$');
                    const match = path.match(regex);
                    if (match) {
                        handler = h;
                        break;
                    }
                }
            }
        }

        if (handler) {
            const result = await handler(params);
            if (typeof result === 'function') {
                currentCleanup = result;
            }
        } else if (routes[defaultRoute]) {
            navigate(defaultRoute);
        }
    };

    window.addEventListener('hashchange', handleRoute);

    if (!window.location.hash) {
        window.location.hash = defaultRoute;
    } else {
        handleRoute();
    }
}
