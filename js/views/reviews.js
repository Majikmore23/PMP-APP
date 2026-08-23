import { mount as mountCardList } from "./cardListView.js";

export function mount(container) {
  return mountCardList(container, {
    title: "Reviews",
    subtitle: "Request and track reviews on completed jobs",
    filterFn: (job) => job.status === "won",
    emptyMessage: "Nothing here yet &mdash; a job shows up on Reviews once you mark it Won on the Pipeline tab.",
    emptyMessageFiltered: "Nothing here yet &mdash; a job shows up on Reviews once you mark it Won on the Pipeline tab.",
    showEmptyAddButton: false,
  });
}
