import { createHash } from "node:crypto";
import { Router, type IRouter } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import type { EnquiryRepo } from "../lib/enquiry-repo";
import { logger } from "../lib/logger";

/** Trims strings and turns empty ones into undefined so optional fields can be sent blank. */
const optionalText = (max: number) =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.trim() || undefined : v),
    z.string().max(max).optional(),
  );
const requiredText = (max: number) =>
  z.preprocess((v) => (typeof v === "string" ? v.trim() : v), z.string().min(1).max(max));

const enquiryBody = z.object({
  kind: z.enum(["contact", "advertise"]),
  name: requiredText(120),
  email: z.preprocess((v) => (typeof v === "string" ? v.trim() : v), z.string().max(254).email()),
  subject: optionalText(200),
  message: requiredText(5000),
  company: optionalText(200),
  phone: optionalText(40),
  website: optionalText(300),
  products: z.array(z.string().trim().min(1).max(60)).max(10).optional(),
  budget: optionalText(100),
  page: optionalText(500),
  hp: z.string().max(1000).optional(),
});

export function hashIp(ip: string, salt = process.env.ENQUIRY_IP_SALT ?? ""): string {
  return createHash("sha256").update(ip + salt).digest("hex");
}

/** POST /enquiries: contact and advertising enquiries from the public site. */
export function createEnquiriesRouter(repo: EnquiryRepo): IRouter {
  const router = Router();

  router.post(
    "/enquiries",
    rateLimit({
      windowMs: 10 * 60 * 1000,
      max: 5,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: "Too many requests, please try again later" },
    }),
    async (req, res) => {
      const raw: unknown = req.body;
      const hp = raw && typeof raw === "object" ? (raw as Record<string, unknown>).hp : undefined;
      // Honeypot filled in: pretend success, store nothing.
      if (typeof hp === "string" && hp.trim() !== "") {
        res.status(204).end();
        return;
      }

      const parsed = enquiryBody.safeParse(raw);
      if (!parsed.success) {
        res.status(400).json({ error: "invalid_enquiry" });
        return;
      }
      const { hp: _hp, ...data } = parsed.data;
      try {
        await repo.insertEnquiry({
          ...data,
          products: data.products?.length ? data.products : undefined,
          ipHash: hashIp(req.ip ?? ""),
          userAgent: req.get("user-agent")?.slice(0, 300) || undefined,
        });
        res.status(201).json({ ok: true });
      } catch (err) {
        logger.error({ err, kind: data.kind }, "enquiries: insert failed");
        res.status(503).json({ error: "unavailable" });
      }
    },
  );

  return router;
}
