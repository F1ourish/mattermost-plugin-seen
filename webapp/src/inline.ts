import { followFiles } from "./file_placement";

/** Optional presentation adapter for Mattermost message markup.
 * The attachment hook remains the lifecycle owner; no page-wide scanning.
 * Never changes text or moves host nodes. Unknown layouts keep the footer.
 */
export function mountInline(
  anchor: HTMLElement,
  postId: string,
  changed: () => void,
) {
  const container = document.createElement("span");
  container.className = "mmseen-inline";
  const body = anchor.closest<HTMLElement>(".post__body");
  let scope: HTMLElement | null = anchor.parentElement;
  const ids = [`postMessageText_${postId}`, `rhsPostMessageText_${postId}`];
  // Pluggable may add a wrapper. Search only the nearest local ancestor
  // containing this exact post, never the document or another post instance.
  let message: HTMLElement | undefined;
  for (
    let depth = 0;
    scope && depth < 4;
    depth++, scope = scope.parentElement
  ) {
    message = Array.from(
      scope.querySelectorAll<HTMLElement>(".post-message__text"),
    ).find((el) => ids.includes(el.id));
    if (message || scope === body) break;
  }
  if (!scope || !message) return { container, dispose: () => {} };
  const localScope = scope;
  let files: HTMLElement | null = null;
  let stopFollowing: (() => void) | undefined;
  const place = () => {
    const text = Array.from(
      localScope.querySelectorAll<HTMLElement>(".post-message__text"),
    ).find((el) => ids.includes(el.id));
    // Only a final plain paragraph (or unformatted span). Complex final
    // blocks, tables and code retain the official attachment position.
    const last = text?.lastElementChild;
    const target =
      last instanceof HTMLElement && /^(P|SPAN)$/.test(last.tagName)
        ? last
        : null;
    // A permalink preview may contain another post. Only the main text of
    // this body can claim its direct file block. SingleImageView has no test ID.
    const nextFiles =
      body &&
      text &&
      body.querySelector(".post-message__text") === text &&
      (!body.id || body.id === `${postId}_message`)
        ? body.querySelector<HTMLElement>(
            ':scope > .file-view--single, :scope > [data-testid="fileAttachmentList"], :scope > .MediaGallery, :scope > .post-image__columns',
          )
        : null;
    if (nextFiles !== files) {
      stopFollowing?.();
      files = nextFiles;
      stopFollowing = files ? followFiles(files, container) : undefined;
    }
    if (files) {
      if (files.nextSibling !== container) files.after(container);
    } else if (target) {
      // React may preserve the paragraph but insert new text after our portal.
      if (target.lastChild !== container) target.appendChild(container);
    } else if (container.parentElement !== anchor) {
      anchor.appendChild(container);
    }
    anchor.classList.toggle("mmseen-anchor-inline", Boolean(files || target));
    changed();
  };
  place();
  const observer = new MutationObserver((records) => {
    if (
      records.some(
        (record) =>
          !container.contains(record.target) &&
          [
            ...Array.from(record.addedNodes),
            ...Array.from(record.removedNodes),
          ].some((node) => node !== container),
      )
    )
      place();
  });
  observer.observe(localScope, { childList: true, subtree: true });
  // File metadata may load later. The file block is a sibling of AutoHeight.
  if (body && body !== localScope) observer.observe(body, { childList: true });
  return {
    container,
    dispose: () => {
      observer.disconnect();
      stopFollowing?.();
      container.remove();
      anchor.classList.remove("mmseen-anchor-inline");
    },
  };
}
