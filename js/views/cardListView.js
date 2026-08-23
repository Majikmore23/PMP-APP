import { renderJobCard, escapeHtml } from "./jobCard.js";
import * as db from "../data.js";
import { getState, findJob, refetch, onStateChange } from "../store.js";
import { setSearchHandler, clearSearchHandler } from "../searchController.js";
import {
  contractMessage, paymentReminderMessage, followupMessage, reviewRequestMessage, copyText,
} from "../messages.js";

const NUMERIC_FIELDS = new Set([
  "bid_amount", "deductible", "contract_total", "deposit_amount",
  "progress_amount", "final_amount", "review_rating", "cost",
]);
const DATE_FIELDS = new Set([
  "bid_sent_date", "next_followup_date", "review_requested_date",
  "scheduled_start_date", "scheduled_end_date", "order_date", "delivery_date",
]);
const CHECKBOX_FIELDS = new Set([
  "deposit_received", "progress_received", "final_received",
  "review_requested", "review_received",
  "checklist_permit_pulled", "checklist_materials_ordered",
  "checklist_dumpster_scheduled", "checklist_final_walkthrough",
]);

function coerce(field, rawValue, { isCheckbox } = {}) {
  if (isCheckbox) return rawValue;
  if (NUMERIC_FIELDS.has(field)) return rawValue === "" ? null : Number(rawValue);
  if (DATE_FIELDS.has(field)) return rawValue === "" ? null : rawValue;
  return rawValue;
}

const saveTimers = new Map();
function debounce(key, fn, delay = 700) {
  clearTimeout(saveTimers.get(key));
  saveTimers.set(key, setTimeout(fn, delay));
}

// Tracks in-flight edits (typed but not yet confirmed saved) so a re-render
// triggered by someone else's change — or by realtime catching up before our
// own debounced save has landed — never visually clobbers what's mid-type.
// Keyed the same as saveTimers: "job:<id>:<field>", "comm:<id>:<field>", etc.
const pendingEdits = new Map();

function armDeleteButton(btn) {
  if (!btn) return;
  clearTimeout(btn._disarmTimer);
  btn.dataset.localArmed = "true";
  btn._disarmTimer = setTimeout(() => { btn.dataset.localArmed = "false"; }, 4000);
}

function applyPendingEdits(container) {
  for (const [key, value] of pendingEdits) {
    const [kind, id, field] = key.split(":");
    let el = null;
    if (kind === "job") {
      el = container.querySelector(`.card[data-job-id="${id}"] [data-field="${field}"]`);
    } else if (kind === "comm") {
      el = container.querySelector(`[data-comm-id="${id}"] [data-field="${field}"]`);
    } else if (kind === "material") {
      el = container.querySelector(`[data-material-id="${id}"] [data-field="${field}"]`);
    } else if (kind === "photo") {
      el = container.querySelector(`[data-photo-id="${id}"] [data-field="${field}"]`);
      if (field === "link" && el) {
        const link = el.closest(".sub-item")?.querySelector(".open-link");
        if (link) {
          if (value) { link.href = value; link.hidden = false; } else { link.hidden = true; }
        }
      }
    }
    if (el) el.value = value;
  }
}

