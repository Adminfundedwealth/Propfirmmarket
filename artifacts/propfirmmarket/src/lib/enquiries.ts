export interface EnquiryPayload {
  kind: 'contact' | 'advertise';
  name: string;
  email: string;
  message: string;
  subject?: string;
  company?: string;
  phone?: string;
  website?: string;
  products?: string[];
  budget?: string;
  /** Honeypot: must stay empty for real visitors. */
  hp?: string;
}

/** POSTs an enquiry. Resolves true on 2xx, false on any failure (network, 4xx, 503). */
export async function submitEnquiry(payload: EnquiryPayload): Promise<boolean> {
  const body: Record<string, unknown> = {
    page: typeof location === 'undefined' ? undefined : location.pathname,
  };
  for (const [key, value] of Object.entries(payload)) {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed) body[key] = trimmed;
    } else if (Array.isArray(value)) {
      if (value.length) body[key] = value;
    }
  }
  try {
    const res = await fetch('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.ok;
  } catch {
    return false;
  }
}
