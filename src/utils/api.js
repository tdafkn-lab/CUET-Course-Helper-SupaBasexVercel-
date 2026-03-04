// ============================================
// Core API Utility — Supabase Client Queries
// Replaces all Express/fetch API calls with
// direct Supabase JS client operations.
// ============================================

import { supabase } from './supabase.js';
import { getUser, logout } from './auth.js';
import { showError } from './ui.js';

// Helper: get current user ID from cached profile
function uid() {
    const u = getUser();
    if (!u) throw new Error('Not authenticated');
    return u.id;
}

// Helper: throw on Supabase error
function check(error, fallback = 'Request failed') {
    if (error) {
        console.error('[Supabase Error]', fallback, error);
        throw new Error(error.message || fallback);
    }
}

// --- User Preferences Sync ---
export async function apiGetPreferences() {
    const { data, error } = await supabase
        .from('user_preferences')
        .select('theme, font_size')
        .eq('user_id', uid())
        .maybeSingle();
    check(error, 'Failed to fetch preferences');
    return { success: true, preferences: data || { theme: 'dark', font_size: 1.0 } };
}

export async function apiSavePreferences(theme, fontSize) {
    const { error } = await supabase
        .from('user_preferences')
        .upsert({ user_id: uid(), theme: theme || 'dark', font_size: fontSize || 1.0 }, { onConflict: 'user_id' });
    check(error, 'Failed to save preferences');
    return { success: true };
}

// --- User Activity Sync ---
export async function apiGetActivity(type) {
    const { data, error } = await supabase
        .from('user_activity')
        .select('file_id, file_data, created_at')
        .eq('user_id', uid())
        .eq('activity_type', type)
        .order('created_at', { ascending: false });
    check(error, 'Failed to fetch activity');
    const items = (data || []).map(r => ({ ...r.file_data, _syncedAt: r.created_at }));
    return { success: true, items };
}

export async function apiSaveActivity(type, file) {
    const userId = uid();

    // If last_opened, delete existing first
    if (type === 'last_opened') {
        await supabase.from('user_activity').delete().eq('user_id', userId).eq('activity_type', type);
    }

    // Remove existing duplicate (bumps to top with new timestamp)
    await supabase.from('user_activity').delete()
        .eq('user_id', userId).eq('activity_type', type).eq('file_id', file.id);

    // Insert new
    const { error } = await supabase.from('user_activity').insert({
        user_id: userId,
        activity_type: type,
        file_id: file.id,
        file_data: file
    });
    check(error, 'Failed to save activity');

    // Cap recent at 20
    if (type === 'recent') {
        const { data: all } = await supabase
            .from('user_activity')
            .select('id')
            .eq('user_id', userId)
            .eq('activity_type', 'recent')
            .order('created_at', { ascending: false });
        if (all && all.length > 20) {
            const idsToDelete = all.slice(20).map(r => r.id);
            await supabase.from('user_activity').delete().in('id', idsToDelete);
        }
    }
    return { success: true };
}

export async function apiRemoveActivity(type, fileId) {
    const { error } = await supabase.from('user_activity').delete()
        .eq('user_id', uid()).eq('activity_type', type).eq('file_id', fileId);
    check(error, 'Failed to delete activity');
    return { success: true };
}

// --- Community Submissions ---
export async function apiSubmitCommunityForm(type, data) {
    const { data: row, error } = await supabase.from('community_submissions').insert({
        user_id: uid(), type, data, status: 'pending'
    }).select('id').single();
    check(error, 'Failed to save submission');
    return { success: true, submissionId: row.id };
}

export async function apiGetAnnouncements() {
    const { data, error } = await supabase
        .from('announcements')
        .select('id, title, content, priority, created_at')
        .order('created_at', { ascending: false });
    check(error, 'Failed to fetch announcements');
    const announcements = (data || []).map(r => ({
        ...r, date: r.created_at ? r.created_at.split('T')[0] : null
    }));
    return { success: true, announcements };
}