export function mount(container, opts) {
  const {
    title, subtitle, filterFn, hint = "",
    emptyMessage, emptyMessageFiltered, showEmptyAddButton = false,
  } = opts;

  document.getElementById("viewTitle").textContent = title;
  document.getElementById("viewSub").textContent = subtitle;
  document.getElementById("searchWrap").hidden = false;
  document.getElementById("addJobBtn").hidden = false;

  let query = "";

  function matchesSearch(job) {
    if (!query) return true;
    const q = query.toLowerCase();
    return (job.contact_name || "").toLowerCase().includes(q) ||
      (job.address || "").toLowerCase().includes(q);
  }

  function captureFocus() {
    const el = document.activeElement;
    if (!el || !container.contains(el)) return null;
    const card = el.closest(".card");
    if (!card) return null;
    return {
      jobId: card.dataset.jobId,
      field: el.dataset.field || null,
      subId: el.closest("[data-comm-id]")?.dataset.commId
        || el.closest("[data-material-id]")?.dataset.materialId
        || el.closest("[data-photo-id]")?.dataset.photoId || null,
      selectionStart: typeof el.selectionStart === "number" ? el.selectionStart : null,
      selectionEnd: typeof el.selectionEnd === "number" ? el.selectionEnd : null,
      scrollY: window.scrollY,
    };
  }

  function restoreFocus(snap) {
    if (!snap) return;
    const card = container.querySelector(`.card[data-job-id="${snap.jobId}"]`);
    if (!card) return;
    let scope = card;
    if (snap.subId) {
      scope = card.querySelector(
        `[data-comm-id="${snap.subId}"], [data-material-id="${snap.subId}"], [data-photo-id="${snap.subId}"]`
      ) || card;
    }
    if (snap.field) {
      const el = scope.querySelector(`[data-field="${snap.field}"]`);
      if (el) {
        el.focus();
        if (snap.selectionStart !== null && el.setSelectionRange) {
          try { el.setSelectionRange(snap.selectionStart, snap.selectionEnd); } catch {}
        }
      }
    }
    window.scrollTo(0, snap.scrollY);
  }

  function render() {
    const focusSnap = captureFocus();
    const openIds = new Set(
      Array.from(container.querySelectorAll(".card[open]")).map((c) => c.dataset.jobId)
    );
    const armedIds = new Set(
      Array.from(container.querySelectorAll('.confirm-btn[data-local-armed="true"]'))
        .map((btn) => btn.closest(".card")?.dataset.jobId)
        .filter(Boolean)
    );

    const { jobs } = getState();
    const filtered = jobs.filter(filterFn).filter(matchesSearch);

    container.innerHTML = "";

    if (hint) {
      const p = document.createElement("p");
      p.className = "hint";
      p.style.marginBottom = "14px";
      p.innerHTML = hint;
      container.appendChild(p);
    }

    if (filtered.length === 0) {
      const anyAtAll = jobs.filter(filterFn).length > 0;
      const empty = document.createElement("div");
      empty.className = "empty-state";
      const msg = query
        ? `No jobs match &ldquo;${escapeHtml(query)}&rdquo;.`
        : (anyAtAll ? emptyMessageFiltered : emptyMessage);
      empty.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v9h14v-9"/><path d="M9 19v-6h6v6"/></svg>
        <p>${msg}</p>
        ${showEmptyAddButton && !query ? `<button class="btn btn-primary btn-sm" data-action="empty-add-job" type="button">+ New Bid</button>` : ""}
      `;
      container.appendChild(empty);
    } else {
      const list = document.createElement("div");
      list.className = "card-list";
      for (const job of filtered) {
        const card = renderJobCard(job);
        if (openIds.has(job.id)) card.open = true;
        if (armedIds.has(job.id)) armDeleteButton(card.querySelector(".confirm-btn"));
        list.appendChild(card);
      }
      container.appendChild(list);
    }

    applyPendingEdits(container);
    restoreFocus(focusSnap);
  }

  setSearchHandler((value) => {
    query = value;
    render();
  });

  const unsubscribeStore = onStateChange(render);
  render();

  async function newJob() {
    const job = await db.createJob({ contact_name: "" });
    await refetch();
    requestAnimationFrame(() => {
      const card = container.querySelector(`.card[data-job-id="${job.id}"]`);
      if (card) {
        card.open = true;
        card.querySelector('[data-field="contact_name"]')?.focus();
        card.scrollIntoView({ block: "nearest" });
      }
    });
  }
  document.getElementById("addJobBtn").onclick = newJob;

  function fallbackPanelFor(actionEl) {
    return actionEl.closest(".card-body").querySelector(".msg-fallback");
  }

  function showFallback(actionEl, text) {
    const panel = fallbackPanelFor(actionEl);
    const textarea = panel.querySelector(".msg-fallback-text");
    textarea.value = text;
    panel.hidden = false;
    textarea.focus();
    textarea.select();
  }

  async function copyWithFeedback(actionEl, text) {
    const defaultLabel = actionEl.textContent;
    const ok = await copyText(text, (t) => showFallback(actionEl, t));
    if (ok) {
      actionEl.textContent = "Copied ✓";
      setTimeout(() => { actionEl.textContent = defaultLabel; }, 1800);
    }
  }

  const onClick = async (e) => {
    if (e.target.closest("[data-action='empty-add-job']")) {
      newJob();
      return;
    }

    // disarm any other armed delete-confirm buttons
    container.querySelectorAll('.confirm-btn[data-local-armed="true"]').forEach((btn) => {
      if (btn !== e.target.closest(".confirm-btn")) {
        clearTimeout(btn._disarmTimer);
        btn.dataset.localArmed = "false";
      }
    });

    const pillBtn = e.target.closest(".pill");
    if (pillBtn) {
      const card = pillBtn.closest(".card");
      const jobId = card.dataset.jobId;
      const group = pillBtn.closest("[data-action-group]").dataset.actionGroup;
      const value = pillBtn.dataset.value;

      pillBtn.closest(".pill-group").querySelectorAll(".pill").forEach((p) => {
        p.classList.toggle("is-active", p.dataset.value === value);
      });

      if (group === "status") {
        card.dataset.status = value;
        await db.updateJob(jobId, { status: value });
        await refetch();
      } else if (group === "lead_source") {
        await db.updateJob(jobId, { lead_source: value });
      } else if (group === "job_type") {
        card.dataset.jobtype = value;
        await db.updateJob(jobId, { job_type: value });
      } else if (group === "review_platform") {
        await db.updateJob(jobId, { review_platform: value });
      } else if (group === "commtype") {
        const commId = pillBtn.closest("[data-comm-id]").dataset.commId;
        await db.updateCommunication(commId, { type: value });
      } else if (group === "materialstatus") {
        const li = pillBtn.closest("[data-material-id]");
        li.dataset.status = value;
        await db.updateMaterial(li.dataset.materialId, { status: value });
      } else if (group === "phototype") {
        const photoId = pillBtn.closest("[data-photo-id]").dataset.photoId;
        await db.updatePhoto(photoId, { type: value });
      }
      return;
    }

    const starBtn = e.target.closest(".stars button");
    if (starBtn) {
      const card = starBtn.closest(".card");
      const rating = Number(starBtn.dataset.value);
      starBtn.closest(".stars").dataset.rating = rating;
      await db.updateJob(card.dataset.jobId, { review_rating: rating });
      return;
    }

    const actionEl = e.target.closest("[data-action]");
    if (!actionEl) return;
    const action = actionEl.dataset.action;
    const card = actionEl.closest(".card");
    const jobId = card?.dataset.jobId;

    if (action === "add-comm") {
      const comm = await db.addCommunication(jobId, { type: "call", occurred_at: todayISO() });
      const job = findJob(jobId);
      if (job && !job.next_followup_date && card.dataset.status !== "won" && card.dataset.status !== "lost") {
        await db.updateJob(jobId, { next_followup_date: addDaysISO(3) });
      }
      await refetch();
    } else if (action === "delete-comm") {
      await db.deleteCommunication(actionEl.closest("[data-comm-id]").dataset.commId);
      await refetch();
    } else if (action === "add-material") {
      await db.addMaterial(jobId, { status: "needed" });
      await refetch();
    } else if (action === "delete-material") {
      await db.deleteMaterial(actionEl.closest("[data-material-id]").dataset.materialId);
      await refetch();
    } else if (action === "add-photo") {
      await db.addPhoto(jobId, { type: "before", link: "" });
      await refetch();
    } else if (action === "delete-photo") {
      await db.deletePhoto(actionEl.closest("[data-photo-id]").dataset.photoId);
      await refetch();
    } else if (action === "delete-card") {
      if (actionEl.dataset.localArmed !== "true") {
        armDeleteButton(actionEl);
        return;
      }
      clearTimeout(actionEl._disarmTimer);
      await db.deleteJob(jobId);
      await refetch();
    } else if (action === "dismiss-msg-fallback") {
      actionEl.closest(".msg-fallback").hidden = true;
    } else if (action === "copy-contract") {
      const job = findJob(jobId);
      const { settings } = getState();
      await copyWithFeedback(actionEl, contractMessage(job, settings.name || "us"));
    } else if (action === "copy-payment-reminder") {
      const job = findJob(jobId);
      const { settings } = getState();
      await copyWithFeedback(actionEl, paymentReminderMessage(job, settings.name || "us"));
    } else if (action === "copy-followup") {
      const job = findJob(jobId);
      const { settings } = getState();
      await copyWithFeedback(actionEl, followupMessage(job, settings.name || "us"));
    } else if (action === "copy-review") {
      const job = findJob(jobId);
      const { settings } = getState();
      const link = settings.review_link_google || settings.review_link_facebook || settings.review_link_other || "[add a review link in Settings]";
      await copyWithFeedback(actionEl, reviewRequestMessage(job, settings.name || "us", link));
      const patch = { review_requested: true };
      if (!job.review_requested_date) patch.review_requested_date = todayISO();
      await db.updateJob(jobId, patch);
      await refetch();
    }
  };
  container.addEventListener("click", onClick);

  const onInput = (e) => {
    const el = e.target;
    if (!el.dataset.field) return;
    const card = el.closest(".card");
    const jobId = card?.dataset.jobId;

    if (el.closest("[data-comm-id]")) {
      const commId = el.closest("[data-comm-id]").dataset.commId;
      const key = `comm:${commId}:${el.dataset.field}`;
      const value = coerce(el.dataset.field, el.value);
      pendingEdits.set(key, el.value);
      debounce(key, async () => {
        await db.updateCommunication(commId, { [el.dataset.field]: value });
        pendingEdits.delete(key);
      });
      return;
    }
    if (el.closest("[data-material-id]")) {
      const materialId = el.closest("[data-material-id]").dataset.materialId;
      const key = `material:${materialId}:${el.dataset.field}`;
      const value = coerce(el.dataset.field, el.value);
      pendingEdits.set(key, el.value);
      debounce(key, async () => {
        await db.updateMaterial(materialId, { [el.dataset.field]: value });
        pendingEdits.delete(key);
      });
      return;
    }
    if (el.closest("[data-photo-id]")) {
      const photoId = el.closest("[data-photo-id]").dataset.photoId;
      const key = `photo:${photoId}:${el.dataset.field}`;
      const value = el.value;
      if (el.dataset.field === "link") {
        const link = el.closest(".sub-item").querySelector(".open-link");
        if (value) { link.href = value; link.hidden = false; } else { link.hidden = true; }
      }
      pendingEdits.set(key, value);
      debounce(key, async () => {
        await db.updatePhoto(photoId, { [el.dataset.field]: value });
        pendingEdits.delete(key);
      });
      return;
    }

    const key = `job:${jobId}:${el.dataset.field}`;
    const value = coerce(el.dataset.field, el.value);
    pendingEdits.set(key, el.value);
    debounce(key, async () => {
      await db.updateJob(jobId, { [el.dataset.field]: value });
      pendingEdits.delete(key);
      await refetch();
    });
  };
  container.addEventListener("input", onInput);

  const onChange = async (e) => {
    const el = e.target;
    if (el.type !== "checkbox" || !el.dataset.field) return;
    const card = el.closest(".card");
    const jobId = card?.dataset.jobId;
    await db.updateJob(jobId, { [el.dataset.field]: el.checked });
    if (el.dataset.field.startsWith("checklist_")) {
      el.closest(".check-row").classList.toggle("is-done", el.checked);
    }
    await refetch();
  };
  container.addEventListener("change", onChange);

  return function unmount() {
    clearSearchHandler(render);
    unsubscribeStore();
    container.removeEventListener("click", onClick);
    container.removeEventListener("input", onInput);
    container.removeEventListener("change", onChange);
    document.getElementById("addJobBtn").onclick = null;
  };
}

function todayISO() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function addDaysISO(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
