import { mount as mountCardList } from "./cardListView.js";

export function mount(container) {
  return mountCardList(container, {
    title: "Job Progress",
    subtitle: "Scheduling and the on-site checklist for won jobs",
    filterFn: (job) => job.status === "won",
    emptyMessage: "Nothing here yet &mdash; a job shows up on Job Progress once you mark it Won on the Pipeline tab.",
    emptyMessageFiltered: "Nothing here yet &mdash; a job shows up on Job Progress once you mark it Won on the Pipeline tab.",
    showEmptyAddButton: false,
  });
}
