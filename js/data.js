import { supabase } from "./supabaseClient.js";

const JOB_COLUMNS = `
  id, created_at, updated_at, created_by, status,
  contact_name, contact_phone, contact_email, address, lead_source, job_type,
  bid_amount, bid_sent_date, next_followup_date, notes,
  claim_number, deductible, adjuster_name, adjuster_phone,
  contract_link, contract_total,
  deposit_amount, deposit_received, progress_amount, progress_received,
  final_amount, final_received, balance_due,
  review_requested, review_requested_date, review_platform, review_received,
  review_rating, review_note,
  scheduled_start_date, scheduled_end_date, crew_assigned,
  checklist_permit_pulled, checklist_materials_ordered,
  checklist_dumpster_scheduled, checklist_final_walkthrough
`;

function throwIfError(error) {
  if (error) throw error;
}

// ---------------------------------------------------------------- jobs

export async function fetchAllData() {
  const [jobsRes, commsRes, materialsRes, photosRes, settingsRes] = await Promise.all([
    supabase.from("jobs").select(JOB_COLUMNS).order("created_at", { ascending: false }),
    supabase.from("job_communications").select("*").order("occurred_at", { ascending: false }),
    supabase.from("job_materials").select("*").order("created_at", { ascending: false }),
    supabase.from("job_photos").select("*").order("created_at", { ascending: false }),
    supabase.from("company_settings").select("*").eq("id", 1).maybeSingle(),
  ]);
  throwIfError(jobsRes.error);
  throwIfError(commsRes.error);
  throwIfError(materialsRes.error);
  throwIfError(photosRes.error);
  throwIfError(settingsRes.error);

  const jobs = jobsRes.data || [];
  const commsByJob = groupBy(commsRes.data || [], "job_id");
  const materialsByJob = groupBy(materialsRes.data || [], "job_id");
  const photosByJob = groupBy(photosRes.data || [], "job_id");

  for (const job of jobs) {
    job.communications = commsByJob[job.id] || [];
    job.materials = materialsByJob[job.id] || [];
    job.photos = photosByJob[job.id] || [];
  }

  return { jobs, settings: settingsRes.data || {} };
}

function groupBy(rows, key) {
  const out = {};
  for (const row of rows) {
    (out[row[key]] ||= []).push(row);
  }
  return out;
}

export async function createJob(fields) {
  const { data, error } = await supabase
    .from("jobs")
    .insert({ contact_name: "", ...fields })
    .select(JOB_COLUMNS)
    .single();
  throwIfError(error);
  return { ...data, communications: [], materials: [], photos: [] };
}

export async function updateJob(id, patch) {
  const { error } = await supabase.from("jobs").update(patch).eq("id", id);
  throwIfError(error);
}

export async function deleteJob(id) {
  const { error } = await supabase.from("jobs").delete().eq("id", id);
  throwIfError(error);
}

// ---------------------------------------------------------------- communications

export async function addCommunication(jobId, fields) {
  const { data, error } = await supabase
    .from("job_communications")
    .insert({ job_id: jobId, ...fields })
    .select()
    .single();
  throwIfError(error);
  return data;
}

export async function updateCommunication(id, patch) {
  const { error } = await supabase.from("job_communications").update(patch).eq("id", id);
  throwIfError(error);
}

export async function deleteCommunication(id) {
  const { error } = await supabase.from("job_communications").delete().eq("id", id);
  throwIfError(error);
}

// ---------------------------------------------------------------- materials

export async function addMaterial(jobId, fields) {
  const { data, error } = await supabase
    .from("job_materials")
    .insert({ job_id: jobId, ...fields })
    .select()
    .single();
  throwIfError(error);
  return data;
}

export async function updateMaterial(id, patch) {
  const { error } = await supabase.from("job_materials").update(patch).eq("id", id);
  throwIfError(error);
}

export async function deleteMaterial(id) {
  const { error } = await supabase.from("job_materials").delete().eq("id", id);
  throwIfError(error);
}

// ---------------------------------------------------------------- photos

export async function addPhoto(jobId, fields) {
  const { data, error } = await supabase
    .from("job_photos")
    .insert({ job_id: jobId, ...fields })
    .select()
    .single();
  throwIfError(error);
  return data;
}

export async function updatePhoto(id, patch) {
  const { error } = await supabase.from("job_photos").update(patch).eq("id", id);
  throwIfError(error);
}

export async function deletePhoto(id) {
  const { error } = await supabase.from("job_photos").delete().eq("id", id);
  throwIfError(error);
}

// ---------------------------------------------------------------- settings

export async function updateSettings(patch) {
  const { error } = await supabase.from("company_settings").update(patch).eq("id", 1);
  throwIfError(error);
}

// ---------------------------------------------------------------- realtime

const WATCHED_TABLES = ["jobs", "job_communications", "job_materials", "job_photos", "company_settings"];

// Calls onChange() (debounced ~300ms) whenever any watched table changes.
// Returns an unsubscribe function.
export function subscribeToChanges(onChange) {
  let timer = null;
  const debounced = () => {
    clearTimeout(timer);
    timer = setTimeout(onChange, 300);
  };

  const channel = supabase.channel("ridgeline-ops-changes");
  for (const table of WATCHED_TABLES) {
    channel.on("postgres_changes", { event: "*", schema: "public", table }, debounced);
  }
  channel.subscribe();

  return () => {
    clearTimeout(timer);
    supabase.removeChannel(channel);
  };
}
