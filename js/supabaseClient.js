// Uses the vendored UMD bundle at js/vendor/supabase.js (loaded as a plain
// <script> in index.html, before this module), rather than importing from a
// CDN at runtime — no external network dependency once the page is deployed,
// and no risk of an unpinned CDN tag silently serving a newer version.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

const { createClient } = window.supabase;

export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase = isConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;