// --- Personalized Dashboard ---

export async function apiUpdateProfile(department, activeSemesterId) {
    const { error } = await supabase
        .from('profiles')
        .update({ active_semester_id: activeSemesterId || null })
        .eq('id', uid());
    check(error, 'Failed to update user profile');
    return { success: true };
}

export async function apiUploadAvatar(base64String) {
    if (base64String && base64String.length > 2 * 1024 * 1024 * 1.37) {
        throw new Error('Image size exceeds 2MB limit.');
    }
    const { error } = await supabase
        .from('profiles')
        .update({ avatar: base64String || null })
        .eq('id', uid());
    check(error, 'Failed to save avatar');
    return { success: true, message: 'Avatar updated successfully' };
}

export async function apiGetAvatar() {
    const { data, error } = await supabase
        .from('profiles')
        .select('avatar')
        .eq('id', uid())
        .single();
    check(error, 'Failed to fetch avatar');
    return { success: true, avatar: data ? data.avatar : null };
}

export async function apiGetRoutine() {
    const user = getUser();
    if (!user) throw new Error('Not authenticated');

    const batch = user.batch || '24';
    const deptCode = user.department_code || '03';
    const section = user.section || 'A';

    // Fetch global routines for user's batch/dept
    let { data: globalRoutines, error } = await supabase
        .from('global_routines')
        .select('*')
        .eq('batch', batch)
        .eq('department', deptCode);
    check(error, 'Failed to fetch routines');
    globalRoutines = globalRoutines || [];

    // Filter by section (same logic as original Express code)
    globalRoutines = globalRoutines.filter(r => {
        if (r.subject) {
            const secMatch = r.subject.match(/\(Sec\s+([^)]+)\)/i);
            if (secMatch) {
                const targetSecs = secMatch[1].toUpperCase();
                return targetSecs.includes((section || 'A').toUpperCase());
            }
        }
        if (!r.room) return true;
        const roomVal = r.room.trim().toUpperCase();
        if (roomVal.length === 1 && ['A', 'B', 'C'].includes(roomVal)) {
            return roomVal === section;
        }
        return true;
    });

    // Fetch user overrides
    const { data: userOverrides } = await supabase
        .from('user_routine')
        .select('*')
        .eq('user_id', uid());

    let mergedRoutine = [...globalRoutines];

    for (const override of (userOverrides || [])) {
        if (override.global_routine_id) {
            if (override.is_hidden) {
                mergedRoutine = mergedRoutine.filter(r => r.id !== override.global_routine_id);
            } else {
                const idx = mergedRoutine.findIndex(r => r.id === override.global_routine_id);
                if (idx !== -1) {
                    mergedRoutine[idx] = {
                        ...mergedRoutine[idx],
                        day: override.day || mergedRoutine[idx].day,
                        time: override.time || mergedRoutine[idx].time,
                        subject: override.subject || mergedRoutine[idx].subject,
                        room: override.room || mergedRoutine[idx].room,
                        type: override.type || mergedRoutine[idx].type,
                        teacher: override.teacher || mergedRoutine[idx].teacher,
                        isCustomized: true,
                        overrideId: override.id
                    };
                }
            }
        } else if (override.is_custom) {
            mergedRoutine.push({
                id: `custom_${override.id}`,
                day: override.day,
                time: override.time,
                subject: override.subject,
                room: override.room,
                type: override.type,
                teacher: override.teacher,
                isCustom: true,
                overrideId: override.id
            });
        }
    }

    return { success: true, routine: mergedRoutine, batch, department: deptCode, section };
}

export async function apiSaveRoutineOverride(data) {
    const { data: row, error } = await supabase.from('user_routine').insert({
        user_id: uid(),
        global_routine_id: data.globalRoutineId || null,
        day: data.day || null,
        time: data.time || null,
        subject: data.subject || null,
        room: data.room || null,
        type: data.type || null,
        is_hidden: data.isHidden || false,
        is_custom: data.isCustom || false
    }).select('id').single();
    check(error, 'Failed to apply routine override');
    return { success: true, overrideId: row.id };
}

