import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { Firm } from '@/data/firms';
import { analytics } from '@/lib/analytics';
import { cn } from '@/lib/utils';

interface Props {
  firm: Firm;
  source: string;
  className?: string;
}

export function CopyCodeButton({ firm, source, className }: Props) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(firm.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard can be blocked (http, permissions); the code stays visible to copy by hand.
    }
    analytics.track('promo_copy', { firm_id: firm.id, firm_name: firm.name, source_section: source });
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy code ${firm.code} for ${firm.name}`}
      className={cn(
        'inline-flex min-h-9 items-center gap-2 rounded-md border border-dashed border-primary/50 bg-primary/5 px-3 font-mono text-xs font-semibold tracking-wide text-primary transition-colors hover:bg-primary/15',
        className,
      )}
    >
      <span>{firm.code}</span>
      {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      <span className="sr-only" aria-live="polite">{copied ? 'Copied' : ''}</span>
    </button>
  );
}

export function FirmMark({ firm, size = 'md' }: { firm: Firm; size?: 'sm' | 'md' }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-md font-display font-bold text-white',
        size === 'sm' ? 'size-8 text-[11px]' : 'size-10 text-xs',
      )}
      style={{ background: firm.color }}
    >
      {firm.logo}
    </span>
  );
}
