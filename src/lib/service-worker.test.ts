import { readFileSync } from "node:fs";
import vm from "node:vm";
import { afterEach, describe, expect, it, vi } from "vitest";

/** Chạy public/sw.js trong hộp cát với cache và mạng giả. */
function boot(network: () => Promise<Response>, saved: Record<string, string>) {
  const store = new Map(Object.entries(saved));
  const keyOf = (r: Request | string) =>
    typeof r === "string" ? r : new URL(r.url).pathname + new URL(r.url).search;
  const cache = {
    match: async (r: Request | string) =>
      store.has(keyOf(r)) ? new Response(store.get(keyOf(r))) : undefined,
    put: async (r: Request | string, res: Response) => void store.set(keyOf(r), await res.text()),
  };
  const handlers: Record<string, (e: unknown) => void> = {};
  const self = {
    location: { origin: "http://k" },
    addEventListener: (n: string, f: (e: unknown) => void) => (handlers[n] = f),
  };
  vm.runInNewContext(readFileSync("public/sw.js", "utf8"), {
    self,
    caches: { open: async () => cache, match: cache.match },
    fetch: network,
    URL,
    Promise,
    Error,
    setTimeout,
    clearTimeout,
    Response: Object.assign(class {}, {
      redirect: (to: string) => ({ redirectedTo: to }),
      error: () => ({ failed: true }),
    }),
  });
  return (path: string) =>
    new Promise<Response & { redirectedTo?: string }>((resolve, reject) => {
      const request = { method: "GET", url: `http://k${path}`, mode: "navigate" };
      handlers.fetch({
        request,
        respondWith: (p: Promise<never>) => p.then(resolve, reject),
      });
    });
}

afterEach(() => vi.useRealTimers());

describe("service worker khi máy chủ không trả lời", () => {
  it("đường hầm báo 502 thì mở bản đã lưu", async () => {
    const go = boot(async () => new Response("bad gateway", { status: 502 }), {
      "/events": "bản lưu",
    });
    expect(await (await go("/events")).text()).toBe("bản lưu");
  });

  it("chưa có bản lưu thì sang trang offline", async () => {
    const go = boot(async () => new Response("", { status: 530 }), {});
    expect((await go("/family")).redirectedTo).toBe("/offline");
  });

  it("mất mạng thì mở bản đã lưu; lỗi của chính KOTES (500, 404) thì hiện nguyên", async () => {
    const off = boot(() => Promise.reject(new TypeError("fetch failed")), { "/events": "bản lưu" });
    expect(await (await off("/events")).text()).toBe("bản lưu");
    const e404 = boot(async () => new Response("404", { status: 404 }), { "/events": "bản lưu" });
    expect((await e404("/events")).status).toBe(404);
  });

  it("máy chủ treo quá 8 giây thì mở bản đã lưu", async () => {
    vi.useFakeTimers();
    const go = boot(() => new Promise(() => {}), { "/events": "bản lưu" });
    const res = go("/events");
    await vi.advanceTimersByTimeAsync(8000);
    expect(await (await res).text()).toBe("bản lưu");
  });
});
