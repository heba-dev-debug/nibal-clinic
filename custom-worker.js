// The Worker Cloudflare runs: OpenNext's (the whole site) plus the daily reminders, on Cloudflare's own clock (Cron
// Triggers in wrangler.jsonc). GitHub's schedule ran them 3 to 5 hours late. Each trigger calls the site's own cron
// route inside this Worker (no trip over the internet), with the CRON_SECRET the Worker already has.
// .open-next/worker.js is built by `opennextjs-cloudflare build` (it doesn't exist before a build).
import { default as handler } from "./.open-next/worker.js";

const SITE = "https://nibal-clinic.nibalclinic.workers.dev";

const worker = {
  fetch: handler.fetch,

  async scheduled(controller, env, ctx) {
    // "0 5 * * *": the fixed costs, 8 in the morning in Hebron (7 in winter).
    // "0 18 * * *" / "0 19 * * *": tomorrow's appointments; the route answers only the one that is 9 pm in Hebron today.
    // "*/30 * * * *": the end of the day; the route speaks once, half an hour after the day's last appointment.
    const path = controller.cron === "0 5 * * *"
      ? "/api/cron/bills"
      : controller.cron === "*/30 * * * *"
        ? "/api/cron/day-end"
        : `/api/cron/tomorrow?at=${new Date(controller.scheduledTime).getUTCHours()}`;
    const request = new Request(SITE + path, { method: "POST", headers: { authorization: `Bearer ${env.CRON_SECRET}` } });
    ctx.waitUntil(
      handler.fetch(request, env, ctx).then(async (r) => console.log("cron", controller.cron, r.status, await r.text())),
    );
  },
};

export default worker;

// OpenNext's Durable Object classes, re-exported as its docs ask (unused while there is no cache).
export { DOQueueHandler, DOShardedTagCache, BucketCachePurge } from "./.open-next/worker.js";
