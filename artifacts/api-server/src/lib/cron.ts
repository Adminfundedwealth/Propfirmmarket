import cron from "node-cron";
import { logger } from "./logger.js";

// Bulk unedited AI posts risk Google's scaled-content penalty, so the default
// is one post a week (Monday 06:00 IST). Override with BLOG_CRON (any cron
// expression) or turn it off with BLOG_CRON=off.
const DEFAULT_BLOG_SCHEDULE = "0 6 * * 1";

export function startCronJobs() {
  const schedule = (process.env.BLOG_CRON || DEFAULT_BLOG_SCHEDULE).trim();
  if (schedule === "off") {
    logger.info("Blog generation cron disabled (BLOG_CRON=off)");
    return;
  }
  if (!cron.validate(schedule)) {
    logger.error({ schedule }, "Invalid BLOG_CRON expression; blog generation cron not started");
    return;
  }

  cron.schedule(schedule, async () => {
    logger.info("Running scheduled blog generation");
    try {
      const base = process.env.REPLIT_DEV_DOMAIN
        ? `https://${process.env.REPLIT_DEV_DOMAIN}`
        : `http://localhost:${process.env.PORT}`;

      const res = await fetch(`${base}/api/blog/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": process.env.ADMIN_API_KEY || "",
        },
        body: JSON.stringify({}),
      });

      const data = await res.json() as { success?: boolean; blog?: { title: string }; url?: string; socialMessage?: string; error?: string };
      if (data.success) {
        logger.info(
          {
            title: data.blog?.title,
            url: data.url,
            socialMessage: data.socialMessage,
          },
          "Scheduled blog published successfully",
        );
      } else {
        logger.error({ error: data.error }, "Scheduled blog generation failed");
      }
    } catch (err) {
      logger.error({ err }, "Cron blog generation error");
    }
  }, {
    timezone: "Asia/Kolkata",
  });

  logger.info({ schedule }, "Blog generation cron started (Asia/Kolkata)");
}
