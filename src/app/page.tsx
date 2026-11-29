export default function Home() {
  return (
    <>
      <h1>Payroll with one flat price</h1>
      <p>
        White Oak charges one monthly price that steps up for every 5 people you pay. No base fee, no per-employee fee,
        no year-end fees.
      </p>
      <p>
        Before you approve a pay run, you see exactly what you owe in your own taxes: Social Security, Medicare, FUTA, and
        state unemployment.
      </p>
      <p>
        <a href="/signup">Set up your company</a> · <a href="/pricing">See your price</a> · <a href="/preview">See a sample pay run</a>
      </p>
      <div className="card">
        <p><b>Is your payroll putting you at risk of penalties?</b></p>
        <p>
          Take the free Payroll Readiness Scorecard: 12 yes-or-no questions, about two minutes. You get a score out of
          100, the penalties you are most exposed to, and the rules for your state.
        </p>
        <p><a href="/scorecard" className="button">Get my score</a></p>
      </div>
      <p className="small muted">
        Outside Connecticut, Massachusetts, Oregon and New York? <a href="/waitlist">Join the waitlist for your state</a>.
        Bookkeeper or accountant? <a href="/partners">Run all your clients for $200 a month</a>.
      </p>
    </>
  );
}
