import { useEffect } from 'react';
import { faqJsonLd, type FaqItem } from '@/lib/challengeData';

const FAQ_SCRIPT_ID = 'pf-faq-jsonld';

/** Adds FAQPage structured data, replacing the prerendered copy so a page never has two. */
export function useFaqJsonLd(faq: FaqItem[]) {
  useEffect(() => {
    if (!faq.length) return;
    document.querySelectorAll('script[type="application/ld+json"]').forEach((el) => {
      if (el.id === FAQ_SCRIPT_ID || el.textContent?.includes('"FAQPage"')) el.remove();
    });
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = FAQ_SCRIPT_ID;
    script.textContent = JSON.stringify(faqJsonLd(faq));
    document.head.appendChild(script);
    return () => script.remove();
  }, [faq]);
}
