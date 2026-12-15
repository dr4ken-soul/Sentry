import type { EvaluationResult } from "~/lib/types";

export function Verdict({ result }: { result: EvaluationResult }) {
  const cls =
    result.verdict === "ALLOW"
      ? "allow"
      : result.verdict === "HOLD"
        ? "hold"
        : "block";
  const cue =
    result.verdict === "ALLOW"
      ? "cue-allow"
      : result.verdict === "HOLD"
        ? "cue-hold"
        : "cue-block";

  return (
    <section className="panel" aria-labelledby="verdict-title">
      <span className={`status ${cls}`}>
        <span className={`verdict-cue ${cue}`} aria-hidden="true" />
        {result.verdict}
      </span>
      <h2 id="verdict-title">Decision outcome</h2>
      <p>
        {result.verdict === "ALLOW"
          ? "Every enabled check passed."
          : result.verdict === "HOLD"
            ? "One or more checks need operator attention."
            : "One or more enabled checks failed."}
      </p>
    </section>
  );
}

export function CheckTable({ result }: { result: EvaluationResult }) {
  return (
    <table className="checks">
      <thead>
        <tr>
          <th>Rule</th>
          <th>Outcome</th>
          <th>Reason</th>
        </tr>
      </thead>
      <tbody>
        {result.checks.map((c) => (
          <tr key={c.checkId}>
            <td className="mono">{c.checkId}</td>
            <td>
              <span
                className={`status ${
                  c.outcome === "fail"
                    ? "block"
                    : c.outcome === "pass"
                      ? "allow"
                      : "hold"
                }`}
              >
                {c.outcome}
              </span>
            </td>
            <td>{c.reason}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
