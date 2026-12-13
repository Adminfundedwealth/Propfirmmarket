import { useEffect, useMemo } from 'react';
import { faqJsonLd, type FaqItem } from '@/lib/challengeData';

/** Adds one JSON-LD block, replacing the prerendered copy of the same type so a page never has two. */
export function useJsonLd(type: string, data: object | null) {
  useEffect(() => {
    if (!data) return;
    document.querySelectorAll('script[type="application/ld+json"]').forEach((el) => {
      if (el.textContent?.includes(`"@type":"${type}"`)) el.remove();
    });
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
    return () => script.remove();
  }, [type, data]);
}

export function useFaqJsonLd(faq: FaqItem[]) {
  useJsonLd('FAQPage', useMemo(() => (faq.length ? faqJsonLd(faq) : null), [faq]));
}
