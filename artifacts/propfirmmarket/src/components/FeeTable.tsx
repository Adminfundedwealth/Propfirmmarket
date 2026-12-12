import { Link } from 'wouter';
import { CHEAPEST_COLUMNS, rowFirm, type CheapestSection } from '@/lib/cheapestPage';
import { formatVerified } from '@/lib/challengeData';
import { isOwnFirm } from '@/lib/firmContent';
import { getFirmPath } from '@/lib/firmService';

/** A heading, intro and fee table for verified challenge rows. */
export function FeeTable({ section }: { section: CheapestSection }) {
  return (
    <section className="pf-size-section" id={section.id} aria-labelledby={`${section.id}-heading`}>
      <h2 id={`${section.id}-heading`}>{section.heading}</h2>
      <p>{section.intro}</p>
      <div className="pf-table-scroll" tabIndex={0} role="region" aria-label={section.heading}>
        <table className="pf-rate-table pf-size-table">
          <thead>
            <tr>
              <th scope="col">Firm / program</th>
              {CHEAPEST_COLUMNS.map((c) => <th scope="col" key={c.label}>{c.label}</th>)}
              <th scope="col">Checked</th>
            </tr>
          </thead>
          <tbody>
            {section.rows.map((row) => {
              const firm = rowFirm(row);
              return (
                <tr key={row.key}>
                  <th scope="row">
                    {firm && <Link href={getFirmPath(firm)}>{firm.name}</Link>}
                    {firm && isOwnFirm(firm) && <small> Our firm</small>}
                    <span className="pf-size-program">{row.program.program}</span>
                  </th>
                  {CHEAPEST_COLUMNS.map((c) => <td key={c.label}>{c.get(row)}</td>)}
                  <td><a href={row.program.sourceUrl} target="_blank" rel="nofollow noopener noreferrer">{formatVerified(row.program.verifiedAt)}</a></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
