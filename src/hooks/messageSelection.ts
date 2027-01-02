// A confirmation belongs to one selection on one loaded page. Never reduce it
// silently to a subset if the list, status or search has since changed.
export function validMessageSelection(
  page: readonly { id?: string }[],
  selection: readonly string[],
  confirmed: readonly string[],
  busy: boolean,
) {
  if (busy || selection !== confirmed || !selection.length) return false;
  const visible = new Set(page.map(message => message.id));
  return selection.every(id => visible.has(id));
}
