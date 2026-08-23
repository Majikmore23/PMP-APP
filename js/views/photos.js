import { mount as mountCardList } from "./cardListView.js";

export function mount(container) {
  return mountCardList(container, {
    title: "Jobsite Photos",
    subtitle: "Link every job to its before, during, and after photos",
    hint: "There's no direct photo upload here &mdash; paste a link instead. Snap photos on your phone, drop them in a Google Photos album, Google Drive folder, or Dropbox link, and paste that link per job below. It syncs to every device, same as everything else on this page.",
    filterFn: () => true,
    emptyMessage: "No jobs yet. Add your first bid on the Pipeline tab, then come back here to attach photos.",
    emptyMessageFiltered: "No jobs match your search.",
    showEmptyAddButton: false,
  });
}
