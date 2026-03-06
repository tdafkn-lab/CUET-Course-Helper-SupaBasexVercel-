// ============================================
// Data Storage & Cloud Sync Helpers
// Seamlessly syncs between localStorage and SQLite
// ============================================

import { apiGetPreferences, apiSavePreferences, apiGetActivity, apiSaveActivity, apiRemoveActivity, apiSubmitCommunityForm } from './api.js';
import { isAuthenticated } from './auth.js';

const KEYS = {
    bookmarks: 'cuet_bookmarks',
    recentlyViewed: 'cuet_recently_viewed',
    lastOpened: 'cuet_last_opened',
    fontSize: 'cuet_font_size',
    theme: 'cuet_theme'
};

// --- In-Memory State & Initialization ---
let state = {
    bookmarks: [],
    recentlyViewed: [],
    lastOpened: null,
    preferences: { theme: 'dark', fontSize: 1.0 }
};

// Call this on app start and after login
export async function initStorage() {
    console.log('[initStorage] Started');
    if (isAuthenticated()) {
        try {
            console.log('[initStorage] User is authenticated, fetching from cloud...');
            // Fetch from Cloud sequentially to prevent gotrue-js lock deadlocks on boot!
            const prefs = await apiGetPreferences();
            const bkmks = await apiGetActivity('bookmark');
            const recents = await apiGetActivity('recent');
            const last = await apiGetActivity('last_opened');

            console.log('[initStorage] Cloud fetch complete');

            state.preferences = prefs.preferences;
            state.bookmarks = bkmks.items;
            state.recentlyViewed = recents.items;
            state.lastOpened = last.items[0] || null;

            // Sync to local cache
            localStorage.setItem(KEYS.theme, state.preferences.theme);
            localStorage.setItem(KEYS.fontSize, state.preferences.fontSize);
            localStorage.setItem(KEYS.bookmarks, JSON.stringify(state.bookmarks));
            localStorage.setItem(KEYS.recentlyViewed, JSON.stringify(state.recentlyViewed));
            if (state.lastOpened) localStorage.setItem(KEYS.lastOpened, JSON.stringify(state.lastOpened));
        } catch (err) {
            console.error('[initStorage] Cloud sync failed, falling back to local storage', err);
            loadLocalState();
        }
    } else {
        console.log('[initStorage] User not authenticated, loading local state');
        loadLocalState();
    }

    console.log('[initStorage] Applying preferences');
    applyPreferences();
    console.log('[initStorage] Finished');
}

function loadLocalState() {
    try { state.bookmarks = JSON.parse(localStorage.getItem(KEYS.bookmarks)) || []; } catch { }
    try { state.recentlyViewed = JSON.parse(localStorage.getItem(KEYS.recentlyViewed)) || []; } catch { }
    try { state.lastOpened = JSON.parse(localStorage.getItem(KEYS.lastOpened)) || null; } catch { }
    state.preferences.theme = localStorage.getItem(KEYS.theme) || 'dark';
    state.preferences.fontSize = parseFloat(localStorage.getItem(KEYS.fontSize)) || 1.0;
}

// --- Bookmarks ---
export function getBookmarks() {
    return state.bookmarks;
}

export async function addBookmark(file) {
    if (!state.bookmarks.find(b => b.id === file.id)) {
        const item = { ...file, bookmarkedAt: Date.now() };
        state.bookmarks.unshift(item);
        localStorage.setItem(KEYS.bookmarks, JSON.stringify(state.bookmarks));

        if (isAuthenticated()) {
            apiSaveActivity('bookmark', item).catch(console.error); // Fire and forget
        }
    }
    return state.bookmarks;
}

export async function removeBookmark(fileId) {
    state.bookmarks = state.bookmarks.filter(b => b.id !== fileId);
    localStorage.setItem(KEYS.bookmarks, JSON.stringify(state.bookmarks));

    if (isAuthenticated()) {
        apiRemoveActivity('bookmark', fileId).catch(console.error);
    }
    return state.bookmarks;
}

export function isBookmarked(fileId) {
    return state.bookmarks.some(b => b.id === fileId);
}

export async function toggleBookmark(file) {
    if (isBookmarked(file.id)) {
        return { bookmarks: await removeBookmark(file.id), added: false };
    } else {
        return { bookmarks: await addBookmark(file), added: true };
    }
}

// --- Recently Viewed ---
export function getRecentlyViewed() {
    return state.recentlyViewed;
}

export async function addRecentlyViewed(file) {
    const item = { ...file, viewedAt: Date.now() };
    state.recentlyViewed = state.recentlyViewed.filter(r => r.id !== file.id);
    state.recentlyViewed.unshift(item);
    state.recentlyViewed = state.recentlyViewed.slice(0, 20);

    localStorage.setItem(KEYS.recentlyViewed, JSON.stringify(state.recentlyViewed));

    if (isAuthenticated()) {
        apiSaveActivity('recent', item).catch(console.error);
    }
}

// --- Continue Reading (Last Opened) ---
export function getLastOpened() {
    return state.lastOpened;
}

export async function setLastOpened(file) {
    const item = { ...file, openedAt: Date.now() };
    state.lastOpened = item;
    localStorage.setItem(KEYS.lastOpened, JSON.stringify(item));

    if (isAuthenticated()) {
        apiSaveActivity('last_opened', item).catch(console.error);
    }
}

// --- Preferences ---
export function getFontSize() {
    return state.preferences.fontSize;
}

export async function setFontSize(scale) {
    state.preferences.fontSize = scale;
    localStorage.setItem(KEYS.fontSize, scale.toString());
    applyPreferences();

    if (isAuthenticated()) {
        apiSavePreferences(state.preferences.theme, scale).catch(console.error);
    }
}

export function getTheme() {
    return state.preferences.theme;
}

export async function setTheme(theme) {
    state.preferences.theme = theme;
    localStorage.setItem(KEYS.theme, theme);
    applyPreferences();

    if (isAuthenticated()) {
        apiSavePreferences(theme, state.preferences.fontSize).catch(console.error);
    }
}

export function applyPreferences() {
    document.documentElement.style.setProperty('--font-scale', state.preferences.fontSize);

    const theme = state.preferences.theme;
    if (theme === 'purple') {
        document.documentElement.setAttribute('data-theme', 'purple');
    } else if (theme === 'mono') {
        document.documentElement.setAttribute('data-theme', 'mono');
    } else {
        // Navy is default — no data-theme attribute
        document.documentElement.removeAttribute('data-theme');
    }
}

// --- Community Forms ---
export async function saveRequest(data) {
    if (isAuthenticated()) {
        await apiSubmitCommunityForm('request', data);
    }
}

export async function saveReport(data) {
    if (isAuthenticated()) {
        await apiSubmitCommunityForm('report', data);
    }
}

export async function saveUpload(data) {
    if (isAuthenticated()) {
        await apiSubmitCommunityForm('upload', data);
    }
}
