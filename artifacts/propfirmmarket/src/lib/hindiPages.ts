/**
 * Hindi versions of the five English pages with the most search impressions.
 * The words are written in Hindi; every fee, count and firm list is computed from the same checked
 * records as the English pages, so both stay in step. Firm names, ₹ amounts and terms traders search
 * in English (UPI, KYC, NIFTY) stay in English.
 *
 * Pure module: imported by the React app and by the api-server (prerender and sitemap).
 */
import { firms, type Firm } from '../data/firms';
import { PROFILE_CHECKED, getIndianFirmProfile, indianFirmProfiles } from '../data/indianFirmProfiles';
import { STEP_LABELS, formatAccountSize, formatMoney, toRows, type ChallengeRow, type ProgramStepType } from './challengeData';
import { CHEAPEST_PATH } from './cheapestPage';
import { getFirmPath } from './firmService';
import { INSTANT_PATH, STOCK_MARKET_PATH, UPI_PATH, getGuidePage, type GuideCell, type GuidePage } from './guidePages';
import { INDIA_PATH, SEBI_SOURCE, getIndiaFacts } from './indiaPage';
import { RBI_ALERT_LIST_FIRM_IDS, RBI_ALERT_LIST_URL } from './rbiAlert';

/** English path → Hindi path. Used for hreflang links in both directions. */
export const HINDI_PATHS: Record<string, string> = {
  [INDIA_PATH]: '/hi/best-prop-firms-india',
  [CHEAPEST_PATH]: '/hi/cheapest-prop-firms',
  [UPI_PATH]: '/hi/prop-firms-accept-upi',
  [STOCK_MARKET_PATH]: '/hi/indian-stock-market-prop-firms',
  [INSTANT_PATH]: '/hi/instant-funding-prop-firms-india',
};

const RBI_ALERT_URL = RBI_ALERT_LIST_URL;

const hiDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('hi-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const checked = hiDate(PROFILE_CHECKED);
const cell = (text: string): GuideCell => ({ text });
const inr = (n: number) => formatMoney(n, 'INR');
const lakh = (n: number) => n * 100000;
const firmById = new Map(firms.map((f) => [f.id, f]));
const firmCell = (firm: Firm): GuideCell => ({ text: firm.name, href: getFirmPath(firm) });
const joinHi = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} और ${names.at(-1)}`);
const byFee = (a: ChallengeRow, b: ChallengeRow) => a.priceInr - b.priceInr || b.accountSizeUsd - a.accountSizeUsd;

/** Fee in Hindi: "₹999" or "$59 (लगभग ₹5,453)". */
function feeHi(row: ChallengeRow): string {
  const listed = formatMoney(row.size.price, row.program.priceCurrency);
  return row.program.priceCurrency === 'INR' ? listed : `${listed} (लगभग ${inr(row.priceInr)})`;
}

const sizeHi = (row: ChallengeRow) => {
  const n = row.size.accountSize;
  return row.program.accountCurrency === 'INR' && n >= lakh(1) ? `₹${n / lakh(1)} लाख` : formatAccountSize(n, row.program.accountCurrency);
};

const LOSS_HI = { static: 'स्थिर', trailing: 'ट्रेलिंग', eod_trailing: 'दिन के अंत पर ट्रेलिंग' } as const;
const maxLossHi = (row: ChallengeRow) =>
  row.program.maxLossPct === null ? 'पुष्टि नहीं' : `${row.program.maxLossPct}%${row.program.maxLossType ? ` ${LOSS_HI[row.program.maxLossType]}` : ''}`;

/** Indian-market rows, lowest fee first. */
const indianRows = toRows().filter((r) => getIndianFirmProfile(r.program.firmId)).sort(byFee);
const indianFirms: Firm[] = indianFirmProfiles
  .map((p) => firmById.get(p.firmId))
  .filter((f): f is Firm => !!f && indianRows.some((r) => r.program.firmId === f.id))
  .sort((a, b) => byFee(cheapestOf(a.id)!, cheapestOf(b.id)!));

function cheapestOf(firmId: number, size?: number, step?: ProgramStepType, rows = indianRows): ChallengeRow | undefined {
  return rows.find(
    (r) => r.program.firmId === firmId && (size === undefined || r.size.accountSize === size) && (!step || r.program.stepType === step) && r.program.id !== 'fundedwealth-flash',
  );
}

const sizeCell = (row: ChallengeRow | undefined): GuideCell => cell(row ? inr(row.priceInr) : '–');

const SEBI_HI =
  'नवंबर 2024 में SEBI ने उन ऐप और प्लेटफ़ॉर्म के बारे में चेतावनी दी जो लिस्टेड कंपनियों के भाव पर वर्चुअल ट्रेडिंग, पेपर ट्रेडिंग या फैंटेसी गेम चलाते हैं। SEBI ने कहा कि यह सिक्योरिटीज़ कानून के ख़िलाफ़ है और विवाद होने पर आप SEBI या एक्सचेंज की शिकायत व्यवस्था का सहारा नहीं ले सकते। NSE या BSE के भाव पर सिम्युलेटेड अकाउंट बेचने वाली हर फर्म को, FundedWealth समेत, इसी चेतावनी के साथ परखें।';

const upiHi = (text: string) => (/UPI/.test(text) ? 'हाँ' : /not confirmed|not stated/i.test(text) ? 'पुष्टि नहीं' : 'नहीं');

const NOT_ADVICE = 'यह सामान्य जानकारी है, कानूनी या निवेश सलाह नहीं।';

function page(englishPath: string, p: Omit<GuidePage, 'path' | 'lang' | 'englishPath'>): GuidePage {
  return { ...p, path: HINDI_PATHS[englishPath], lang: 'hi', englishPath };
}

// ---------------------------------------------------------------------------
// UPI
// ---------------------------------------------------------------------------
function upiPage(): GuidePage {
  const facts = indianFirms.map((firm) => ({ firm, facts: getIndiaFacts(firm.id) }));
  const says = (text: string | undefined) => (!text || /not confirmed|not stated/i.test(text) ? 'पुष्टि नहीं' : /UPI/.test(text) ? 'हाँ' : 'नहीं');
  const payUpi = facts.filter((f) => says(f.facts?.payWith) === 'हाँ').map((f) => f.firm.name);
  const paidUpi = facts.filter((f) => says(f.facts?.paidBy) === 'हाँ').map((f) => f.firm.name);
  const low = cheapestOf(indianFirms.find((f) => payUpi.includes(f.name))!.id)!;
  const foreignUpi = firms.filter((f) => !getIndianFirmProfile(f.id) && /UPI/.test(getIndiaFacts(f.id)?.payWith ?? '')).map((f) => f.name);
  return page(UPI_PATH, {
    label: 'UPI वाली प्रॉप फर्म',
    eyebrow: 'भारत · भुगतान',
    title: 'UPI से पेमेंट लेने वाली प्रॉप फर्म (2026 सूची)',
    description: `${payUpi.length} प्रॉप फर्म चैलेंज फीस UPI से लेती हैं और ${paidUpi.length} UPI पर पेआउट भेज सकती हैं। ₹ में फीस और सुरक्षित पेमेंट के तरीके।`,
    h1: 'UPI से पेमेंट लेने वाली प्रॉप फर्म',
    intro: [
      `हमने जिन फर्मों की जाँच की है, उनमें से ${payUpi.length} चैलेंज फीस UPI से लेती हैं: ${joinHi(payUpi)}। सबसे कम फीस ${rowFirmName(low)} की है, ${sizeHi(low)} अकाउंट के लिए ${inr(low.priceInr)}।`,
      `UPI से फीस देना और UPI पर पेआउट पाना अलग बातें हैं। ${paidUpi.length} फर्में कहती हैं कि वे UPI ID पर पेआउट भेज सकती हैं: ${joinHi(paidUpi)}। हर जानकारी फर्म की अपनी वेबसाइट से ${checked} को पढ़ी गई।`,
    ],
    sections: [
      {
        id: 'upi-firms',
        heading: 'हर फर्म पर UPI: फीस और पेआउट',
        table: {
          columns: ['फर्म', 'फीस UPI से', 'पेआउट UPI पर', 'सबसे कम फीस'],
          rows: facts.map(({ firm, facts: f }) => [firmCell(firm), cell(says(f?.payWith)), cell(says(f?.paidBy)), sizeCell(cheapestOf(firm.id))]),
          note: '"पुष्टि नहीं" का मतलब है कि फर्म ने जिन पेजों को हमने पढ़ा, उन पर यह नहीं लिखा। पैसे देने से पहले सपोर्ट से लिखित में पूछें।',
        },
      },
      {
        id: 'international',
        heading: 'विदेशी फर्में और UPI',
        paragraphs: [
          foreignUpi.length
            ? `जिन अंतरराष्ट्रीय फर्मों की हमने जाँच की, उनमें से केवल ${joinHi(foreignUpi)} फीस के लिए UPI का नाम लेती है। बाक़ी कार्ड, ई-वॉलेट या क्रिप्टो लेती हैं, और आपका बैंक करेंसी चार्ज जोड़ सकता है।`
            : 'जिन अंतरराष्ट्रीय फर्मों की हमने जाँच की, उनमें से किसी ने UPI का नाम नहीं लिया। वे कार्ड, ई-वॉलेट या क्रिप्टो लेती हैं, और आपका बैंक करेंसी चार्ज जोड़ सकता है।',
          'RBI के नियमों के अनुसार भारत के निवासी फॉरेक्स ट्रेडिंग केवल अधिकृत व्यक्तियों और प्लेटफ़ॉर्म के ज़रिए कर सकते हैं। विदेशी फर्म को पैसे भेजने से पहले यह ज़रूर पढ़ें।',
        ],
        sources: [{ label: 'RBI Alert List', href: RBI_ALERT_URL }],
      },
      {
        id: 'safe-upi',
        heading: 'प्रॉप फर्म को UPI से सुरक्षित पेमेंट कैसे करें',
        items: [
          'PIN डालने से पहले UPI ऐप में पेयी का नाम देखें। यह वेबसाइट पर लिखी कंपनी या उसके पेमेंट गेटवे से मिलना चाहिए।',
          'केवल फर्म की अपनी वेबसाइट के चेकआउट से पेमेंट करें। WhatsApp या Telegram पर भेजी गई UPI ID पर पैसे न भेजें।',
          'पैसे पाने के लिए कभी UPI PIN नहीं डालना पड़ता। जो "पेआउट रिलीज़" करने के लिए PIN माँगे, वह धोखा दे रहा है।',
          'UTR नंबर सँभाल कर रखें और GST इनवॉइस माँगें। अकाउंट न बने तो दोनों काम आएँगे।',
          'पैसे कटे पर अकाउंट नहीं मिला तो उसी दिन फर्म को लिखें, फिर UPI ऐप में शिकायत करें। धोखाधड़ी हो तो 1930 पर कॉल करें, यह राष्ट्रीय साइबर क्राइम हेल्पलाइन है।',
        ],
      },
    ],
    faqHeading: 'अक्सर पूछे जाने वाले सवाल',
    faq: [
      { q: 'भारत में कौन सी प्रॉप फर्म UPI से फीस लेती है?', a: `${joinHi(payUpi)}। ऊपर की तालिका में हर फर्म की सबसे कम फीस है।` },
      { q: 'कौन सी प्रॉप फर्म UPI पर पेआउट देती है?', a: `${joinHi(paidUpi)} कहती हैं कि वे UPI ID पर पेआउट भेज सकती हैं। KYC का नाम और UPI ID का नाम एक होना चाहिए।` },
      { q: 'क्या FTMO UPI लेती है?', a: 'हमने FTMO की जो पेज पढ़ीं, उन पर UPI का नाम नहीं है। साथ ही FTMO का नाम RBI Alert List में है।' },
      { q: 'क्या प्रॉप फर्म को UPI से पेमेंट करना सुरक्षित है?', a: 'तभी, जब आप फर्म की अपनी वेबसाइट से पेमेंट करें और पेयी का नाम जाँच लें। UTR नंबर और इनवॉइस रखें। ' + NOT_ADVICE },
    ],
    links: [
      { href: UPI_PATH, label: 'English में पूरी गाइड पढ़ें' },
      { href: HINDI_PATHS[INDIA_PATH], label: 'भारत की बेस्ट प्रॉप फर्म' },
      { href: HINDI_PATHS[CHEAPEST_PATH], label: 'सबसे सस्ती प्रॉप फर्म' },
    ],
  });
}

function rowFirmName(row: ChallengeRow): string {
  return firmById.get(row.program.firmId)?.name ?? '';
}

// ---------------------------------------------------------------------------
// Indian stock market firms
// ---------------------------------------------------------------------------
/** Yes / no / with conditions, read from a cell of the English markets table. */
function yesNoHi(text: string): string {
  if (/^yes$/i.test(text.trim())) return 'हाँ';
  if (/^no\b/i.test(text.trim())) return 'नहीं';
  if (/^(yes|options yes)/i.test(text.trim())) return 'हाँ, शर्तों के साथ';
  if (/not confirmed|not stated/i.test(text)) return 'पुष्टि नहीं';
  return 'शर्तों के साथ';
}

function stockPage(): GuidePage {
  const en = getGuidePage(STOCK_MARKET_PATH)!;
  const markets = en.sections.find((s) => s.id === 'markets')!.table!;
  const col = (name: string) => markets.columns.indexOf(name);
  const marketRow = (firm: Firm) => markets.rows.find((r) => r[0].text === firm.name);
  const pick = (name: string) => indianFirms.filter((f) => { const r = marketRow(f); return r && !['नहीं', 'पुष्टि नहीं'].includes(yesNoHi(r[col(name)].text)); }).map((f) => f.name);
  const low = cheapestOf(indianFirms[0].id)!;
  const ten = indianRows.find((r) => r.size.accountSize === lakh(10) && r.program.id !== 'fundedwealth-flash')!;
  return page(STOCK_MARKET_PATH, {
    label: 'भारतीय शेयर बाज़ार की प्रॉप फर्म',
    eyebrow: 'भारत · NIFTY, BANK NIFTY, शेयर',
    title: 'भारतीय शेयर बाज़ार की प्रॉप फर्म 2026: NIFTY, SENSEX',
    description: `NIFTY, BANK NIFTY, SENSEX और शेयरों के लिए ${indianFirms.length} प्रॉप फर्म: ₹ में फीस, ऑप्शन सेलिंग, ओवरनाइट होल्डिंग और कंपनी की जानकारी।`,
    h1: 'भारतीय शेयर बाज़ार की प्रॉप फर्म 2026',
    intro: [
      `हमने ${indianFirms.length} ऐसी प्रॉप फर्मों की जाँच की है जो भारतीय बाज़ार में ट्रेडिंग देती हैं और रुपये में फीस लेती हैं। सबसे कम फीस ${rowFirmName(low)} की है: ${sizeHi(low)} अकाउंट ${inr(low.priceInr)} में।`,
      `सबसे बड़ा फ़र्क़ इसमें है कि वे क्या करने देती हैं। ऑप्शन सेलिंग, फ्यूचर्स, शेयर या ओवरनाइट पोज़िशन सब फर्मों में नहीं मिलतीं। हर जानकारी फर्म की अपनी वेबसाइट से ${checked} को पढ़ी गई।`,
    ],
    sections: [
      {
        id: 'markets',
        heading: 'किस फर्म में क्या ट्रेड कर सकते हैं',
        paragraphs: ['सबसे कम फीस वाली फर्म पहले। कीमत से पहले यह देखें: सस्ता अकाउंट किसी काम का नहीं अगर आपकी स्ट्रैटेजी ही मना हो।'],
        table: {
          columns: ['फर्म', 'ऑप्शन सेलिंग', 'फ्यूचर्स', 'शेयर', 'ओवरनाइट', 'सबसे कम फीस'],
          rows: indianFirms.map((firm) => {
            const r = marketRow(firm);
            const get = (name: string) => cell(r ? yesNoHi(r[col(name)].text) : 'पुष्टि नहीं');
            return [firmCell(firm), get('Option selling'), get('Futures'), get('Stocks'), get('Overnight'), sizeCell(cheapestOf(firm.id))];
          }),
          note: '"शर्तों के साथ" का मतलब है कि नियम अकाउंट के साइज़, ऐड-ऑन या समय पर निर्भर है। पूरी शर्तें English गाइड और फर्म की वेबसाइट पर देखें।',
        },
      },
      {
        id: 'fees',
        heading: 'अकाउंट साइज़ के हिसाब से सबसे कम फीस',
        table: {
          columns: ['फर्म', '₹1 लाख', '₹5 लाख', '₹10 लाख'],
          rows: indianFirms.map((firm) => [firmCell(firm), sizeCell(cheapestOf(firm.id, lakh(1))), sizeCell(cheapestOf(firm.id, lakh(5))), sizeCell(cheapestOf(firm.id, lakh(10)))]),
          note: 'उस साइज़ पर फर्म का सबसे सस्ता प्रोग्राम, सेल और कूपन से पहले की कीमत। सस्ते प्रोग्राम में अक्सर लॉस लिमिट कड़ी होती है।',
        },
      },
      {
        id: 'by-strategy',
        heading: 'आपकी ट्रेडिंग के हिसाब से फर्म',
        items: [
          `ऑप्शन बेचते हैं: ${joinHi(pick('Option selling'))}।`,
          `फ्यूचर्स ट्रेड करते हैं: ${joinHi(pick('Futures'))}।`,
          `शेयर ट्रेड करते हैं: ${joinHi(pick('Stocks'))}।`,
          `रात भर पोज़िशन रखते हैं: ${joinHi(pick('Overnight'))}।`,
          `₹10 लाख का अकाउंट चाहिए: सबसे कम फीस ${rowFirmName(ten)} की है, ${inr(ten.priceInr)}।`,
        ],
      },
      {
        id: 'legal',
        heading: 'SEBI ने क्या कहा है',
        paragraphs: [SEBI_HI, `ये सभी फर्में कहती हैं कि उनके इवैल्यूएशन सिम्युलेटेड या वर्चुअल अकाउंट हैं। ${NOT_ADVICE}`],
        sources: [SEBI_SOURCE],
      },
      {
        id: 'before-you-pay',
        heading: 'पैसे देने से पहले',
        items: [
          'देखें कि आपकी स्ट्रैटेजी की इजाज़त है: ऑप्शन सेलिंग, ओवरनाइट पोज़िशन और लॉट की संख्या।',
          'डेली लॉस लिमिट को रुपये में निकालें। ₹1 लाख पर 3% लिमिट ₹3,000 है, जो NIFTY का एक लॉट कुछ मिनटों में गँवा सकता है।',
          'पेआउट की शर्तें पढ़ें। बेस्ट-डे नियम मुनाफ़े के बावजूद पेआउट रोक सकता है।',
          'सबसे छोटे अकाउंट से शुरू करें और बड़ा अकाउंट खरीदने से पहले एक पेआउट बैंक में आने दें।',
        ],
      },
    ],
    faqHeading: 'अक्सर पूछे जाने वाले सवाल',
    faq: [
      { q: 'भारतीय शेयर बाज़ार के लिए कौन सी प्रॉप फर्म सबसे अच्छी है?', a: 'यह आपकी ट्रेडिंग पर निर्भर है। पहले देखें कि फर्म ऑप्शन सेलिंग, फ्यूचर्स या ओवरनाइट होल्डिंग की इजाज़त देती है या नहीं, फिर फीस मिलाएँ।' },
      { q: 'क्या प्रॉप फर्म के साथ ऑप्शन बेच सकते हैं?', a: `हाँ, कुछ फर्मों में: ${joinHi(pick('Option selling'))}। कुछ में इसके लिए अलग शुल्क या बड़ा अकाउंट चाहिए।` },
      { q: 'क्या ट्रेडिंग असली है या सिम्युलेटेड?', a: 'ये फर्में अपने इवैल्यूएशन को सिम्युलेटेड या वर्चुअल बताती हैं। "फंडेड" का मतलब पेआउट का समझौता है, ट्रेडिंग अकाउंट में असली पैसा नहीं।' },
      { q: '₹10 लाख के फंडेड अकाउंट की कीमत कितनी है?', a: `हमारी जाँची गई फर्मों में सबसे कम ${inr(ten.priceInr)} (${rowFirmName(ten)})।` },
    ],
    links: [
      { href: STOCK_MARKET_PATH, label: 'English में पूरी गाइड पढ़ें' },
      { href: HINDI_PATHS[INSTANT_PATH], label: 'इंस्टेंट फंडिंग प्रॉप फर्म' },
      { href: HINDI_PATHS[UPI_PATH], label: 'UPI वाली प्रॉप फर्म' },
    ],
  });
}

// ---------------------------------------------------------------------------
// Instant funding
// ---------------------------------------------------------------------------
function instantPage(): GuidePage {
  const instantFirms = indianFirms.filter((f) => cheapestOf(f.id, undefined, 'instant'));
  const cheapest = instantFirms.map((f) => cheapestOf(f.id, undefined, 'instant')!).sort(byFee);
  const low = cheapest[0];
  const one = indianRows.find((r) => r.program.stepType === 'instant' && r.size.accountSize === lakh(1) && r.program.id !== 'fundedwealth-flash')!;
  const two = cheapestOf(one.program.firmId, lakh(1), '2step');
  return page(INSTANT_PATH, {
    label: 'इंस्टेंट फंडिंग प्रॉप फर्म',
    eyebrow: 'भारत · इंस्टेंट फंडिंग',
    title: 'भारत में इंस्टेंट फंडिंग प्रॉप फर्म 2026: फीस और नियम',
    description: `${instantFirms.length} भारतीय प्रॉप फर्मों की इंस्टेंट फंडिंग: ₹ में फीस, लॉस लिमिट और पेआउट से पहले की शर्तें। चैलेंज से तुलना के साथ।`,
    h1: 'भारत में इंस्टेंट फंडिंग प्रॉप फर्म',
    intro: [
      `इंस्टेंट फंडिंग में आप एक बार फीस देते हैं और चैलेंज पास किए बिना अकाउंट पाते हैं। हमने ${instantFirms.length} भारतीय फर्मों की जाँच की जो इसे रुपये में बेचती हैं। सबसे कम फीस ${rowFirmName(low)} की है: ${sizeHi(low)} अकाउंट ${inr(low.priceInr)} में।`,
      two
        ? `इस शॉर्टकट की कीमत है। ₹1 लाख का सबसे सस्ता इंस्टेंट अकाउंट ${rowFirmName(one)} का ${inr(one.priceInr)} में है, जबकि उसी फर्म का 2-स्टेप अकाउंट ${inr(two.priceInr)} में मिलता है।`
        : `₹1 लाख का सबसे सस्ता इंस्टेंट अकाउंट ${rowFirmName(one)} का ${inr(one.priceInr)} में है।`,
    ],
    sections: [
      {
        id: 'instant-fees',
        heading: 'अकाउंट साइज़ के हिसाब से इंस्टेंट फीस',
        table: {
          columns: ['फर्म', '₹1 लाख', '₹5 लाख', '₹10 लाख', 'लॉस लिमिट (कुल)'],
          rows: instantFirms.map((firm) => {
            const c = cheapestOf(firm.id, undefined, 'instant')!;
            return [firmCell(firm), sizeCell(cheapestOf(firm.id, lakh(1), 'instant')), sizeCell(cheapestOf(firm.id, lakh(5), 'instant')), sizeCell(cheapestOf(firm.id, lakh(10), 'instant')), cell(maxLossHi(c))];
          }),
          note: 'हर फर्म का सबसे सस्ता इंस्टेंट प्रोग्राम। FundedWealth Flash इसमें नहीं है, क्योंकि वह अकाउंट 24 घंटे में बंद हो जाता है। "ट्रेलिंग" का मतलब है कि मुनाफ़े के साथ लिमिट ऊपर खिसकती है।',
        },
      },
      {
        id: 'trade-offs',
        heading: 'इंस्टेंट फंडिंग की असली कीमत',
        items: [
          'कम लॉस लिमिट। ज़्यादातर इंस्टेंट अकाउंट कुल 5% या 6% नुकसान की इजाज़त देते हैं, जबकि कई 2-स्टेप अकाउंट 8% से 10%।',
          'ट्रेलिंग लिमिट। कई अकाउंट में मुनाफ़े के साथ लिमिट ऊपर जाती है, इसलिए मुनाफ़ा वापस गँवाने पर अकाउंट बंद हो सकता है।',
          'रोका गया मुनाफ़ा। कुछ फर्में पहले 3% मुनाफ़े को बफ़र के रूप में अकाउंट में रखती हैं।',
          'बेस्ट-डे नियम। एक बहुत अच्छा दिन पेआउट को तब तक रोक सकता है जब तक बाक़ी दिन बराबर न आ जाएँ।',
          'यह भी सिम्युलेटेड है। "फंडेड" पेआउट के समझौते का नाम है, ट्रेडिंग अकाउंट में असली पैसा नहीं।',
        ],
      },
      {
        id: 'who-for',
        heading: 'इंस्टेंट फंडिंग कब ठीक है',
        items: [
          'आपके नतीजे पहले से स्थिर हैं और रोज़ का उतार-चढ़ाव छोटा है।',
          'आप इतना छोटा ट्रेड करते हैं कि 3% की डेली लिमिट दूर रहती है।',
          'आपने उसी साइज़ के 2-स्टेप अकाउंट से कीमत मिला ली है और बचा हुआ समय उस अंतर के लायक है।',
          'वरना 2-स्टेप चैलेंज आम तौर पर कम पैसे में ज़्यादा जगह देता है।',
        ],
      },
    ],
    faqHeading: 'अक्सर पूछे जाने वाले सवाल',
    faq: [
      { q: 'भारत में कौन सी प्रॉप फर्म इंस्टेंट फंडिंग देती है?', a: `${joinHi(instantFirms.map((f) => f.name))}। ऊपर की तालिका में हर फर्म की फीस है।` },
      { q: 'सबसे सस्ता इंस्टेंट फंडिंग अकाउंट कौन सा है?', a: `${rowFirmName(low)} का ${sizeHi(low)} अकाउंट, ${inr(low.priceInr)} में।` },
      { q: 'क्या इंस्टेंट फंडिंग में पहले दिन पैसे निकाल सकते हैं?', a: 'आम तौर पर नहीं। ज़्यादातर फर्मों में पहला पेआउट 10 से 14 दिन बाद मिलता है, और कुछ पहले न्यूनतम मुनाफ़ा माँगती हैं।' },
      { q: 'क्या इंस्टेंट फंडिंग चैलेंज से बेहतर है?', a: 'ज़्यादातर लोगों के लिए नहीं। उसी साइज़ के लिए यह महँगी है और कम नुकसान की इजाज़त देती है। ' + NOT_ADVICE },
    ],
    links: [
      { href: INSTANT_PATH, label: 'English में पूरी गाइड पढ़ें' },
      { href: HINDI_PATHS[STOCK_MARKET_PATH], label: 'भारतीय शेयर बाज़ार की प्रॉप फर्म' },
      { href: HINDI_PATHS[CHEAPEST_PATH], label: 'सबसे सस्ती प्रॉप फर्म' },
    ],
  });
}

// ---------------------------------------------------------------------------
// Cheapest
// ---------------------------------------------------------------------------
function cheapestPage(): GuidePage {
  const all = toRows().filter((r) => r.program.availableInIndia === true && r.program.id !== 'fundedwealth-flash').sort(byFee);
  const perFirm = all.filter((row, i) => all.findIndex((r) => r.program.firmId === row.program.firmId) === i);
  const top = perFirm.slice(0, 12);
  const inrSizes = [lakh(1), lakh(5), lakh(10)];
  const cheapestInr = inrSizes.map((size) => all.find((r) => r.program.accountCurrency === 'INR' && r.size.accountSize === size)).filter((r): r is ChallengeRow => !!r);
  const low = all[0];
  return page(CHEAPEST_PATH, {
    label: 'सबसे सस्ती प्रॉप फर्म',
    eyebrow: 'फीस · ₹ में तुलना',
    title: 'सबसे सस्ती प्रॉप फर्म 2026: चैलेंज फीस ₹ में',
    description: `${perFirm.length} प्रॉप फर्मों की सबसे सस्ती चैलेंज फीस ₹ में, अकाउंट साइज़ और लॉस लिमिट के साथ। फर्म की अपनी वेबसाइट से जाँची गई।`,
    h1: 'सबसे सस्ती प्रॉप फर्म 2026, असली चैलेंज फीस के हिसाब से',
    intro: [
      `भारत के ट्रेडर्स के लिए उपलब्ध ${perFirm.length} फर्मों में सबसे सस्ता चैलेंज ${rowFirmName(low)} का है: ${sizeHi(low)} अकाउंट ${feeHi(low)} में।`,
      'सबसे कम फीस हमेशा सबसे अच्छा सौदा नहीं होती। छोटे अकाउंट और कड़ी लॉस लिमिट से फीस कम दिखती है। नीचे फीस के साथ नियम भी हैं। डॉलर वाली फीस हमारे रेफ़रेंस रेट से रुपये में बदली गई है।',
    ],
    sections: [
      {
        id: 'lowest',
        heading: 'हर फर्म का सबसे सस्ता चैलेंज',
        table: {
          columns: ['फर्म', 'अकाउंट', 'फीस', 'स्टेप', 'डेली लॉस', 'कुल लॉस'],
          rows: top.map((r) => [
            firmCell(firmById.get(r.program.firmId)!),
            cell(sizeHi(r)),
            cell(feeHi(r)),
            cell(STEP_LABELS[r.program.stepType]),
            cell(r.program.dailyLossPct === null ? 'कोई नहीं' : `${r.program.dailyLossPct}%`),
            cell(maxLossHi(r)),
          ]),
          note: 'सबसे कम फीस पहले, सेल और कूपन से पहले की लिस्ट कीमत।',
        },
      },
      {
        id: 'by-size',
        heading: 'रुपये वाले अकाउंट: साइज़ के हिसाब से सबसे कम फीस',
        table: {
          columns: ['अकाउंट', 'फर्म', 'फीस', 'स्टेप'],
          rows: cheapestInr.map((r) => [cell(sizeHi(r)), firmCell(firmById.get(r.program.firmId)!), cell(inr(r.priceInr)), cell(STEP_LABELS[r.program.stepType])]),
        },
      },
      {
        id: 'hidden',
        heading: 'फीस के अलावा क्या देखें',
        items: [
          'रीसेट या दोबारा कोशिश की कीमत। फेल होने पर कई बार पूरी फीस दोबारा देनी पड़ती है।',
          'फीस वापसी। कुछ फर्में पास होने के बाद किसी पेआउट के साथ फीस लौटाती हैं, कुछ नहीं।',
          'डॉलर वाली फीस पर बैंक का करेंसी चार्ज और विदेशी लेन-देन शुल्क।',
          'ऐड-ऑन। ऑप्शन सेलिंग, ज़्यादा प्रॉफ़िट स्प्लिट या ओवरनाइट होल्डिंग के लिए अलग शुल्क हो सकता है।',
        ],
      },
    ],
    faqHeading: 'अक्सर पूछे जाने वाले सवाल',
    faq: [
      { q: 'सबसे सस्ती प्रॉप फर्म कौन सी है?', a: `फीस के हिसाब से ${rowFirmName(low)}: ${sizeHi(low)} अकाउंट ${feeHi(low)} में। पर नियम भी देखें, सिर्फ़ कीमत नहीं।` },
      { q: 'क्या सस्ता चैलेंज पास करना मुश्किल होता है?', a: 'अक्सर हाँ। सस्ते प्रोग्राम में डेली और कुल लॉस लिमिट कम होती है, इसलिए गलती की जगह कम रहती है।' },
      { q: 'क्या प्रॉप फर्म फीस वापस करती है?', a: 'कुछ करती हैं, आम तौर पर पहले या तीसरे पेआउट के साथ। English गाइड में हर फर्म की शर्त है।' },
    ],
    links: [
      { href: CHEAPEST_PATH, label: 'English में पूरी गाइड पढ़ें' },
      { href: HINDI_PATHS[INDIA_PATH], label: 'भारत की बेस्ट प्रॉप फर्म' },
      { href: HINDI_PATHS[INSTANT_PATH], label: 'इंस्टेंट फंडिंग प्रॉप फर्म' },
    ],
  });
}

// ---------------------------------------------------------------------------
// Best prop firms in India
// ---------------------------------------------------------------------------
function indiaPage(): GuidePage {
  const rows = toRows().filter((r) => r.program.availableInIndia === true && r.program.id !== 'fundedwealth-flash').sort(byFee);
  const listed = firms
    .filter((f) => rows.some((r) => r.program.firmId === f.id) && getIndiaFacts(f.id))
    .sort((a, b) => byFee(cheapestOf(a.id, undefined, undefined, rows)!, cheapestOf(b.id, undefined, undefined, rows)!));
  const alert = listed.filter((f) => RBI_ALERT_LIST_FIRM_IDS.includes(f.id)).map((f) => f.name);
  const upi = listed.filter((f) => /UPI/.test(getIndiaFacts(f.id)!.payWith)).map((f) => f.name);
  const indian = listed.filter((f) => getIndianFirmProfile(f.id));
  return page(INDIA_PATH, {
    label: 'भारत की बेस्ट प्रॉप फर्म',
    eyebrow: 'भारत · तथ्यों पर तुलना',
    title: 'भारत की बेस्ट प्रॉप फर्म 2026: ₹ फीस और RBI स्टेटस',
    description: `भारत के ट्रेडर्स के लिए ${listed.length} प्रॉप फर्मों की तुलना: ₹ में सबसे कम फीस, RBI Alert List, UPI पेमेंट और भारतीय बाज़ार।`,
    h1: 'भारत की बेस्ट प्रॉप फर्म 2026, तथ्यों पर तुलना',
    intro: [
      `हमने ${listed.length} प्रॉप फर्मों की फीस और नियम उनकी अपनी वेबसाइट से साइज़-दर-साइज़ जाँचे हैं। इनमें ${indian.length} भारतीय बाज़ार (NIFTY, BANK NIFTY, शेयर) के लिए हैं और रुपये में फीस लेती हैं।`,
      `"बेस्ट" आपकी ज़रूरत पर निर्भर है, इसलिए हम कोई एक विजेता नहीं चुनते। तालिका में फीस, RBI Alert List और पेमेंट का तरीका है, ताकि आप ख़ुद तय कर सकें। ${NOT_ADVICE}`,
    ],
    sections: [
      {
        id: 'firms',
        heading: 'भारत के ट्रेडर्स के लिए प्रॉप फर्मों की तुलना',
        table: {
          columns: ['फर्म', 'बाज़ार', 'सबसे कम फीस', 'RBI Alert List में', 'फीस UPI से'],
          rows: listed.map((firm) => {
            const c = cheapestOf(firm.id, undefined, undefined, rows)!;
            return [
              firmCell(firm),
              cell(getIndianFirmProfile(firm.id) ? 'भारतीय बाज़ार' : 'फॉरेक्स और CFD'),
              { text: inr(c.priceInr), small: sizeHi(c) },
              cell(RBI_ALERT_LIST_FIRM_IDS.includes(firm.id) ? 'हाँ' : 'नाम नहीं'),
              cell(upiHi(getIndiaFacts(firm.id)!.payWith)),
            ];
          }),
          note: 'सबसे कम फीस पहले। डॉलर वाली फीस रुपये में बदली गई है। "नाम नहीं" का मतलब है कि फर्म RBI Alert List में नहीं दिखी; RBI कहता है कि यह सूची पूरी नहीं है।',
        },
      },
      {
        id: 'law',
        heading: 'क्या भारत में प्रॉप फर्म कानूनी हैं?',
        paragraphs: [
          'प्रॉप फर्म चैलेंज के लिए हमें कोई भारतीय लाइसेंस नहीं मिला। नियामकों ने क्या कहा है, यह इस पर निर्भर है कि आप क्या ट्रेड करते हैं।',
          `फॉरेक्स: RBI के अनुसार निवासी केवल अधिकृत व्यक्तियों के साथ, अधिकृत प्लेटफ़ॉर्म पर फॉरेक्स ट्रेड कर सकते हैं। नियम तोड़ने पर FEMA के तहत जुर्माना हो सकता है।${alert.length ? ` ${joinHi(alert)} RBI Alert List में हैं।` : ''}`,
          `भारतीय शेयर और इंडेक्स: ${SEBI_HI}`,
          NOT_ADVICE + ' अपने मामले के लिए वकील या चार्टर्ड अकाउंटेंट से पूछें।',
        ],
        sources: [{ label: 'RBI Alert List', href: RBI_ALERT_URL }, SEBI_SOURCE],
      },
      {
        id: 'checklist',
        heading: 'किसी भी प्रॉप फर्म को पैसे देने से पहले',
        items: [
          'फर्म का पंजीकृत कंपनी नाम और GST इनवॉइस माँगें।',
          'RBI Alert List में फर्म का नाम खोजें।',
          'डेली और कुल लॉस लिमिट को रुपये में निकालें।',
          'पेआउट की शर्तें और KYC पहले पढ़ें।',
          'सबसे छोटे अकाउंट से शुरू करें और पहला पेआउट बैंक में आने दें।',
        ],
      },
    ],
    faqHeading: 'अक्सर पूछे जाने वाले सवाल',
    faq: [
      { q: 'भारत में सबसे अच्छी प्रॉप फर्म कौन सी है?', a: 'कोई एक नहीं। NIFTY या शेयर ट्रेड करते हैं तो भारतीय बाज़ार वाली फर्म देखें; फीस, लॉस लिमिट और पेआउट की शर्तें मिलाएँ।' },
      { q: 'कौन सी प्रॉप फर्म UPI लेती है?', a: `${joinHi(upi)}।` },
      { q: 'क्या FTMO भारत में कानूनी है?', a: `FTMO का नाम RBI Alert List में है। RBI के अनुसार निवासी केवल अधिकृत प्लेटफ़ॉर्म पर फॉरेक्स ट्रेड कर सकते हैं। ${NOT_ADVICE}` },
    ],
    links: [
      { href: INDIA_PATH, label: 'English में पूरी गाइड पढ़ें' },
      { href: HINDI_PATHS[CHEAPEST_PATH], label: 'सबसे सस्ती प्रॉप फर्म' },
      { href: HINDI_PATHS[STOCK_MARKET_PATH], label: 'भारतीय शेयर बाज़ार की प्रॉप फर्म' },
    ],
  });
}

export const hindiPages: GuidePage[] = [indiaPage(), cheapestPage(), upiPage(), stockPage(), instantPage()];

export function getHindiPage(path: string): GuidePage | undefined {
  return hindiPages.find((p) => p.path === path);
}

/** hreflang alternates for an English or Hindi path, or [] when the page has no translation. */
export function hreflangLinks(path: string): Array<{ hreflang: string; href: string }> {
  const hi = HINDI_PATHS[path] ? path : Object.keys(HINDI_PATHS).find((en) => HINDI_PATHS[en] === path);
  if (!hi) return [];
  return [
    { hreflang: 'en-IN', href: hi },
    { hreflang: 'hi-IN', href: HINDI_PATHS[hi] },
    { hreflang: 'x-default', href: hi },
  ];
}
