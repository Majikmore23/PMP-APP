import { mount as mountCardList } from "./cardListView.js";

export function mount(container) {
  return mountCardList(container, {
    title: "Bid Pipeline",
    subtitle: "Every lead and open bid, oldest to newest",
    filterFn: (job) => job.status !== "won" && job.status !== "lost",
    emptyMessage: "No customers yet. Add your first bid to start tracking it.",
    emptyMessageFiltered: "No open bids right now &mdash; everything is Won or Lost.",
    showEmptyAddButton: true,
  });
}
