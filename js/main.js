import { isConfigured } from "./supabaseClient.js";
import {
  initAuth, onAuthChange, signIn, signOut, requestPasswordReset, setPassword,
} from "./auth.js";
import { getState, onStateChange, refetch, startRealtime, stopRealtime } from "./store.js";
import { triggerSearch } from "./searchController.js";

import * as dashboardView from "./views/dashboard.js";
import * as pipelineView from "./views/pipeline.js";
import * as commsView from "./views/communications.js";
import * as paymentsView from "./views/payments.js";
import * as reviewsView from "./views/reviews.js";
import * as progressView from "./views/progress.js";
import * as photosView from "./views/photos.js";
import * as settingsView from "./views/settings.js";

const VIEWS = {
  dashboard: dashboardView,
  pipeline: pipelineView,
  comms: commsView,
  payments: paymentsView,
  reviews: reviewsView,
  progress: progressView,
  photos: photosView,
  settings: settingsView,
};

const authScreen = document.getElementById("authScreen");
const app = document.getElementById("app");
const viewContent = document.getElementById("viewContent");
const statusBanner = document.getElementById("statusBanner");

let currentTab = "dashboard";
let currentUnmount = null;

// -------------------------------------------------------------- auth screen wiring

const signInForm = document.getElementById("signInForm");
const resetForm = document.getElementById("resetForm");
const setPasswordForm = document.getElementById("setPasswordForm");

function showAuthForm(which) {
  signInForm.hidden = which !== "signin";
  resetForm.hidden = which !== "reset";
  setPasswordForm.hidden = which !== "setPassword";
}

document.getElementById("forgotPasswordBtn").addEventListener("click", () => showAuthForm("reset"));
document.getElementById("backToSignIn").addEventListener("click", () => showAuthForm("signin"));

signInForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById("signInError");
  const submitBtn = document.getElementById("signInSubmit");
  errorEl.hidden = true;
  submitBtn.disabled = true;
  try {
    await signIn(
      document.getElementById("signInEmail").value.trim(),
      document.getElementById("signInPassword").value
    );
  } catch (err) {
    errorEl.textContent = err.message || "Couldn't sign in.";
    errorEl.hidden = false;
  } finally {
    submitBtn.disabled = false;
  }
});

resetForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById("resetError");
  const successEl = document.getElementById("resetSuccess");
  errorEl.hidden = true;
  successEl.hidden = true;
  try {
    await requestPasswordReset(document.getElementById("resetEmail").value.trim());
    successEl.hidden = false;
  } catch (err) {
    errorEl.textContent = err.message || "Couldn't send reset link.";
    errorEl.hidden = false;
  }
});

setPasswordForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const errorEl = document.getElementById("setPasswordError");
  errorEl.hidden = true;
  try {
    await setPassword(document.getElementById("newPassword").value);
  } catch (err) {
    errorEl.textContent = err.message || "Couldn't set password.";
    errorEl.hidden = false;
  }
});

document.getElementById("signOutBtn").addEventListener("click", async () => {
  stopRealtime();
  await signOut();
});

// -------------------------------------------------------------- tab switching

function switchTab(tab) {
  currentTab = tab;
  app.dataset.tab = tab;
  document.querySelectorAll(".nav-btn").forEach((b) => {
    b.setAttribute("aria-current", b.dataset.tab === tab ? "true" : "false");
  });
  document.getElementById("searchBox").value = "";
  triggerSearch("");

  currentUnmount?.();
  viewContent.innerHTML = "";
  currentUnmount = VIEWS[tab].mount(viewContent);
}

document.querySelectorAll(".nav-btn").forEach((b) => {
  b.addEventListener("click", () => switchTab(b.dataset.tab));
});

document.getElementById("searchBox").addEventListener("input", (e) => {
  triggerSearch(e.target.value);
});

// -------------------------------------------------------------- nav counts + banner

function updateNavCounts() {
  const { jobs } = getState();
  const pipeline = jobs.filter((j) => j.status !== "won" && j.status !== "lost").length;
  const won = jobs.filter((j) => j.status === "won").length;
  const photoLinks = jobs.reduce((s, j) => s + (j.photos?.length || 0), 0);
  const commEntries = jobs.reduce((s, j) => s + (j.communications?.length || 0), 0);
  document.querySelector('[data-count="pipeline"]').textContent = pipeline;
  document.querySelector('[data-count="payments"]').textContent = won;
  document.querySelector('[data-count="reviews"]').textContent = won;
  document.querySelector('[data-count="progress"]').textContent = won;
  document.querySelector('[data-count="photos"]').textContent = photoLinks;
  document.querySelector('[data-count="comms"]').textContent = commEntries;
}

function showBanner(kind, text) {
  statusBanner.className = `banner is-${kind}`;
  statusBanner.textContent = text;
  statusBanner.hidden = false;
}
function hideBanner() {
  statusBanner.hidden = true;
}

onStateChange((state) => {
  updateNavCounts();
  if (state.error) {
    showBanner("error", "Having trouble loading data — check your connection and try again.");
  } else {
    hideBanner();
  }
});

// -------------------------------------------------------------- boot

async function boot() {
  document.getElementById("notConfiguredNotice").hidden = isConfigured;
  document.getElementById("signInSubmit").disabled = !isConfigured;

  onAuthChange(async ({ session, profile, needsPasswordSetup, configured }) => {
    if (!configured) {
      authScreen.hidden = false;
      app.hidden = true;
      return;
    }

    if (needsPasswordSetup) {
      authScreen.hidden = false;
      app.hidden = true;
      showAuthForm("setPassword");
      return;
    }

    if (!session) {
      authScreen.hidden = false;
      app.hidden = true;
      showAuthForm("signin");
      stopRealtime();
      return;
    }

    authScreen.hidden = true;
    app.hidden = false;
    document.getElementById("sidebarUser").textContent = profile?.full_name
      ? `Signed in as ${profile.full_name}`
      : "Signed in";

    await refetch();
    startRealtime();
    if (!currentUnmount) switchTab(currentTab);
  });

  await initAuth();
}

boot();
