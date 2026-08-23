import { getState, onStateChange, refetch } from "../store.js";
import { updateSettings } from "../data.js";
import { downloadCsv } from "../csv.js";
import { setPassword, getProfile } from "../auth.js";
import { escapeHtml as escAttr } from "./jobCard.js";

const saveTimers = new Map();
function debounce(key, fn, delay = 700) {
  clearTimeout(saveTimers.get(key));
  saveTimers.set(key, setTimeout(fn, delay));
}

export function mount(container) {
  document.getElementById("viewTitle").textContent = "Settings";
  document.getElementById("viewSub").textContent = "Company details used across the tool";
  document.getElementById("searchWrap").hidden = true;
  document.getElementById("addJobBtn").hidden = true;

  function render() {
    const { settings, jobs } = getState();
    const profile = getProfile();

    container.innerHTML = `
      <div class="settings-form">
        <div class="settings-card">
          <h3 style="margin-bottom:14px;">Company info</h3>
          <div class="field" style="margin-bottom:12px;"><label>Company name</label><input type="text" id="setName" placeholder="Your Company Name" value="${escAttr(settings.name)}"></div>
          <div class="grid-2" style="margin-bottom:12px;">
            <div class="field"><label>Office / cell phone</label><input type="tel" id="setPhone" placeholder="(555) 555-0100" value="${escAttr(settings.phone)}"></div>
            <div class="field"><label>Service area</label><input type="text" id="setArea" placeholder="e.g. DFW Metro &amp; Central TX" value="${escAttr(settings.service_area)}"></div>
          </div>
          <div class="field"><label>Notes</label><input type="text" id="setNotes" placeholder="Insurance license #, hours, whatever's handy" value="${escAttr(settings.notes)}"></div>
        </div>

        <div class="settings-card">
          <h3 style="margin-bottom:6px;">Review links</h3>
          <p class="hint" style="margin-bottom:14px;">Paste your review page links once &mdash; every job's Reviews tab can copy a ready-to-send request that uses them.</p>
          <div class="field" style="margin-bottom:12px;"><label>Google review link</label><input type="url" id="setGoogleLink" placeholder="https://g.page/r/&hellip;/review" value="${escAttr(settings.review_link_google)}"></div>
          <div class="grid-2">
            <div class="field"><label>Facebook review link</label><input type="url" id="setFbLink" placeholder="https://facebook.com/&hellip;/reviews" value="${escAttr(settings.review_link_facebook)}"></div>
            <div class="field"><label>Other (BBB, Yelp, etc.)</label><input type="url" id="setOtherLink" placeholder="https://&hellip;" value="${escAttr(settings.review_link_other)}"></div>
          </div>
        </div>

        <div class="settings-card">
          <h3 style="margin-bottom:6px;">Backup &amp; export</h3>
          <p class="hint" style="margin-bottom:14px;">Download everything &mdash; every customer, bid, payment, and review &mdash; as a spreadsheet file any time you want a copy outside this page.</p>
          <button class="btn btn-ghost btn-sm" id="exportBtn" type="button">Export all data (CSV)</button>
        </div>

        <div class="settings-card">
          <h3 style="margin-bottom:6px;">Your account</h3>
          <p class="hint" style="margin-bottom:14px;">Signed in as <strong>${escAttr(profile?.full_name || "")}</strong>. To add another team member, see the "Add a teammate" section of the README &mdash; it's one click in the Supabase dashboard, no code needed.</p>
          <div class="field" style="margin-bottom:10px; max-width:280px;"><label>New password</label><input type="password" id="setNewPassword" minlength="8" placeholder="At least 8 characters"></div>
          <div class="auth-error" id="passwordChangeError" hidden></div>
          <div class="auth-success" id="passwordChangeSuccess" hidden>Password updated.</div>
          <button class="btn btn-ghost btn-sm" id="changePasswordBtn" type="button">Change password</button>
        </div>

        <p class="hint">This page is the live record &mdash; whatever anyone on the team types here is saved automatically and shows up the same way on every device.</p>
      </div>
    `;

    const field = (id, key, coerce = (v) => v) => {
      container.querySelector(id).addEventListener("input", (e) => {
        debounce(key, () => updateSettings({ [key]: coerce(e.target.value) }));
      });
    };
    field("#setName", "name");
    field("#setPhone", "phone");
    field("#setArea", "service_area");
    field("#setNotes", "notes");
    field("#setGoogleLink", "review_link_google");
    field("#setFbLink", "review_link_facebook");
    field("#setOtherLink", "review_link_other");

    container.querySelector("#exportBtn").addEventListener("click", () => {
      downloadCsv(jobs);
    });

    container.querySelector("#changePasswordBtn").addEventListener("click", async () => {
      const input = container.querySelector("#setNewPassword");
      const errorEl = container.querySelector("#passwordChangeError");
      const successEl = container.querySelector("#passwordChangeSuccess");
      errorEl.hidden = true;
      successEl.hidden = true;
      if (input.value.length < 8) {
        errorEl.textContent = "Password must be at least 8 characters.";
        errorEl.hidden = false;
        return;
      }
      try {
        await setPassword(input.value);
        input.value = "";
        successEl.hidden = false;
      } catch (err) {
        errorEl.textContent = err.message || "Couldn't update password.";
        errorEl.hidden = false;
      }
    });
  }

  const unsubscribe = onStateChange(render);
  render();

  return function unmount() {
    unsubscribe();
  };
}
