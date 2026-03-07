// ============================================
// History API SPA Router — with force re-render
// ============================================

const routes = {};
let currentCleanup = null;
let handleRoute = null;

export function registerRoute(path, handler) {
    // Normalise path (strip trailing slash)
    if (path !== '/' && path.endsWith('/')) {
        path = path.slice(0, -1);
    }
    routes[path] = handler;
}

export function navigate(path, forceRerender = false) {
    const currentPath = window.location.pathname;
    const currentSearch = window.location.search;
    const fullCurrent = currentPath + currentSearch;

    // Disable Android Pull-to-refresh on every new navigation by default
    if (window.Android && window.Android.enableSwipeRefresh) {
        window.Android.enableSwipeRefresh(false);
    }

    // Check if path is literally the same
    if (fullCurrent === path && forceRerender && handleRoute) {
        // Same route — force re-render without history change
        // We MUST dispatch routeChanged so existing components (timers, polling loops) can garbage collect
        // before the new UI mounts over them.
        window.dispatchEvent(new Event('routeChanged'));
        handleRoute();
    } else {
        window.history.pushState(null, '', path);
        window.dispatchEvent(new Event('routeChanged'));
    }
}

export function getCurrentRoute() {
    return window.location.pathname || '/login';
}

export function initRouter(defaultRoute = '/login') {
    handleRoute = async () => {
        let path = getCurrentRoute();
        let params = {};

        // Parse query string from standard location
        const searchParams = new URLSearchParams(window.location.search);
        for (const [key, val] of searchParams.entries()) {
            params[key] = val;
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

    // Listen to native back/forward buttons
    window.addEventListener('popstate', handleRoute);

    // Listen to our custom navigation event
    window.addEventListener('routeChanged', handleRoute);

    if (window.location.pathname === '/' || window.location.pathname === '') {
        navigate(defaultRoute);
    } else {
        handleRoute();
    }
}
