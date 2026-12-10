import type { ExtractedLiteratureEstimate } from "@/lib/mcp/openalex";

function kindLabel(item: ExtractedLiteratureEstimate): string {
  if (item.numericKind === "effect_size" && item.pointEstimate !== undefined) {
    return "Effect-size estimate";
  }
  return "Citation";
}

export function LiteraturePanel({
  items,
  emptyMessage = "No OpenAlex studies are attached yet.",
}: {
  items: ExtractedLiteratureEstimate[];
  emptyMessage?: string;
}) {
  return (
    <section className="literature-panel" aria-labelledby="literature-panel-heading">
      <header className="literature-panel-head">
        <p className="kicker">Literature</p>
        <h2 id="literature-panel-heading" className="literature-panel-title">
          Cited studies
        </h2>
        <p className="literature-panel-lede">
          Effect-size estimates are labeled only when the abstract reports an
          elasticity, coefficient, or percentage-point effect. Counts and shares
          are not labeled as estimates.
        </p>
      </header>

      {items.length === 0 ? (
        <p className="empty-state">{emptyMessage}</p>
      ) : (
        <ul className="literature-list">
          {items.map((item) => {
            const isEstimate =
              item.numericKind === "effect_size" &&
              item.pointEstimate !== undefined;
            return (
              <li key={item.workId} className="literature-item">
                <div className="literature-item-meta">
                  <span
                    className={`literature-kind ${isEstimate ? "is-estimate" : "is-citation"}`}
                  >
                    {kindLabel(item)}
                  </span>
                  {item.year ? <span>{item.year}</span> : null}
                  {item.source ? <span>{item.source}</span> : null}
                </div>
                <h3 className="literature-item-title">
                  {item.url ? (
                    <a href={item.url} target="_blank" rel="noreferrer">
                      {item.title}
                    </a>
                  ) : (
                    item.title
                  )}
                </h3>
                {isEstimate ? (
                  <p className="literature-item-stat">
                    {item.pointEstimate}
                    {item.unitsOrMetric ? ` ${item.unitsOrMetric}` : ""}
                    {item.method ? ` · ${item.method}` : ""}
                    {item.standardError !== undefined
                      ? ` · SE ${item.standardError}`
                      : ""}
                  </p>
                ) : null}
                {item.quoteSpan ? (
                  <blockquote className="literature-quote">
                    {item.quoteSpan}
                  </blockquote>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
