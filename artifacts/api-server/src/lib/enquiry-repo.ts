import type { DbPool } from "./catalog-repo";

export type EnquiryInput = {
  kind: "contact" | "advertise";
  name: string;
  email: string;
  subject?: string;
  message: string;
  company?: string;
  phone?: string;
  website?: string;
  products?: string[];
  budget?: string;
  page?: string;
  ipHash: string;
  userAgent?: string;
};

export interface EnquiryRepo {
  insertEnquiry(e: EnquiryInput): Promise<void>;
}

/**
 * Inserts into public.enquiries (table created by the back-office repo's migrations).
 * With no pool it throws so the route answers 503.
 */
export function createPgEnquiryRepo(pool: DbPool | null): EnquiryRepo {
  return {
    async insertEnquiry(e) {
      if (!pool) throw new Error("enquiries database not configured (DATABASE_URL unset)");
      await pool.query(
        `insert into public.enquiries
           (kind, name, email, subject, message, company, phone, website, products, budget,
            page, ip_hash, user_agent)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9::text[], $10, $11, $12, $13)`,
        [
          e.kind,
          e.name,
          e.email,
          e.subject ?? null,
          e.message,
          e.company ?? null,
          e.phone ?? null,
          e.website ?? null,
          e.products ?? null,
          e.budget ?? null,
          e.page ?? null,
          e.ipHash,
          e.userAgent ?? null,
        ],
      );
    },
  };
}
