// Exercise the packaged UI on a local React host with the channel/RHS hierarchy
// from Mattermost v12.0.0 and v12.2.0. No external files or running server.
import { createServer } from "node:http";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const { chromium } = await import(
  process.env.PLAYWRIGHT_MODULE ||
    new URL("../webapp/node_modules/playwright/index.mjs", import.meta.url).href
);
const root = resolve(import.meta.dirname, "..");
const server = createServer((_req, res) => {
  res.setHeader("Content-Type", "text/html");
  res.end('<!doctype html><meta charset="UTF-8"><div id="app"></div>');
}).listen(0, "127.0.0.1");
await new Promise((done) => server.on("listening", done));
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.CHROMIUM_PATH,
  args: ["--no-sandbox"],
});
const errors = [];
let count = 0,
  allow = true,
  cases = 0;
const id = "p".repeat(26);
try {
  const page = await browser.newPage({ viewport: { width: 950, height: 900 } });
  page.setDefaultTimeout(4500);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/plugins/**", (route) => {
    const data = route.request().url().endsWith("/summaries")
      ? {
          summaries: allow
            ? { [id]: { count, state: "tracked", saturated: false } }
            : {},
        }
      : {
          state: "tracked",
          viewers: [],
          count: 0,
          saturated: false,
          next_offset: 0,
          has_more: false,
        };
    return route.fulfill({ json: data });
  });
  await page.goto("http://127.0.0.1:" + server.address().port);
  for (const path of [
    "node_modules/react/umd/react.production.min.js",
    "node_modules/react-dom/umd/react-dom.production.min.js",
  ]) {
    await page.addScriptTag({ path: resolve(root, "webapp", path) });
  }
  await page.addStyleTag({
    content: `
        body{font:14px/1.5 sans-serif;--center-channel-color-rgb:220,225,230;color:#dce1e6;background:#1c1d22}
        .post__body{margin-left:50px}p,figure{margin:0}.post-message__text-container{overflow:hidden}
        .file-view--single{margin-top:5px;position:relative}.image-container{width:100%;max-width:700px}
        .image-loaded-container,.small-image__container{display:inline-block;position:relative}
        .image-loaded img{max-height:350px;max-width:100%;vertical-align:middle;border-radius:8px}
        .file-preview__button{display:block;max-width:100%}.image-name{display:inline-block}
        .MediaGallery{margin:8px 0;max-width:960px}.MediaGallery__row,.post-image__columns{display:flex;flex-wrap:wrap;gap:8px}
        .MediaGallery__tile,.post-image__column{height:56px;width:144px;margin:0;border-radius:6px}
        .post__body-reactions-acks{height:14px}.frame{background:#436085;box-sizing:border-box;border:1px solid #7998b5}
        .MediaGallery__rows--collapsed{height:0;overflow:hidden;opacity:0}
    `,
  });
  await page.evaluate((id) => {
    const user = "u".repeat(26),
      channel = "c".repeat(26),
      listeners = new Set();
    const state = {
      entities: {
        users: { currentUserId: user, profiles: { [user]: { locale: "en" } } },
        channels: { channels: { [channel]: { type: "G" } } },
        posts: {
          posts: {
            [id]: {
              id,
              user_id: user,
              channel_id: channel,
              delete_at: 0,
              type: "",
              file_ids: ["a"],
            },
          },
        },
        general: { config: { SiteURL: location.origin } },
      },
    };
    window.registerPlugin = (_id, p) => {
      window.plugin = p;
      p.initialize(
        {
          registerPostMessageAttachmentComponent: (c) =>
            (window.Attachment = c),
          registerRootComponent: (c) => (window.Root = c),
          registerPostDropdownMenuAction: () => {},
          registerWebSocketEventHandler: (_name, fn) =>
            (window.refresh = () => fn({ data: { post_ids: [id] } })),
          registerReconnectHandler: () => {},
        },
        {
          getState: () => state,
          subscribe: (fn) => {
            listeners.add(fn);
            return () => listeners.delete(fn);
          },
        },
      );
    };
    window.changeAuthor = (own) => {
      state.entities.posts.posts[id] = {
        ...state.entities.posts.posts[id],
        user_id: own ? user : "v".repeat(26),
      };
      listeners.forEach((fn) => fn());
    };
    const h = React.createElement,
      box = (className, ...children) => h("div", { className }, ...children);
    const frame = (tag, cls, key) =>
      h(
        tag,
        { key, className: cls + " frame", onClick: () => window.opened++ },
        "file",
      );
    window.opened = 0;
    window.renderFiles = ({
      type = "image",
      caption = "",
      width = 675,
      imgWidth = 582,
      rhs = false,
      second = false,
      key = 0,
    } = {}) => {
      function post(thread) {
        const textId =
          (thread ? "rhsPostMessageText_" : "postMessageText_") + id;
        const text = h(
          "div",
          { className: "post-message__text", id: textId, dir: "auto" },
          caption ? h("p", null, caption) : null,
        );
        const hook = h(window.Attachment, { postId: id });
        const content = box(
          "AutoHeight",
          box(
            "",
            box(
              "post-message post-message--collapsed",
              box("post-message__text-container", text, hook),
            ),
          ),
        );
        let files;
        if (
          type === "image" ||
          type === "collapsed" ||
          type === "placeholder"
        ) {
          const image = h("img", {
            width: imgWidth,
            height: 350,
            alt: "",
            src: "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=",
            className:
              "frame" +
              (type === "placeholder" ? " image-loading__placeholder" : ""),
            onClick: () => window.opened++,
          });
          const button = box(
            "file-preview__button",
            h("figure", { className: "image-loaded-container" }, image),
          );
          files = h(
            "div",
            { key, className: "file-view--single" },
            box(
              "file__image",
              type === "collapsed"
                ? box("image-header", box("image-name frame", "photo.jpg"))
                : box("image-container", box("image-loaded", box("", button))),
            ),
          );
        } else if (
          type === "gallery" ||
          type === "video" ||
          type === "folded"
        ) {
          const header = box(
            "MediaGallery__header",
            frame("button", "MediaGallery__toggle", 0),
            frame("button", "MediaGallery__download_all", 1),
          );
          const row = box(
            "MediaGallery__row",
            frame("button", "MediaGallery__tile", 1),
            type === "video" ? null : frame("button", "MediaGallery__tile", 2),
          );
          files = h(
            "div",
            {
              key,
              className: "MediaGallery",
              "data-testid": "fileAttachmentList",
            },
            header,
            box(
              "MediaGallery__rows" +
                (type === "folded" ? " MediaGallery__rows--collapsed" : ""),
              box("MediaGallery__rows_inner", row),
            ),
          );
        } else if (type === "cards") {
          files = h(
            "div",
            {
              key,
              "data-testid": "fileAttachmentList",
              className: "post-image__columns clearfix",
            },
            [0, 1, 2].map((n) => frame("div", "post-image__column", n)),
          );
        }
        return h(
          "div",
          {
            key: String(thread),
            id: thread ? undefined : id + "_message",
            className: "post__body",
            style: { width },
            "data-instance": thread ? "thread" : "channel",
          },
          content,
          files,
          box("post__body-reactions-acks", ""),
        );
      }
      ReactDOM.render(
        h(
          React.Fragment,
          null,
          h(window.Root),
          post(rhs),
          second ? post(!rhs) : null,
          h(
            "div",
            { className: "post__body", id: "neighbor" },
            box("file-view--single", "Neighbor"),
          ),
        ),
        document.getElementById("app"),
      );
    };
  }, id);
  await page.addScriptTag({ path: resolve(root, "webapp/dist/main.js") });
  const render = (options) =>
    page.evaluate((opts) => window.renderFiles(opts), options);
  const check = async (selector, side = true, thread = false) => {
    const body = page.locator(
      thread ? "[data-instance=thread]" : "[data-instance=channel]",
    );
    const btn = body.locator(".mmseen-check");
    await btn.waitFor();
    await page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => requestAnimationFrame(done)),
          ),
        ),
    );
    const p = await body.evaluate((el, selector) => {
      const target = Array.from(el.querySelectorAll(selector)).at(-1);
      const frame = target.getBoundingClientRect(),
        button = el.querySelector(".mmseen-check").getBoundingClientRect();
      const r = el
        .querySelector(".post__body-reactions-acks")
        .getBoundingClientRect();
      const host = el.getBoundingClientRect();
      return {
        dx: button.left - frame.right,
        dy: button.bottom - frame.bottom,
        below: button.top - frame.bottom,
        right: button.right - frame.right,
        overflow: button.right - host.right,
        next: r.top - button.bottom,
      };
    }, selector);
    const report = JSON.stringify({ selector, side, thread, ...p });
    if (side) {
      assert.ok(p.dx >= 2 && p.dx <= 8 && Math.abs(p.dy) <= 1, report);
    } else {
      assert.ok(
        p.below >= -0.1 && p.below <= 12 && Math.abs(p.right) <= 1,
        report,
      );
    }
    assert.ok(p.next >= -0.1 && p.overflow <= 0.1, report);
    assert.equal(await btn.count(), 1);
    assert.equal(await body.locator(".post-message .mmseen-check").count(), 0);
    assert.equal(await page.locator("#neighbor .mmseen-check").count(), 0);
    await btn.click({ trial: true });
    cases++;
  };
  await render({});
  await check("img");
  await page.locator(".file-view--single img").click();
  assert.equal(await page.evaluate(() => window.opened), 1);
  await page.locator(".mmseen-check").click();
  await page.locator("dialog").waitFor();
  assert.equal(await page.evaluate(() => window.opened), 1);
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "detached" });
  for (const rhs of [false, true]) {
    await render({ type: "none", caption: "Caption", rhs });
    await page.locator("p > .mmseen-inline:last-child .mmseen-check").waitFor();
    await render({
      type: "placeholder",
      caption: "Caption",
      imgWidth: 350,
      rhs,
    });
    await check("img", true, rhs);
    await render({ caption: "Edited caption", imgWidth: 350, rhs, key: 1 });
    await check("img", true, rhs);
    await render({ width: 357, imgWidth: 350, rhs, key: 1 });
    await check("img", false, rhs);
    await render({ width: 480, imgWidth: 350, rhs, key: 1 });
    await check("img", true, rhs);
    await render({ type: "collapsed", rhs });
    await check(".image-name", true, rhs);
    await render({ type: "gallery", rhs });
    await check(".MediaGallery__tile", true, rhs);
    await render({ type: "video", rhs });
    await check(".MediaGallery__tile", true, rhs);
    await render({ type: "folded", rhs });
    await check(".MediaGallery__download_all", true, rhs);
    await render({ type: "cards", width: 328, rhs });
    await check(".post-image__column", true, rhs);
    await render({ type: "none", caption: "Back to text", rhs });
    await page.locator("p > .mmseen-inline:last-child .mmseen-check").waitFor();
    assert.equal(await page.locator(".mmseen-after-files").count(), 0);
  }
  await render({ second: true, imgWidth: 350, width: 378 });
  await check("img");
  await check("img", true, true);
  count = 124;
  await page.evaluate(() => window.refresh());
  await page.locator(".mmseen-check-count").first().waitFor();
  await check("img", false);
  await check("img", false, true);
  allow = false;
  await page.evaluate(() => window.refresh());
  await page.waitForFunction(() => !document.querySelector(".mmseen-inline"));
  allow = true;
  await page.evaluate(() => window.refresh());
  await check("img", false);
  await page.evaluate(() => window.changeAuthor(false));
  await page.waitForFunction(() => !document.querySelector(".mmseen-check"));
  await page.evaluate(() => window.changeAuthor(true));
  await check("img", false, true);
  await page.evaluate(() => {
    ReactDOM.unmountComponentAtNode(document.getElementById("app"));
    window.plugin.uninitialize();
  });
  assert.equal(await page.locator(".mmseen-inline").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    JSON.stringify({
      result: "PASS",
      cases,
      scope:
        "File-only, captions, placeholder/replacement, narrow/resize, collapse, media, cards, simultaneous channel and RHS, count, permissions, author change, preview, dialog, cleanup",
    }),
  );
} finally {
  await browser.close();
  server.close();
}
