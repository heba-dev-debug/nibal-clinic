import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// No incremental cache for now: most pages read live data (slots, bookings).
export default defineCloudflareConfig({});
