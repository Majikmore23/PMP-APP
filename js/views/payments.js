import { mount as mountCardList } from "./cardListView.js";

export function mount(container) {
  return mountCardList(container, {
    title: "Payments",
    subtitle: "Contract totals, deposits, and what's still owed on won jobs",
    filterFn: (job) => job.status === "won",
    emptyMessage: "Nothing here yet &mdash; a job shows up on Payments once you mark it Won on the Pipeline tab.",
    emptyMessageFiltered: "Nothing here yet &mdash; a job shows up on Payments once you mark it Won on the Pipeline tab.",
    showEmptyAddButton: false,
  });
}