export async function apiDeleteRoutineOverride(id) {
    const { error } = await supabase.from('user_routine').delete()
        .eq('id', id).eq('user_id', uid());
    check(error, 'Failed to delete override');
    return { success: true };
}

// --- Simplified To-Do List ---
export async function apiGetTodos() {
    const { data, error } = await supabase
        .from('simple_todos')
        .select('id, text, created_at')
        .eq('user_id', uid())
        .order('created_at', { ascending: true });
    check(error, 'Failed to fetch todos');
    return { success: true, todos: data || [] };
}

export async function apiAddTodo(text) {
    if (!text || !text.trim()) throw new Error('Task text is required');
    const { data: row, error } = await supabase.from('simple_todos').insert({
        user_id: uid(), text: text.trim()
    }).select('id').single();
    check(error, 'Failed to add todo');
    return { success: true, id: row.id };
}

export async function apiDeleteTodo(id) {
    const { error, count } = await supabase.from('simple_todos').delete()
        .eq('id', id).eq('user_id', uid());
    check(error, 'Failed to delete todo');
    return { success: true };
}

// --- CR Contacts Directory ---
export async function apiGetStudentCRs() {
    const user = getUser();
    const deptCode = user?.department_code || '03';
    const batch = user?.batch || '24';

    const { data, error } = await supabase
        .from('cr_contacts')
        .select('id, name, phone_number, email, facebook_link, position')
        .eq('department_code', deptCode)
        .eq('batch', batch)
        .order('name', { ascending: true });
    check(error, 'Failed to fetch CR directory');
    return { success: true, cr_contacts: data || [], department: deptCode, batch };
}

export async function apiGetAdminCRs() {
    const { data, error } = await supabase
        .from('cr_contacts')
        .select('*')
        .order('batch', { ascending: false })
        .order('department_code', { ascending: true })
        .order('name', { ascending: true });
    check(error, 'Failed to fetch CRs');
    return { success: true, cr_contacts: data || [] };
}

export async function apiAddCR(crData) {
    const { data: row, error } = await supabase.from('cr_contacts').insert(crData).select('id').single();
    check(error, 'Failed to add CR');
    return { success: true, id: row.id };
}

export async function apiUpdateCR(id, crData) {
    crData.updated_at = new Date().toISOString();
    const { error } = await supabase.from('cr_contacts').update(crData).eq('id', id);
    check(error, 'Failed to update CR');
    return { success: true, message: 'CR updated' };
}

export async function apiDeleteCR(id) {
    const { error } = await supabase.from('cr_contacts').delete().eq('id', id);
    check(error, 'Failed to delete CR');
    return { success: true, message: 'CR deleted' };
}

