import { mount as mountCardList } from "./cardListView.js";

export function mount(container) {
  return mountCardList(container, {
    title: "Communications",
    subtitle: "Every call, text, email, and site visit, for every job",
    hint: "Every call, text, email, and site visit for every job, active or completed &mdash; log it here so nothing depends on memory. This shows every job regardless of status, unlike Payments and Reviews.",
    filterFn: () => true,
    emptyMessage: "No jobs yet. Add your first bid on the Pipeline tab, then come back here to log calls and texts.",
    emptyMessageFiltered: "No jobs match your search.",
    showEmptyAddButton: false,
  });
}
