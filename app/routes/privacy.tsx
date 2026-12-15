export default function Privacy() {
  return <div className="container">
    <div className="page-head">
      <span className="tag">UNPUBLISHED WORKING DRAFT</span>
      <h1>Privacy notice working draft</h1>
      <p>This is an unpublished working draft, not a published privacy notice. It must not be treated as the operator’s final notice.</p>
    </div>
    <section className="panel">
      <h2>Publication gate</h2>
      <p>Publication is blocked until the operator supplies and verifies the legal name, address, privacy contact, processors, transfer locations, and effective date.</p>
      <h2>Draft data boundary</h2>
      <p>Anonymous sample input is sent to the Sentry server for deterministic assessment and may remain in the current browser session, but is not saved to account history or sent to Centaur, Gemini, or another external AI provider in sample mode.</p>
      <p>Account and integration features require Google OAuth and an account-specific agent credential. Source text is never retained as durable evidence.</p>
    </section>
  </div>;
}
