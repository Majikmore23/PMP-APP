import { STATUS_LABEL, SOURCE_LABEL, JOBTYPE_LABEL, PLATFORM_LABEL } from "./labels.js";

const HEADER = [
  "Name", "Phone", "Email", "Address", "Source", "Job Type", "Status",
  "Bid Amount", "Bid Sent Date", "Next Follow-up", "Notes",
  "Claim Number", "Deductible", "Adjuster Name", "Adjuster Phone",
  "Communications Logged", "Last Contact Date",
  "Contract Link", "Contract Total",
  "Deposit Amount", "Deposit Received", "Progress Amount", "Progress Received",
  "Final Amount", "Final Received", "Balance Due",
  "Scheduled Start", "Est. Completion", "Crew / Sub Assigned", "Checklist Complete",
  "Materials Ordered", "Materials Cost", "Materials Summary",
  "Review Requested", "Review Requested Date", "Review Platform", "Review Received",
  "Rating (1-5)", "Review Note / Link", "Photo Links",
];

function csvEscape(v) {
  v = v === undefined || v === null ? "" : String(v);
  if (/[",\r\n]/.test(v)) v = '"' + v.replace(/"/g, '""') + '"';
  return v;
}

function yesNo(v) {
  return v ? "Yes" : "No";
}

function jobToRow(job) {
  const comms = job.communications || [];
  const materials = job.materials || [];
  const photos = job.photos || [];

  const lastContactDate = comms
    .map((c) => c.occurred_at)
    .filter(Boolean)
    .sort()
    .slice(-1)[0] || "";

  const checklistDone = [
    job.checklist_permit_pulled,
    job.checklist_materials_ordered,
    job.checklist_dumpster_scheduled,
    job.checklist_final_walkthrough,
  ].filter(Boolean).length;

  const materialsCost = materials.reduce((sum, m) => sum + (Number(m.cost) || 0), 0);
  const materialsSummary = materials
    .map((m) => [m.description, m.supplier, m.status].filter(Boolean).join(" / "))
    .filter(Boolean)
    .join(" | ");

  return [
    job.contact_name, job.contact_phone, job.contact_email, job.address,
    SOURCE_LABEL[job.lead_source] || "", JOBTYPE_LABEL[job.job_type] || "",
    STATUS_LABEL[job.status] || job.status,
    job.bid_amount, job.bid_sent_date, job.next_followup_date, job.notes,
    job.claim_number, job.deductible, job.adjuster_name, job.adjuster_phone,
    comms.length, lastContactDate,
    job.contract_link, job.contract_total,
    job.deposit_amount, yesNo(job.deposit_received),
    job.progress_amount, yesNo(job.progress_received),
    job.final_amount, yesNo(job.final_received),
    job.balance_due,
    job.scheduled_start_date, job.scheduled_end_date, job.crew_assigned, `${checklistDone}/4`,
    materials.length, materialsCost, materialsSummary,
    yesNo(job.review_requested), job.review_requested_date,
    PLATFORM_LABEL[job.review_platform] || "", yesNo(job.review_received),
    job.review_rating || 0, job.review_note,
    photos.map((p) => p.link).filter(Boolean).join(" | "),
  ];
}

export function buildCsv(jobs) {
  const rows = [HEADER, ...jobs.map(jobToRow)];
  return rows.map((r) => r.map(csvEscape).join(",")).join("\r\n");
}

export function downloadCsv(jobs) {
  const csv = buildCsv(jobs);
  const stamp = new Date().toISOString().slice(0, 10);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `ridgeline-ops-export-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
