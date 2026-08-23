import {
  STATUS_LABEL, SOURCE_LABEL, JOBTYPE_LABEL,
  COMM_TYPE_LABEL, MATERIAL_STATUS_LABEL, PHOTO_TYPE_LABEL, PLATFORM_LABEL,
} from "../labels.js";
import { money } from "../messages.js";

export function escapeHtml(s) {
  const d = document.createElement("div");
  d.textContent = s ?? "";
  return d.innerHTML;
}

function pillGroup(group, options, value) {
  return `<div class="pill-group" data-action-group="${group}">` +
    options.map(([val, label]) =>
      `<button type="button" class="pill${val === value ? " is-active" : ""}" data-value="${val}">${escapeHtml(label)}</button>`
    ).join("") +
    `</div>`;
}

function starRow(rating) {
  const star = `<svg viewBox="0 0 24 24"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>`;
  let out = `<div class="stars" data-rating="${rating || 0}">`;
  for (let i = 1; i <= 5; i++) out += `<button type="button" data-value="${i}">${star}</button>`;
  return out + `</div>`;
}

function commItemHtml(c) {
  return `<li class="sub-item" data-comm-id="${c.id}" data-type="${c.type}">
    ${pillGroup("commtype", Object.entries(COMM_TYPE_LABEL), c.type)}
    <input type="date" data-field="occurred_at" value="${c.occurred_at || ""}">
    <input type="text" data-field="note" placeholder="What happened / what's next" value="${escapeHtml(c.note || "")}">
    <button type="button" class="icon-btn" data-action="delete-comm" title="Delete">${trashIcon()}</button>
  </li>`;
}

function materialItemHtml(m) {
  return `<li class="sub-item" data-material-id="${m.id}" data-status="${m.status}">
    ${pillGroup("materialstatus", Object.entries(MATERIAL_STATUS_LABEL), m.status)}
    <input type="text" data-field="supplier" placeholder="Supplier" value="${escapeHtml(m.supplier || "")}">
    <input type="text" data-field="description" placeholder="Materials / quantity" value="${escapeHtml(m.description || "")}">
    <div class="field" style="flex:0 0 auto;"><label style="font-size:10px;">Ordered</label><input type="date" data-field="order_date" value="${m.order_date || ""}"></div>
    <div class="field" style="flex:0 0 auto;"><label style="font-size:10px;">Expected</label><input type="date" data-field="delivery_date" value="${m.delivery_date || ""}"></div>
    <div class="money-input"><input type="number" min="0" step="1" data-field="cost" value="${m.cost ?? ""}"></div>
    <button type="button" class="icon-btn" data-action="delete-material" title="Delete">${trashIcon()}</button>
  </li>`;
}

function photoItemHtml(p) {
  return `<li class="sub-item" data-photo-id="${p.id}" data-type="${p.type}">
    ${pillGroup("phototype", Object.entries(PHOTO_TYPE_LABEL), p.type)}
    <input type="url" data-field="link" placeholder="Paste Google Photos / Drive / Dropbox link" value="${escapeHtml(p.link || "")}">
    <input type="text" data-field="caption" placeholder="Caption (optional)" value="${escapeHtml(p.caption || "")}">
    <a class="open-link" href="${escapeHtml(p.link || "#")}" target="_blank" rel="noopener noreferrer" title="Open link" ${p.link ? "" : "hidden"}>${openIcon()}</a>
    <button type="button" class="icon-btn" data-action="delete-photo" title="Delete">${trashIcon()}</button>
  </li>`;
}

