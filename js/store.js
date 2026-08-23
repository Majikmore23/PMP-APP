import { fetchAllData, subscribeToChanges } from "./data.js";

const state = { jobs: [], settings: {}, loaded: false, error: null };
const listeners = new Set();

function notify() {
  listeners.forEach((fn) => fn(state));
}

export function getState() {
  return state;
}

export function onStateChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function refetch() {
  try {
    const { jobs, settings } = await fetchAllData();
    state.jobs = jobs;
    state.settings = settings;
    state.loaded = true;
    state.error = null;
  } catch (err) {
    state.error = err;
  }
  notify();
}

let unsubscribeRealtime = null;

export function startRealtime() {
  if (unsubscribeRealtime) return;
  unsubscribeRealtime = subscribeToChanges(() => {
    refetch();
  });
}

export function stopRealtime() {
  unsubscribeRealtime?.();
  unsubscribeRealtime = null;
}

export function findJob(id) {
  return state.jobs.find((j) => j.id === id);
}
