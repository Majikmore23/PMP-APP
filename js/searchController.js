// Lets the topbar search box (owned by main.js) drive whichever card-list
// view is currently mounted, without those two modules needing direct
// references to each other.
let handler = null;

export function setSearchHandler(fn) {
  handler = fn;
}

export function clearSearchHandler(fn) {
  if (handler === fn) handler = null;
}

export function triggerSearch(value) {
  handler?.(value);
}
