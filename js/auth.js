import { supabase, isConfigured } from "./supabaseClient.js";

let currentSession = null;
let currentProfile = null;
let needsPasswordSetup = false;
const listeners = new Set();

function snapshot() {
  return { session: currentSession, profile: currentProfile, needsPasswordSetup, configured: isConfigured };
}

function notify() {
  listeners.forEach((fn) => fn(snapshot()));
}

// Subscribe to auth state; fn is called immediately with the current snapshot,
// then again on every change. Returns an unsubscribe function.
export function onAuthChange(fn) {
  listeners.add(fn);
  fn(snapshot());
  return () => listeners.delete(fn);
}

async function loadProfile() {
  if (!currentSession) {
    currentProfile = null;
    return;
  }
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", currentSession.user.id)
    .maybeSingle();
  currentProfile = error ? null : data;
}

export async function initAuth() {
  if (!isConfigured) {
    notify();
    return;
  }

  supabase.auth.onAuthStateChange(async (event, session) => {
    currentSession = session;
    if (event === "PASSWORD_RECOVERY") needsPasswordSetup = true;
    if (event === "SIGNED_OUT") needsPasswordSetup = false;
    if (session) await loadProfile();
    else currentProfile = null;
    notify();
  });

  const { data } = await supabase.auth.getSession();
  currentSession = data.session;
  if (currentSession) await loadProfile();
  notify();
}

export function getSession() {
  return currentSession;
}

export function getProfile() {
  return currentProfile;
}

export async function signIn(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function requestPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + window.location.pathname,
  });
  if (error) throw error;
}

// Used both for the invite/recovery "set your password" step and for a
// normal "change my password" action once signed in.
export async function setPassword(newPassword) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
  needsPasswordSetup = false;
  notify();
}
