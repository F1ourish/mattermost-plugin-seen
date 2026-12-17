/** File previews occupy a full-width block even when the frame is small.
 * Measure only the last visible frame in this post, outside the host controls.
 */
function lastFrame(files: HTMLElement): HTMLElement {
  const selector = files.matches(".file-view--single")
    ? ".small-image__container, .image-loaded-container > img, .image-loading__placeholder, .image-name"
    : files.querySelector(".MediaGallery__rows--collapsed")
      ? ".MediaGallery__header > *"
      : ".MediaGallery__tile, .post-image__column";
  const frames = files.querySelectorAll<HTMLElement>(selector);
  for (let i = frames.length - 1; i >= 0; i--) {
    const frame = frames[i];
    if (frame.offsetWidth && frame.offsetHeight) return frame;
  }
  return files;
}

export function followFiles(files: HTMLElement, row: HTMLElement) {
  let pending = 0;
  let frame: HTMLElement | undefined;
  let button: HTMLElement | undefined;
  const layout = () => {
    pending = 0;
    const check = row.querySelector<HTMLElement>(".mmseen-check");
    if (!check || !row.isConnected) return;
    const target = lastFrame(files);
    if (target !== frame || button !== check) {
      resize.disconnect();
      frame = target;
      button = check;
      for (const el of [files, row, target, check]) resize.observe(el);
    }

    const edge = target.getBoundingClientRect();
    const area = row.getBoundingClientRect();
    const { width, height } = check.getBoundingClientRect();
    if (!area.width || !width || !height) return;
    const x = edge.right - area.left;
    const y = edge.bottom - area.top;
    // Keep the entire hit area outside the preview. In a narrow thread, reserve
    // a line below the frame, aligned with its right edge, before reactions.
    const beside =
      edge.height >= height && x >= 0 && x + 4 + width <= area.width;
    const left = beside ? x + 4 : Math.max(0, Math.min(x, area.width) - width);
    const top = beside ? y - height : Math.max(0, y);
    row.style.setProperty("--mmseen-left", left + "px");
    row.style.setProperty("--mmseen-top", top + "px");
    row.style.height = Math.max(0, top + height) + "px";
  };
  const schedule = () => {
    if (!pending) pending = requestAnimationFrame(layout);
  };
  const resize = new ResizeObserver(schedule);
  const mutations = new MutationObserver(schedule);
  mutations.observe(files, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "style", "hidden"],
  });
  // React commits the portal after its target has been inserted.
  mutations.observe(row, { childList: true });
  row.classList.add("mmseen-after-files");
  schedule();
  return () => {
    cancelAnimationFrame(pending);
    resize.disconnect();
    mutations.disconnect();
    row.classList.remove("mmseen-after-files");
    row.style.removeProperty("--mmseen-left");
    row.style.removeProperty("--mmseen-top");
    row.style.removeProperty("height");
  };
}
