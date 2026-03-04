// Auth Utility — Supabase Auth integration
// ============================================

import { supabase } from './supabase.js';

const AUTH_KEY = 'cuet_auth';

// ─── User session ───
export function getUser() {
    try {
        const data = localStorage.getItem(AUTH_KEY);
        return data ? JSON.parse(data) : null;
    } catch {
        return null;
    }
}

export function setUser(user) {
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
}

export function getToken() {
    // Supabase handles tokens internally via getSession()
    // This is kept for backward compatibility with existing code
    const user = getUser();
    return user ? 'supabase-session-active' : null;
}

export function setToken(token) {
    // No-op: Supabase manages tokens internally
}

export async function logout() {
    await supabase.auth.signOut();
    localStorage.removeItem(AUTH_KEY);
    localStorage.removeItem('user_session');
    window.location.hash = '#/login';
}

export function isAuthenticated() {
    return getUser() !== null;
}

export function validateCUETEmail(email) {
    return email && email.toLowerCase().endsWith('@student.cuet.ac.bd');
}

/**
 * Fetch profile from Supabase profiles table and cache it.
 */
async function fetchAndCacheProfile() {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) throw new Error('Not authenticated');

    const { data: profile, error } = await supabase
        .from('profiles')
        .select('id, email, name, batch, department, department_code, roll, section, role, avatar, active_semester_id')
        .eq('id', authUser.id)
        .single();

    if (error) throw new Error('Failed to load profile');

    setUser(profile);
    return profile;
}

// ─── Send verification code (Supabase OTP) ───
export async function apiSendCode(email) {
    const { error } = await supabase.auth.signInWithOtp({
        email: email.toLowerCase(),
        options: {
            shouldCreateUser: false, // Don't create user on send-code, just verify email
            data: { email_intent: 'verify' }
        }
    });
    // If user doesn't exist yet, we use a different approach: just send OTP for new signups
    if (error && error.message.includes('Signups not allowed for otp')) {
        // Try with shouldCreateUser: true for new signups
        const { error: err2 } = await supabase.auth.signInWithOtp({
            email: email.toLowerCase(),
            options: { shouldCreateUser: true }
        });
        if (err2) throw new Error(err2.message);
    } else if (error) {
        throw new Error(error.message);
    }
    return { success: true, message: 'Verification code sent to your email' };
}

// ─── Verify OTP code ───
export async function apiVerifyCode(email, code) {
    const { error } = await supabase.auth.verifyOtp({
        email: email.toLowerCase(),
        token: code,
        type: 'email'
    });
    if (error) throw new Error(error.message || 'Invalid verification code');
    return { success: true, verified: true };
}

// ─── Register with email + password ───
export async function apiRegister(email, name, password) {
    const { data, error } = await supabase.auth.signUp({
        email: email.toLowerCase(),
        password,
        options: {
            data: {
                full_name: name,
                name: name
            }
        }
    });
    if (error) throw new Error(error.message);
    if (!data.user) throw new Error('Registration failed');

    // The profile is auto-created by the DB trigger.
    // Wait briefly for trigger to execute, then fetch profile.
    await new Promise(r => setTimeout(r, 500));

    const profile = await fetchAndCacheProfile();
    return { success: true, user: profile };
}

// ─── Login with email + password ───
export async function apiLogin(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
        email: email.toLowerCase(),
        password,
    });
    if (error) throw new Error(error.message);

    const profile = await fetchAndCacheProfile();
    return { success: true, user: profile };
}

// ─── Google OAuth ───
export async function apiGoogleAuth(credential) {
    // Use signInWithIdToken for Google One Tap / GSI credential flow
    const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: credential,
    });
    if (error) throw new Error(error.message);

    // Validate CUET email domain
    const email = data?.user?.email;
    if (!validateCUETEmail(email)) {
        await supabase.auth.signOut();
        throw new Error('Only CUET student email accounts are allowed (@student.cuet.ac.bd).');
    }

    // Wait briefly for the profile trigger to complete
    await new Promise(r => setTimeout(r, 500));

    const profile = await fetchAndCacheProfile();
    return { success: true, user: profile };
}

export function getGoogleClientId() {
    return import.meta.env.VITE_GOOGLE_CLIENT_ID;
}

/**
 * Initialize auth state listener — restores session on page load.
 */
export function initAuthListener() {
    supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_IN' && session) {
            // Validate CUET email domain on any sign-in (including redirect OAuth)
            const email = session.user?.email;
            if (email && !validateCUETEmail(email)) {
                await supabase.auth.signOut();
                localStorage.removeItem(AUTH_KEY);
                console.warn('Non-CUET email blocked:', email);
                return;
            }
            try {
                await fetchAndCacheProfile();
            } catch (e) {
                console.error('Failed to fetch profile on auth change:', e);
            }
        } else if (event === 'SIGNED_OUT') {
            localStorage.removeItem(AUTH_KEY);
        }
    });
}
