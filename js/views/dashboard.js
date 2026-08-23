import { getState, onStateChange } from "../store.js";
import { STATUS_LABEL, SOURCE_LABEL, COMM_TYPE_LABEL } from "../labels.js";
import { money } from "../messages.js";
import { escapeHtml } from "./jobCard.js";

function todayISO() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function addDaysISO(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

export function mount(container) {
  document.getElementById("viewTitle").textContent = "Dashboard";
  document.getElementById("viewSub").textContent = "Everything that needs your attention today";
  document.getElementById("searchWrap").hidden = true;
  document.getElementById("addJobBtn").hidden = true;

  function render() {
    const { jobs } = getState();
    const today = todayISO();
    const weekEnd = addDaysISO(6);

    const activeJobs = jobs.filter((j) => j.status !== "won" && j.status !== "lost");
    const pipelineValue = activeJobs.reduce((s, j) => s + (Number(j.bid_amount) || 0), 0);

    const wonJobs = jobs.filter((j) => j.status === "won");
    const outstanding = wonJobs.reduce((s, j) => s + (Number(j.balance_due) || 0), 0);
    const reviewsPending = wonJobs.filter((j) => !j.review_received).length;

    const dueToday = activeJobs
      .filter((j) => j.next_followup_date && j.next_followup_date <= today)
      .sort((a, b) => (a.next_followup_date || "").localeCompare(b.next_followup_date || ""));

    const weekJobs = wonJobs
      .filter((j) => {
        if (!j.scheduled_start_date) return false;
        const startsThisWeek = j.scheduled_start_date >= today && j.scheduled_start_date <= weekEnd;
        const activeNow = j.scheduled_start_date <= today && (!j.scheduled_end_date || j.scheduled_end_date >= today);
        return startsThisWeek || activeNow;
      })
      .sort((a, b) => (a.scheduled_start_date || "").localeCompare(b.scheduled_start_date || ""));

    const stats = [
      { label: "Active pipeline", value: activeJobs.length, foot: `${money(pipelineValue)} in open bids`, cls: "" },
      { label: "Follow-ups due", value: dueToday.length, foot: dueToday.length ? "needs a call" : "you're caught up", cls: dueToday.length ? "warn" : "" },
      { label: "On-site this week", value: weekJobs.length, foot: weekJobs.length ? "scheduled or in progress" : "nothing scheduled", cls: "" },
      { label: "Outstanding balance", value: money(outstanding), foot: `${wonJobs.length} won job${wonJobs.length === 1 ? "" : "s"}`, cls: outstanding > 0 ? "accent" : "" },
      { label: "Reviews pending", value: reviewsPending, foot: `of ${wonJobs.length} won job${wonJobs.length === 1 ? "" : "s"}`, cls: reviewsPending ? "warn" : "" },
    ];

    const followupListHtml = dueToday.length
      ? dueToday.map((j) => {
          const daysLate = Math.round((new Date(today) - new Date(j.next_followup_date)) / 86400000);
          const badge = daysLate > 0 ? `<span class="badge-overdue">${daysLate}d overdue</span>` : `<span class="badge-today">Today</span>`;
          return `<div class="list-row"><span class="status-chip st-${j.status}">${STATUS_LABEL[j.status]}</span><span class="who">${escapeHtml(j.contact_name || "Unnamed lead")}</span>${badge}</div>`;
        }).join("")
      : `<div class="empty-mini">Nothing due. Nice.</div>`;

    const weekListHtml = weekJobs.length
      ? weekJobs.map((j) => {
          const inProgress = j.scheduled_start_date < today;
          const badge = inProgress ? `<span class="badge-progress">In progress</span>` : `<span class="meta">${j.scheduled_start_date}</span>`;
          return `<div class="list-row"><span class="who">${escapeHtml(j.contact_name || "Unnamed job")}</span>${j.crew_assigned ? `<span class="meta">&middot; ${escapeHtml(j.crew_assigned)}</span>` : ""}${badge}</div>`;
        }).join("")
      : `<div class="empty-mini">Nothing scheduled this week.</div>`;

    const entries = [];
    for (const j of jobs) {
      for (const c of j.communications || []) {
        entries.push({ name: j.contact_name || "Unnamed lead", date: c.occurred_at || "", note: c.note || "", type: c.type });
      }
    }
    entries.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
    const activityListHtml = entries.length
      ? entries.slice(0, 10).map((en) =>
          `<div class="list-row"><span class="who">${escapeHtml(en.name)}</span><span class="meta">${COMM_TYPE_LABEL[en.type] || "Contact"}${en.note ? " &middot; " + escapeHtml(en.note) : ""}</span><span class="when">${en.date || ""}</span></div>`
        ).join("")
      : `<div class="empty-mini">No calls or texts logged yet.</div>`;

    const bySource = {};
    for (const j of wonJobs) {
      const key = j.lead_source || "unset";
      const total = Number(j.contract_total) || Number(j.bid_amount) || 0;
      (bySource[key] ||= { count: 0, total: 0 });
      bySource[key].count++;
      bySource[key].total += total;
    }
    const sourceRows = Object.entries(bySource)
      .map(([key, v]) => ({ key, ...v }))
      .sort((a, b) => b.total - a.total);
    const sourceListHtml = sourceRows.length
      ? sourceRows.map((r) =>
          `<div class="list-row"><span class="who">${escapeHtml(SOURCE_LABEL[r.key] || "Not set")}</span><span class="meta">${r.count} job${r.count === 1 ? "" : "s"}</span><span class="when">${money(r.total)}</span></div>`
        ).join("")
      : `<div class="empty-mini">No won jobs yet.</div>`;

    container.innerHTML = `
      <div class="stat-grid">
        ${stats.map((s) => `<div class="stat-card ${s.cls}"><div class="label">${s.label}</div><div class="value">${s.value}</div><div class="foot">${s.foot}</div></div>`).join("")}
      </div>
      <div class="dash-cols">
        <div class="panel-box"><h3>Follow-ups</h3><div class="panel-body">${followupListHtml}</div></div>
        <div class="panel-box"><h3>This week's jobs</h3><div class="panel-body">${weekListHtml}</div></div>
        <div class="panel-box"><h3>Recent activity</h3><div class="panel-body">${activityListHtml}</div></div>
        <div class="panel-box"><h3>Won by source</h3><div class="panel-body">${sourceListHtml}</div></div>
      </div>
    `;
  }

  const unsubscribe = onStateChange(render);
  render();

  return function unmount() {
    unsubscribe();
  };
}
