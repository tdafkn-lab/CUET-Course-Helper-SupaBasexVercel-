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

    // Use the history router instead of hash
    window.dispatchEvent(new Event('routeChanged'));
    window.history.pushState(null, '', '/login');
}

export function isAuthenticated() {
    return getUser() !== null;
}

export function validateCUETEmail(email) {
    return email && email.toLowerCase().endsWith('@student.cuet.ac.bd');
}

let profilePromise = null;

/**
 * Fetch profile from Supabase profiles table and cache it.
 * Deduplicated to prevent concurrent calls during startup.
 */
async function fetchAndCacheProfile() {
    if (profilePromise) return profilePromise;

    profilePromise = (async () => {
        try {
            const { data: { user: authUser } } = await supabase.auth.getUser();
            if (!authUser) throw new Error('Not authenticated');

            const { data: profile, error } = await supabase
                .from('profiles')
                .select('id, email, name, batch, department, department_code, roll, section, role, avatar, active_semester_id')
                .eq('id', authUser.id)
                .single();

            if (error) throw new Error('Failed to load profile');

            // Clean Admin Role System: Override profile role securely using Supabase Auth User Metadata
            // This ensures Auth Metadata is the source of truth for admin status
            profile.role = authUser.user_metadata?.role || profile.role || 'student';

            setUser(profile);
            return profile;
        } finally {
            profilePromise = null;
        }
    })();

    return profilePromise;
}

// ─── Send verification code (Supabase OTP) ───
export async function apiSendCode(email) {
    if (!validateCUETEmail(email)) {
        throw new Error('Only CUET student emails are allowed (@student.cuet.ac.bd).');
    }

    const { error } = await supabase.auth.signInWithOtp({
        email: email.toLowerCase(),
        options: {
            shouldCreateUser: true, // Allow both login and auto-signup
        }
    });

    if (error) {
        throw new Error(error.message);
    }
    return { success: true, message: 'Verification code sent to your email' };
}

// ─── Verify OTP code ───
export async function apiVerifyCode(email, code) {
    const formattedEmail = email.toLowerCase().trim();
    const formattedCode = code.trim();

    console.log(`[Auth] Starting verification for ${formattedEmail}`);

    // Verification Types to probe
    // 1. 'email' - Standard for existing users
    // 2. 'signup' - Standard for new unverified users
    // 3. 'magiclink' - Required if template is "Magic Link" but code is used
    // 4. 'invite' - If user was created by admin
    const types = ['email', 'signup', 'magiclink', 'invite'];

    let lastError = null;

    for (const type of types) {
        try {
            console.log(`[Auth] Probing type: ${type}`);
            const { data, error } = await supabase.auth.verifyOtp({
                email: formattedEmail,
                token: formattedCode,
                type: type
            });

            if (!error && data?.session) {
                console.log(`[Auth] SUCCESS with type: ${type}`);
                await fetchAndCacheProfile();
                return { success: true, verified: true, user: getUser() };
            }

            if (error) {
                console.warn(`[Auth] type:${type} failed:`, error.message);
                lastError = error;

                // If the error is not one that suggests we should try another type, 
                // we could stop, but let's be exhaustive.
                // However, "Email not confirmed" or "User not found" might be definitive.
            }
        } catch (e) {
            console.error(`[Auth] Exception during type:${type}:`, e);
            lastError = e;
        }
    }

    // If we reach here, all types failed.
    console.error('[Auth] All verification attempts failed.');
    throw new Error(lastError?.message || 'Invalid or expired verification code');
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
                alert("Access Denied: Only @student.cuet.ac.bd emails are allowed on this platform.");
                window.location.href = '/login';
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

/**
 * Handle Supabase auth callback from magic link / email confirmation.
 * Supabase puts tokens in the URL hash: #access_token=...&refresh_token=...&type=signup
 * This must be called BEFORE the hash-based router starts.
 */
export async function handleAuthCallback(hash) {
    // Parse the hash fragment into key-value pairs
    const params = new URLSearchParams(hash.replace('#', ''));
    const accessToken = params.get('access_token');
    const refreshToken = params.get('refresh_token');

    if (accessToken && refreshToken) {
        // Set the session using the tokens from the magic link
        const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
        });
        if (error) {
            console.error('Failed to set session from auth callback:', error);
            throw error;
        }

        // Domain block check
        const { data: userData } = await supabase.auth.getUser();
        if (userData?.user?.email && !validateCUETEmail(userData.user.email)) {
            await supabase.auth.signOut();
            localStorage.removeItem(AUTH_KEY);
            alert("Access Denied: Only @student.cuet.ac.bd emails are allowed.");
            window.location.href = '/login';
            throw new Error('Unauthorized email domain');
        }

        // Fetch and cache the user profile
        await fetchAndCacheProfile();
        console.log('Auth callback: session established successfully');
    } else {
        // If no tokens, just let Supabase try to detect the session from the hash
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (data?.session) {
            const email = data.session.user?.email;
            if (email && !validateCUETEmail(email)) {
                await supabase.auth.signOut();
                localStorage.removeItem(AUTH_KEY);
                alert("Access Denied: Only @student.cuet.ac.bd emails are allowed.");
                window.location.href = '/login';
                throw new Error('Unauthorized email domain');
            }
            await fetchAndCacheProfile();
        }
    }
}

/**
 * Update the user's password (for reset or set password)
 * @param {string} newPassword
 */
export async function apiResetPassword(newPassword) {
    try {
        const { error } = await supabase.auth.updateUser({
            password: newPassword
        });
        if (error) return { success: false, error: error.message };
        return { success: true };
    } catch (e) {
        return { success: false, error: e.message };
    }
}

/**
 * Send a reset password email
 * @param {string} email
 */
export async function apiSendPasswordReset(email) {
    try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin + '/reset-password',
        });
        if (error) return { success: false, error: error.message };
        return { success: true };
    } catch (e) {
        return { success: false, error: e.message };
    }
}