function trashIcon() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m2 0-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6"/></svg>`;
}
function openIcon() {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><path d="M15 3h6v6"/><path d="M10 14 21 3"/></svg>`;
}

function quickContactHtml(job) {
  const digits = (job.contact_phone || "").replace(/[^\d+]/g, "");
  if (!digits) return `<span class="quick-contact"></span>`;
  return `<span class="quick-contact">
    <a class="quick-call" href="tel:${digits}" title="Call">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
    </a>
    <a class="quick-text" href="sms:${digits}" title="Text">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
    </a>
  </span>`;
}

function balanceLabel(job) {
  const received =
    (job.deposit_received ? Number(job.deposit_amount) || 0 : 0) +
    (job.progress_received ? Number(job.progress_amount) || 0 : 0) +
    (job.final_received ? Number(job.final_amount) || 0 : 0);
  const total = Number(job.contract_total) || 0;
  const balance = Number(job.balance_due) || 0;
  let label = "Unpaid";
  if (received > 0 && balance > 0) label = "Partially Paid";
  if (total > 0 && balance <= 0 && received > 0) label = "Paid in Full";
  return label;
}

export function renderJobCard(job) {
  const wrap = document.createElement("div");
  const summaryAmount = job.status === "won" && job.contract_total
    ? money(job.contract_total)
    : job.bid_amount ? money(job.bid_amount) : "—";
  const hasBalance = Number(job.balance_due) > 0;

  wrap.innerHTML = `<details class="card" data-job-id="${job.id}" data-status="${job.status}" data-jobtype="${job.job_type || ""}" data-has-balance="${hasBalance}">
    <summary>
      <span class="status-chip st-${job.status}">${STATUS_LABEL[job.status]}</span>
      <input type="text" class="card-name-input" data-field="contact_name" placeholder="Customer name" value="${escapeHtml(job.contact_name || "")}" />
      ${quickContactHtml(job)}
      <span class="sum-amount">${summaryAmount}</span>
      <svg class="sum-caret" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>
    </summary>
    <div class="card-body">

      <div class="grp grp-status">
        <div class="field" style="margin-bottom:0;">
          <label>Status</label>
          ${pillGroup("status", Object.entries(STATUS_LABEL), job.status)}
        </div>
      </div>

      <div class="grp grp-bid">
        <h4>Contact &amp; bid</h4>
        <div class="grid-2" style="margin-bottom:12px;">
          <div class="field"><label>Phone</label><input type="tel" data-field="contact_phone" placeholder="(555) 555-0100" value="${escapeHtml(job.contact_phone || "")}"></div>
          <div class="field"><label>Email</label><input type="email" data-field="contact_email" placeholder="name@email.com" value="${escapeHtml(job.contact_email || "")}"></div>
        </div>
        <div class="field" style="margin-bottom:12px;"><label>Job address</label><input type="text" data-field="address" placeholder="Street, city, TX zip" value="${escapeHtml(job.address || "")}"></div>
        <div class="field" style="margin-bottom:12px;"><label>How they found us</label>${pillGroup("lead_source", Object.entries(SOURCE_LABEL), job.lead_source)}</div>
        <div class="field" style="margin-bottom:12px;"><label>Job type</label>${pillGroup("job_type", Object.entries(JOBTYPE_LABEL), job.job_type)}</div>
        <div class="grid-3" style="margin-bottom:12px;">
          <div class="field"><label>Bid amount</label><div class="money-input"><input type="number" min="0" step="1" data-field="bid_amount" value="${job.bid_amount ?? ""}"></div></div>
          <div class="field"><label>Bid sent date</label><input type="date" data-field="bid_sent_date" value="${job.bid_sent_date || ""}"></div>
          <div class="field"><label>Next follow-up</label><input type="date" data-field="next_followup_date" value="${job.next_followup_date || ""}"></div>
        </div>
        <div class="field" style="margin-top:12px; margin-bottom:12px;"><label>Notes</label><input type="text" data-field="notes" placeholder="Anything worth remembering about this one" value="${escapeHtml(job.notes || "")}"></div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="copy-followup" data-role="followupMsgBtn">Copy follow-up message</button>
      </div>

      <div class="grp grp-insurance">
        <h4>Insurance claim details</h4>
        <div class="grid-2" style="margin-bottom:12px;">
          <div class="field"><label>Claim number</label><input type="text" data-field="claim_number" placeholder="Claim #" value="${escapeHtml(job.claim_number || "")}"></div>
          <div class="field"><label>Deductible</label><div class="money-input"><input type="number" min="0" step="1" data-field="deductible" value="${job.deductible ?? ""}"></div></div>
        </div>
        <div class="grid-2">
          <div class="field"><label>Adjuster name</label><input type="text" data-field="adjuster_name" placeholder="Adjuster's name" value="${escapeHtml(job.adjuster_name || "")}"></div>
          <div class="field"><label>Adjuster phone</label><input type="tel" data-field="adjuster_phone" placeholder="(555) 555-0100" value="${escapeHtml(job.adjuster_phone || "")}"></div>
        </div>
      </div>

      <div class="grp grp-comms">
        <h4>Communications log<button type="button" class="btn btn-ghost btn-sm" data-action="add-comm" style="margin-left:auto;">+ Log contact</button></h4>
        <ul class="sub-log">${(job.communications || []).map(commItemHtml).join("")}</ul>
      </div>

      <div class="grp grp-payment">
        <h4>Contract</h4>
        <div class="field" style="margin-bottom:10px;"><label>Contract link</label><input type="url" data-field="contract_link" placeholder="Paste the contract link (Drive, Dropbox, DocuSign...)" value="${escapeHtml(job.contract_link || "")}"></div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="copy-contract" style="margin-bottom:14px;">Copy contract message</button>

        <h4 style="margin-top:18px;">Payment tracking</h4>
        <div class="field" style="margin-bottom:10px;"><label>Contract total</label><div class="money-input"><input type="number" min="0" step="1" data-field="contract_total" value="${job.contract_total ?? ""}"></div></div>
        <div class="pay-row">
          <div class="field"><label>Deposit</label><div class="money-input"><input type="number" min="0" step="1" data-field="deposit_amount" value="${job.deposit_amount ?? ""}"></div></div>
          <label class="check-wrap"><input type="checkbox" data-field="deposit_received" ${job.deposit_received ? "checked" : ""}> Received</label>
        </div>
        <div class="pay-row">
          <div class="field"><label>Progress payment</label><div class="money-input"><input type="number" min="0" step="1" data-field="progress_amount" value="${job.progress_amount ?? ""}"></div></div>
          <label class="check-wrap"><input type="checkbox" data-field="progress_received" ${job.progress_received ? "checked" : ""}> Received</label>
        </div>
        <div class="pay-row">
          <div class="field"><label>Final payment</label><div class="money-input"><input type="number" min="0" step="1" data-field="final_amount" value="${job.final_amount ?? ""}"></div></div>
          <label class="check-wrap"><input type="checkbox" data-field="final_received" ${job.final_received ? "checked" : ""}> Received</label>
        </div>
        <div class="balance-line">
          <span class="lbl">${balanceLabel(job)} &middot; Balance due</span>
          <span class="amt">${money(job.balance_due)}</span>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="copy-payment-reminder" data-role="paymentReminderBtn" style="margin-top:12px;">Copy payment reminder message</button>
      </div>

      <div class="grp grp-review">
        <h4>Review tracking</h4>
        <div class="grid-2" style="margin-bottom:10px;">
          <label class="check-wrap" style="padding-top:0;"><input type="checkbox" data-field="review_requested" ${job.review_requested ? "checked" : ""}> Requested</label>
          <div class="field"><label>Date requested</label><input type="date" data-field="review_requested_date" value="${job.review_requested_date || ""}"></div>
        </div>
        <div class="field" style="margin-bottom:10px;"><label>Platform asked</label>${pillGroup("review_platform", Object.entries(PLATFORM_LABEL), job.review_platform)}</div>
        <button type="button" class="btn btn-ghost btn-sm" data-action="copy-review" style="margin-bottom:14px;">Copy review request message</button>
        <div class="grid-2" style="margin-bottom:10px; align-items:center;">
          <label class="check-wrap" style="padding-top:0;"><input type="checkbox" data-field="review_received" ${job.review_received ? "checked" : ""}> Received</label>
          ${starRow(job.review_rating)}
        </div>
        <div class="field"><label>Review link or quote</label><input type="text" data-field="review_note" placeholder="Paste the review URL or a quick quote" value="${escapeHtml(job.review_note || "")}"></div>
      </div>

      <div class="grp grp-progress">
        <h4>Schedule</h4>
        <div class="grid-3" style="margin-bottom:6px;">
          <div class="field"><label>Scheduled start</label><input type="date" data-field="scheduled_start_date" value="${job.scheduled_start_date || ""}"></div>
          <div class="field"><label>Est. completion</label><input type="date" data-field="scheduled_end_date" value="${job.scheduled_end_date || ""}"></div>
          <div class="field"><label>Crew / sub assigned</label><input type="text" data-field="crew_assigned" placeholder="Who's doing it" value="${escapeHtml(job.crew_assigned || "")}"></div>
        </div>
        <h4 style="margin-top:18px;">Job checklist</h4>
        <div class="check-row${job.checklist_permit_pulled ? " is-done" : ""}"><input type="checkbox" data-field="checklist_permit_pulled" ${job.checklist_permit_pulled ? "checked" : ""}><label>Permit pulled</label></div>
        <div class="check-row${job.checklist_materials_ordered ? " is-done" : ""}"><input type="checkbox" data-field="checklist_materials_ordered" ${job.checklist_materials_ordered ? "checked" : ""}><label>Materials ordered</label></div>
        <div class="check-row${job.checklist_dumpster_scheduled ? " is-done" : ""}"><input type="checkbox" data-field="checklist_dumpster_scheduled" ${job.checklist_dumpster_scheduled ? "checked" : ""}><label>Dumpster scheduled</label></div>
        <div class="check-row${job.checklist_final_walkthrough ? " is-done" : ""}"><input type="checkbox" data-field="checklist_final_walkthrough" ${job.checklist_final_walkthrough ? "checked" : ""}><label>Final walkthrough done</label></div>

        <h4 style="margin-top:18px;">Materials<button type="button" class="btn btn-ghost btn-sm" data-action="add-material" style="margin-left:auto;">+ Add material order</button></h4>
        <ul class="sub-log">${(job.materials || []).map(materialItemHtml).join("")}</ul>
      </div>

      <div class="grp grp-photos">
        <h4>Jobsite photos<button type="button" class="btn btn-ghost btn-sm" data-action="add-photo" style="margin-left:auto;">+ Add photo link</button></h4>
        <ul class="sub-log">${(job.photos || []).map(photoItemHtml).join("")}</ul>
      </div>

      <div class="msg-fallback" hidden>
        <p class="hint" style="margin:0 0 6px;">Clipboard access isn't available here &mdash; select the text below and copy it manually.</p>
        <textarea class="msg-fallback-text" readonly rows="4"></textarea>
        <div style="display:flex; justify-content:flex-end; margin-top:8px;">
          <button type="button" class="btn btn-ghost btn-sm" data-action="dismiss-msg-fallback">Close</button>
        </div>
      </div>

      <div class="card-actions">
        <button type="button" class="btn btn-ghost btn-sm confirm-btn" data-action="delete-card" data-local-armed="false">
          <span class="confirm-label-default">Remove this record</span>
          <span class="confirm-label-armed">Click again to confirm</span>
        </button>
      </div>
    </div>
  </details>`;
  return wrap.firstElementChild;
}
