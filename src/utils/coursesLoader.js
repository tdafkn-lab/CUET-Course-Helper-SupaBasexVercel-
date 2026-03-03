// ============================================
// Courses Data Loader — Now returns empty data
// since resources are loaded from Drive API
// ============================================

/**
 * Returns empty courses structure.
 * Materials page still references this but resources now come from drive_files API.
 * @returns {Promise<{semesters: Array, quickAccess: Object}>}
 */
export async function getCoursesData() {
    return { semesters: [], quickAccess: { lastNightStudy: [] } };
}

export function getCoursesDataSync() {
    return { semesters: [], quickAccess: { lastNightStudy: [] } };
}

export function preloadCoursesData() {
    // No-op — resources now loaded from Drive API
}