// --- Flappy Bird Leaderboard ---
export async function apiGetFlappyLeaderboard() {
    // Get top 10 scores grouped by user
    const { data, error } = await supabase
        .from('flappy_scores')
        .select('roll_number, score')
        .order('score', { ascending: false })
        .limit(50);
    check(error, 'Failed to fetch leaderboard');

    // Group by roll_number, take max score per user
    const scoreMap = {};
    for (const row of (data || [])) {
        if (!scoreMap[row.roll_number] || row.score > scoreMap[row.roll_number]) {
            scoreMap[row.roll_number] = row.score;
        }
    }
    const leaderboard = Object.entries(scoreMap)
        .map(([roll, score]) => ({ roll, score }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);

    return { success: true, leaderboard };
}

export async function apiSaveFlappyScore(score, roll_number) {
    if (typeof score !== 'number' || !roll_number) throw new Error('Valid score and roll_number are required');

    const userId = uid();
    // Check existing high score
    const { data: existing } = await supabase
        .from('flappy_scores')
        .select('score')
        .eq('user_id', userId)
        .order('score', { ascending: false })
        .limit(1);

    let newHighScore = false;
    const topScore = existing?.[0]?.score;
    if (topScore == null || score > topScore) {
        const { error } = await supabase.from('flappy_scores').insert({
            user_id: userId, roll_number, score
        });
        check(error, 'Failed to save score');
        newHighScore = true;
    }
    return { success: true, newHighScore };
}

// --- Admin: Section Rules Management ---
export async function apiGetSectionRules() {
    const { data, error } = await supabase
        .from('section_rules')
        .select('*, departments!section_rules_department_code_fkey(name)')
        .order('department_code')
        .order('roll_start');

    // Fallback: if FK join fails, do separate query
    if (error) {
        const { data: rules, error: e2 } = await supabase
            .from('section_rules')
            .select('*')
            .order('department_code')
            .order('roll_start');
        check(e2, 'Failed to fetch section rules');

        // Attach department names manually
        const { data: depts } = await supabase.from('departments').select('code, name');
        const deptMap = {};
        (depts || []).forEach(d => { deptMap[d.code] = d.name; });
        const enriched = (rules || []).map(r => ({ ...r, department_name: deptMap[r.department_code] || null }));
        return { success: true, rules: enriched };
    }

    const rules = (data || []).map(r => ({
        ...r,
        department_name: r.departments?.name || null,
        departments: undefined
    }));
    return { success: true, rules };
}

export async function apiUpdateSectionRule(id, ruleData) {
    const { error } = await supabase.from('section_rules').update(ruleData).eq('id', id);
    check(error, 'Failed to update section rule');
    return { success: true, message: 'Section rule updated' };
}

export async function apiAddSectionRule(ruleData) {
    const { data: row, error } = await supabase.from('section_rules').insert(ruleData).select('id').single();
    check(error, 'Failed to add section rule');
    return { success: true, id: row.id };
}

export async function apiDeleteSectionRule(id) {
    const { error } = await supabase.from('section_rules').delete().eq('id', id);
    check(error, 'Failed to delete section rule');
    return { success: true, message: 'Section rule deleted' };
}

// --- Admin: Departments ---
export async function apiGetDepartments() {
    const { data, error } = await supabase.from('departments').select('*').order('code');
    check(error, 'Failed to fetch departments');
    return { success: true, departments: data || [] };
}

// --- Admin: Users ---
export async function apiGetUsers(page = 1, limit = 25, search = '') {
    let query = supabase
        .from('profiles')
        .select('id, email, name, batch, department, department_code, roll, section, role, auth_method, created_at', { count: 'exact' });

    if (search) {
        query = query.or(`email.ilike.%${search}%,name.ilike.%${search}%,department.ilike.%${search}%,role.ilike.%${search}%`);
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;

    const { data, error, count } = await query
        .order('created_at', { ascending: false })
        .range(from, to);
    check(error, 'Failed to fetch users');

    const total = count || 0;
    return { success: true, users: data || [], total, page, totalPages: Math.ceil(total / limit) };
}

// --- Admin: Routines ---
export async function apiUploadRoutines(batch, department, routines) {
    if (!batch || !department || !Array.isArray(routines)) {
        throw new Error('Batch, department, and routines array are required');
    }

    // Delete existing routines for this batch/dept
    await supabase.from('global_routines').delete().eq('batch', batch).eq('department', department);

    // Insert new routines
    const rows = routines.map(r => ({
        batch, department,
        day: r.day, time: r.time, subject: r.subject,
        room: r.room || null, type: r.type || 'Theory', teacher: r.teacher || ''
    }));

    const { error } = await supabase.from('global_routines').insert(rows);
    check(error, 'Failed to upload routines');
    return { success: true, message: `Routines updated for Batch ${batch} ${department}` };
}

// --- Admin: Community Submissions ---
// These are handled by admin pages that need full CRUD

// --- Admin: Announcements ---
// POST/DELETE handled by admin page directly via supabase

// --- Admin: Drive Mappings ---
export async function apiGetDriveMappings() {
    const { data: mappings, error } = await supabase
        .from('drive_mappings')
        .select('*')
        .order('department_id')
        .order('batch')
        .order('semester');
    check(error, 'Failed to fetch drive mappings');

    // Attach department names
    const { data: depts } = await supabase.from('departments').select('code, name');
    const deptMap = {};
    (depts || []).forEach(d => { deptMap[d.code] = d.name; });

    if (!mappings || mappings.length === 0) {
        return { success: true, mappings: [] };
    }

    // Get file counts for all mappings in one query (eliminates N+1)
    const mappingIds = mappings.map(m => m.id);
    const { data: allFiles } = await supabase
        .from('drive_files')
        .select('mapping_id')
        .in('mapping_id', mappingIds);

    const countMap = {};
    for (const f of (allFiles || [])) {
        countMap[f.mapping_id] = (countMap[f.mapping_id] || 0) + 1;
    }

    const enriched = mappings.map(m => ({
        ...m,
        department_name: deptMap[m.department_id] || null,
        file_count: countMap[m.id] || 0
    }));
    return { success: true, mappings: enriched };
}

export async function apiAddDriveMapping(data) {
    const { data: row, error } = await supabase.from('drive_mappings').insert(data).select('id').single();
    check(error, 'Failed to add drive mapping');
    return { success: true, id: row.id };
}

export async function apiDeleteDriveMapping(id) {
    await supabase.from('drive_files').delete().eq('mapping_id', id);
    const { error } = await supabase.from('drive_mappings').delete().eq('id', id);
    check(error, 'Failed to delete mapping');
    return { success: true, message: 'Mapping and associated files deleted' };
}

export async function apiSyncDriveMapping(id) {
    // Check sync cooldown (3 days)
    const { data: mapping, error: mapErr } = await supabase
        .from('drive_mappings')
        .select('last_synced_at')
        .eq('id', id)
        .single();
    if (!mapErr && mapping?.last_synced_at) {
        const lastSync = new Date(mapping.last_synced_at);
        const now = new Date();
        const diffDays = (now - lastSync) / (1000 * 60 * 60 * 24);
        if (diffDays < 3) {
            throw new Error(`Drive already synced recently. Last sync: ${lastSync.toLocaleString()}. Try again after 3 days.`);
        }
    }

    // Refresh the session to ensure we have a fresh JWT before calling the Edge Function
    const { data: { session }, error: refreshError } = await supabase.auth.refreshSession();
    if (refreshError) {
        console.warn('[apiSyncDriveMapping] Session refresh failed:', refreshError);
        // Continue anyway if we still have a cached session, but the refresh failure is a bad sign
    }

    console.log('[apiSyncDriveMapping] Attempting sync for mapping:', id);
    console.log('[apiSyncDriveMapping] User email:', session?.user?.email);
    console.log('[apiSyncDriveMapping] Auth Role in JWT:', session?.user?.role);

    const { data, error: invokeError } = await supabase.functions.invoke('drive-sync', {
        body: { mapping_id: id }
    });

    if (invokeError) {
        console.error('[apiSyncDriveMapping] Invoke error details:', {
            message: invokeError.message,
            status: invokeError.status,
            name: invokeError.name
        });
        throw invokeError;
    }

    console.log('[apiSyncDriveMapping] Sync success:', data);
    return { success: true, ...data };
}

export async function apiGetSyncStatus() {
    const { count } = await supabase
        .from('drive_files')
        .select('id', { count: 'exact', head: true });
    return {
        success: true,
        lastSync: null, // Status tracked client-side now
        totalResources: count || 0
    };
}

// --- Student: Drive Files ---
export async function apiGetDriveFiles() {
    const user = getUser();
    if (!user?.department_code || !user?.batch) {
        return { success: true, semesters: [] };
    }

    const { data: mappings, error } = await supabase
        .from('drive_mappings')
        .select('id, semester, folder_id, last_synced_at')
        .eq('department_id', user.department_code)
        .eq('batch', user.batch)
        .order('semester');
    check(error, 'Failed to fetch resources');

    if (!mappings || mappings.length === 0) {
        return { success: true, semesters: [] };
    }

    // Fetch ALL files for these mappings in one query (eliminates N+1)
    const mappingIds = mappings.map(m => m.id);
    const { data: allFiles } = await supabase
        .from('drive_files')
        .select('id, file_name, file_id, is_folder, parent_file_id, mapping_id')
        .in('mapping_id', mappingIds)
        .order('file_name');

    const filesByMapping = {};
    for (const f of (allFiles || [])) {
        if (!filesByMapping[f.mapping_id]) filesByMapping[f.mapping_id] = [];
        filesByMapping[f.mapping_id].push(f);
    }

    const semesters = [];
    for (const m of mappings) {
        const files = filesByMapping[m.id] || [];

        // Top-level subject folders
        const subjects = files
            .filter(f => f.is_folder && !f.parent_file_id)
            .map(sub => ({
                ...sub,
                child_count: files.filter(f => f.parent_file_id === sub.file_id).length
            }));

        // Top-level file count (non-folder, no parent)
        const fileCount = files.filter(f => !f.is_folder && !f.parent_file_id).length;

        semesters.push({
            semester: m.semester,
            mappingId: m.id,
            lastSynced: m.last_synced_at,
            subjects,
            fileCount
        });
    }
    return { success: true, semesters };
}

export async function apiGetFilePreview(fileId) {
    const user = getUser();
    const { data: file, error } = await supabase
        .from('drive_files')
        .select('file_id, file_name, mime_type, view_link, drive_mappings!inner(department_id, batch)')
        .eq('file_id', fileId)
        .single();

    // Fallback if join fails
    if (error) {
        const { data: f2, error: e2 } = await supabase
            .from('drive_files')
            .select('file_id, file_name, mime_type, view_link')
            .eq('file_id', fileId)
            .single();
        check(e2, 'File not found or access denied');
        const previewable = isPreviewable(f2.mime_type);
        return {
            success: true,
            file: { ...f2, previewable, previewUrl: previewable ? `https://drive.google.com/file/d/${f2.file_id}/preview` : null }
        };
    }

    const previewable = isPreviewable(file.mime_type);
    return {
        success: true,
        file: {
            file_id: file.file_id,
            file_name: file.file_name,
            mime_type: file.mime_type,
            view_link: file.view_link,
            previewable,
            previewUrl: previewable ? `https://drive.google.com/file/d/${file.file_id}/preview` : null
        }
    };
}

export async function apiDriveBrowse(mappingId, parentId) {
    let query = supabase
        .from('drive_files')
        .select('id, file_name, file_id, mime_type, view_link, is_folder, parent_file_id, file_size, views, updated_at')
        .eq('mapping_id', mappingId);

    if (parentId) {
        query = query.eq('parent_file_id', parentId);
    } else {
        query = query.is('parent_file_id', null);
    }

    const { data: files, error } = await query
        .order('is_folder', { ascending: false })
        .order('file_name');
    check(error, 'Failed to browse files');

    // Get parent info for breadcrumbs
    let parentInfo = null;
    if (parentId) {
        const { data: p } = await supabase
            .from('drive_files')
            .select('file_name, file_id, parent_file_id')
            .eq('file_id', parentId)
            .eq('mapping_id', mappingId)
            .single();
        parentInfo = p;
    }

    // Get semester from mapping
    const { data: mapping } = await supabase
        .from('drive_mappings')
        .select('semester')
        .eq('id', mappingId)
        .single();

    return { success: true, files: files || [], parentInfo, semester: mapping?.semester };
}

export async function apiTrackView(fileId) {
    // Increment view count
    const { data: file } = await supabase
        .from('drive_files')
        .select('id, views')
        .eq('file_id', fileId)
        .single();
    if (file) {
        await supabase.from('drive_files').update({ views: (file.views || 0) + 1 }).eq('id', file.id);
    }
    return { success: true };
}

// --- Assessments ---
export async function apiGetAssessments() {
    const { data, error } = await supabase
        .from('assessments')
        .select('*')
        .eq('user_id', uid())
        .order('subject_name')
        .order('assessment_type')
        .order('assessment_title');
    check(error, 'Failed to fetch assessments');
    return { success: true, assessments: data || [] };
}

export async function apiAddAssessment(assessData) {
    if (!assessData.subject_name || !assessData.assessment_type || !assessData.assessment_title) {
        throw new Error('Subject, type, and title are required');
    }
    const { data: row, error } = await supabase.from('assessments').insert({
        user_id: uid(),
        subject_name: assessData.subject_name,
        assessment_type: assessData.assessment_type,
        assessment_title: assessData.assessment_title,
        marks: assessData.marks || 0
    }).select('id').single();
    check(error, 'Failed to add assessment');
    return { success: true, id: row.id };
}

export async function apiUpdateAssessment(id, assessData) {
    const { error } = await supabase.from('assessments')
        .update({ marks: assessData.marks || 0, updated_at: new Date().toISOString() })
        .eq('id', id).eq('user_id', uid());
    check(error, 'Failed to update assessment');
    return { success: true };
}

export async function apiDeleteAssessment(id) {
    const { error } = await supabase.from('assessments').delete()
        .eq('id', id).eq('user_id', uid());
    check(error, 'Failed to delete assessment');
    return { success: true };
}

// --- Department Group Chat ---
export async function apiGetChatMessages() {
    const user = getUser();
    if (!user?.department_code) throw new Error('Profile not complete');

    const { data, error } = await supabase
        .from('group_chat_messages')
        .select('id, user_id, user_name, message, edited_at, created_at')
        .eq('department_code', user.department_code)
        .eq('batch', user.batch || '24')
        .order('created_at', { ascending: true })
        .limit(100);
    check(error, 'Failed to fetch messages');
    return { success: true, messages: data || [], currentUserId: user.id };
}

export async function apiSendChatMessage(message) {
    if (!message || !message.trim() || message.trim().length > 500) {
        throw new Error('Message must be 1-500 characters');
    }
    const user = getUser();
    if (!user?.department_code) throw new Error('Profile not complete');

    const { data: row, error } = await supabase.from('group_chat_messages').insert({
        user_id: user.id,
        user_name: user.name,
        department_code: user.department_code,
        batch: user.batch || '24',
        message: message.trim()
    }).select('id, user_id, user_name, message, edited_at, created_at').single();
    check(error, 'Failed to send message');
    return { success: true, message: row };
}

export async function apiEditChatMessage(id, message) {
    if (!message || !message.trim() || message.trim().length > 500) {
        throw new Error('Message must be 1-500 characters');
    }
    const { error } = await supabase.from('group_chat_messages')
        .update({ message: message.trim(), edited_at: new Date().toISOString() })
        .eq('id', id).eq('user_id', uid());
    check(error, 'Failed to edit message');
    return { success: true };
}

export async function apiDeleteChatMessage(id) {
    const { error } = await supabase.from('group_chat_messages').delete()
        .eq('id', id).eq('user_id', uid());
    check(error, 'Failed to delete message');
    return { success: true };
}

// --- Helper ---
function isPreviewable(mimeType) {
    if (!mimeType) return false;
    const m = mimeType.toLowerCase();
    return m.includes('pdf') || m.includes('presentation') || m.includes('powerpoint') ||
        m.includes('document') || m.includes('word') || m.includes('spreadsheet') ||
        m.includes('excel') || m.includes('image') || m.includes('video');
}
