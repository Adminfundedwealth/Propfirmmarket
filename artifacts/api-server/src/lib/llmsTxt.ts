/**
 * /llms.txt (https://llmstxt.org): a short Markdown guide to the site for AI assistants.
 * Built from the same records as the pages, so its numbers match them.
 */
import { firms } from "../../../propfirmmarket/src/data/firms";
import { getFirmPath } from "../../../propfirmmarket/src/lib/firmService";
import { formatVerified, toRows } from "../../../propfirmmarket/src/lib/challengeData";
import { CHEAPEST_DESCRIPTION, CHEAPEST_PATH, CHEAPEST_TITLE, feeText } from "../../../propfirmmarket/src/lib/cheapestPage";
import { INDIA_DESCRIPTION, INDIA_PATH, INDIA_TITLE } from "../../../propfirmmarket/src/lib/indiaPage";
import { guidePages } from "../../../propfirmmarket/src/lib/guidePages";
import { hindiPages } from "../../../propfirmmarket/src/lib/hindiPages";
import { toolPages } from "../../../propfirmmarket/src/lib/toolPages";
import { blogGuides } from "../../../propfirmmarket/src/lib/blogGuides";
import { buildFeesReport, REPORT_CSV_PATH } from "../../../propfirmmarket/src/lib/feesReport";
import { getSiteFacts, siteSummary } from "../../../propfirmmarket/src/lib/siteFacts";

const SITE = "https://propfirmmarket.in";
const item = (path: string, title: string, note: string) => `- [${title}](${SITE}${path}): ${note}`;

export function renderLlmsTxt(): string {
  const facts = getSiteFacts();
  const rows = toRows().sort((a, b) => a.priceInr - b.priceInr);
  const reviewed = firms
    .filter((f) => rows.some((r) => r.program.firmId === f.id))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((f) => {
      const own = rows.filter((r) => r.program.firmId === f.id);
      const checked = formatVerified(own.map((r) => r.program.verifiedAt).sort().at(-1)!);
      const warning = facts.rbiFirms.includes(f.name) ? " Named on the RBI Alert List." : "";
      return item(getFirmPath(f), `${f.name} review`, `fees from ${feeText(own[0])}, ${own.length} account sizes, checked ${checked}.${warning}`);
    });

  return [
    "# PropFirmMarket",
    "",
    `> Compares prop trading firms for traders in India, with fees in rupees. ${siteSummary(facts)}`,
    "",
    `- Fees are list prices before discount codes. Firms change prices and rules often, so each figure carries the date it was checked.`,
    `- ${facts.rbiFirms.join(" and ")} are named on the Reserve Bank of India's Alert List of unauthorised forex platforms. Pages about them say so.`,
    "- FundedWealth is a promoted listing: it is shown first and labelled \"Promoted\".",
    "- The site is for information only. It is not investment, tax or legal advice.",
    "",
    "## Comparisons",
    item(INDIA_PATH, INDIA_TITLE, INDIA_DESCRIPTION),
    item(CHEAPEST_PATH, CHEAPEST_TITLE, CHEAPEST_DESCRIPTION),
    item("/challenges", "Prop firm challenges compared", `${facts.sizeCount} account sizes from ${facts.firmCount} firms, with profit targets, loss limits and fees.`),
    ...guidePages.filter((p) => !p.path.startsWith("/compare/")).map((p) => item(p.path, p.title, p.description)),
    "",
    "## Data",
    (() => { const r = buildFeesReport(); return item(r.path, r.title, r.description); })(),
    item(REPORT_CSV_PATH, "Prop firm fees in India (CSV)", "Every checked account: firm, fee, account size, loss limits, split, source URL and date checked."),
    "",
    "## Free tools",
    ...toolPages.map((p) => item(p.path, p.title, p.description)),
    "",
    "## Firm reviews checked account by account",
    ...reviewed,
    "",
    "## Guides",
    ...blogGuides.map((g) => item(g.path, g.title, g.description)),
    "",
    "## हिंदी (Hindi)",
    ...hindiPages.map((p) => item(p.path, p.title, p.description)),
    "",
    "## Optional",
    ...guidePages.filter((p) => p.path.startsWith("/compare/")).map((p) => item(p.path, p.title, p.description)),
    item("/firms", "Prop firm directory", `${firms.length} listed firms. Only ${facts.firmCount} have been checked account by account.`),
    item("/about", "About PropFirmMarket", "How the data is checked, and how the site is funded."),
    item("/reviews", "Reviews and trust policy", "How reviews and sponsored placements are handled."),
    "",
  ].join("\n");
}
