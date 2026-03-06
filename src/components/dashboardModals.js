// ============================================
// Dashboard Modals — Forms for Tasks & Routine
// ============================================

import { apiDeleteRoutineOverride } from '../utils/api.js';
import { showToast } from '../utils/ui.js';

export async function deleteRoutineOverride(overrideId, onSuccess) {
    try {
        await apiDeleteRoutineOverride(overrideId);
        showToast('Override removed, restored global class', 'success');
        if (onSuccess) onSuccess();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
