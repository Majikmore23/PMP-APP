// Composed-message templates for the three one-click "copy a message" actions,
// plus a clipboard helper with a non-modal fallback (no window.prompt/alert).

export function money(n) {
  n = Number(n) || 0;
  return "$" + n.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

export function contractMessage(job, companyName) {
  const name = job.contact_name || "there";
  const link = job.contract_link || "[add the contract link on this job]";
  return `Hi ${name}! Congrats — you're all set with ${companyName}. Here's your contract to review: ${link}. Let us know if you have any questions.`;
}

export function paymentReminderMessage(job, companyName) {
  const name = job.contact_name || "there";
  return `Hi ${name}, this is a quick reminder from ${companyName} — you have a balance of ${money(job.balance_due)} remaining on your job. Let us know if you'd like to arrange payment. Thanks!`;
}

export function followupMessage(job, companyName) {
  const name = job.contact_name || "there";
  return `Hi ${name}, just following up on the bid we sent from ${companyName}. Any questions I can answer, or would you like to move forward?`;
}

export function reviewRequestMessage(job, companyName, reviewLink) {
  const name = job.contact_name || "there";
  const link = reviewLink || "[add a review link in Settings]";
  return `Hi ${name}! Thanks again for trusting ${companyName} with your roof. If you have a minute, a quick review really helps us out: ${link}`;
}

// Tries the Clipboard API; on failure (denied permission, insecure context,
// etc.) calls onFallback(text) so the caller can show an inline copy box
// instead of a blocking native dialog.
export async function copyText(text, onFallback) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through to fallback
  }
  onFallback?.(text);
  return false;
}
