import { useMemo, useState } from 'react'
import { directory } from './lib/loadCompanies'
import { formatCapital, formatDate } from './lib/companies'

const EXAMPLES = [
  { label: 'Arrohan Agro', hint: 'Misspelled name' },
  { label: 'Everline Foods', hint: 'Former name' },
  { label: 'Aarohan Electricals', hint: 'Shared name', mono: false },
  { label: 'U91543WB1991PTC100411', hint: 'CIN', mono: true },
]

const STATUS_STYLES = {
  Active: 'bg-emerald-50 text-emerald-800 ring-emerald-600/20',
  Amalgamated: 'bg-blue-50 text-blue-800 ring-blue-600/20',
  'Strike Off': 'bg-red-50 text-red-800 ring-red-600/20',
  'Under Liquidation': 'bg-amber-50 text-amber-900 ring-amber-600/25',
}

function StatusBadge({ status }) {
  const tone = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 ring-slate-300'
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${tone}`}
    >
      {status}
    </span>
  )
}

function CompanyCard({ company, matchedOn }) {
  const showFormer = matchedOn === 'old' && company.old_name
  return (
    <article className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <h2 className="min-w-0 flex-1 break-words text-base font-semibold leading-snug text-[#0F172A]">
          {company.name}
        </h2>
        <StatusBadge status={company.status} />
      </div>

      {showFormer && (
        <p className="mt-2 max-w-full break-words rounded-md bg-slate-50 px-2 py-1 text-xs text-slate-600 ring-1 ring-inset ring-[#E2E8F0]">
          Formerly: {company.old_name}
        </p>
      )}

      <p className="mt-3 break-all font-mono text-[13px] leading-5 text-slate-700">{company.company_number}</p>

      <dl className="mt-3 flex min-w-0 flex-col gap-1.5 text-sm text-slate-600 sm:flex-row sm:flex-wrap sm:gap-x-5 sm:gap-y-1">
        <div className="min-w-0">
          <dt className="sr-only">State</dt>
          <dd className="break-words">
            <span className="text-slate-500">State </span>
            <span className="font-medium text-[#0F172A]">{company.state}</span>
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="sr-only">Incorporated</dt>
          <dd>
            <span className="text-slate-500">Incorporated </span>
            <span className="font-medium text-[#0F172A]">{formatDate(company.incorporated)}</span>
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="sr-only">Paid-up capital</dt>
          <dd>
            <span className="text-slate-500">Paid-up capital </span>
            <span className="font-medium text-[#0F172A]">{formatCapital(company.paid_up_capital_inr)}</span>
          </dd>
        </div>
      </dl>
    </article>
  )
}

function ActiveFilters({ query, state, status }) {
  const items = []
  if (query.trim()) items.push(['Search', query.trim()])
  if (state !== 'All') items.push(['State', state])
  if (status !== 'All') items.push(['Status', status])
  if (!items.length) return null

  return (
    <dl className="min-w-0 space-y-2 rounded-lg border border-[#E2E8F0] bg-white p-3 text-sm">
      {items.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
          <dd className="max-h-24 overflow-y-auto break-all text-[#0F172A]">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export default function App() {
  const { companies, states, statuses, search, error } = directory
  const [query, setQuery] = useState('')
  const [state, setState] = useState('All')
  const [status, setStatus] = useState('All')

  const outcome = useMemo(() => search(query, { state, status }), [search, query, state, status])

  function clearFilters() {
    setQuery('')
    setState('All')
    setStatus('All')
  }

  const filtersActive = state !== 'All' || status !== 'All'
  const countLabel =
    outcome.results.length === 1 ? '1 company' : `${outcome.results.length} companies`

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F8FAFC] text-[#0F172A]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex w-full max-w-3xl min-w-0 items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.16em] text-slate-500">FILESURE</p>
            <p className="truncate text-sm font-medium text-[#0F172A]">Company Search</p>
          </div>
          <p className="shrink-0 text-right text-xs text-slate-500">{companies.length} indexed</p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl min-w-0 px-4 py-8 sm:px-6 sm:py-12">
        <div className="min-w-0 max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Company Search</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-[15px]">
            Look up an Indian company by its current name, a former name, or its CIN. Spelling
            variations such as Pvt and Ltd still match.
          </p>
        </div>

        {error && (
          <p className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
            {error}
          </p>
        )}

        <form className="mt-6 min-w-0" role="search" onSubmit={(event) => event.preventDefault()}>
          <label htmlFor="company-search" className="text-sm font-medium text-[#0F172A]">
            Search
          </label>
          <div className="relative mt-1.5 min-w-0">
            <input
              id="company-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Company name, former name, or CIN"
              autoComplete="off"
              autoCorrect="off"
              spellCheck="false"
              className="h-12 w-full min-w-0 rounded-lg border border-[#E2E8F0] bg-white px-3 pr-16 text-base text-[#0F172A] outline-none ring-slate-400 placeholder:text-slate-400 focus:ring-2"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-[#0F172A]"
              >
                Clear
              </button>
            )}
          </div>

          <div className="mt-4 flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0 sm:w-56">
              <label htmlFor="state-filter" className="text-sm font-medium text-[#0F172A]">
                State
              </label>
              <select
                id="state-filter"
                value={state}
                onChange={(event) => setState(event.target.value)}
                className="mt-1.5 h-10 w-full min-w-0 rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A] outline-none focus:ring-2 focus:ring-slate-400"
              >
                <option value="All">All states</option>
                {states.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-0 flex-1">
              <p id="status-filter-label" className="text-sm font-medium text-[#0F172A]">
                Status
              </p>
              <div
                role="group"
                aria-labelledby="status-filter-label"
                className="mt-1.5 flex flex-wrap gap-2"
              >
                <StatusPill active={status === 'All'} onClick={() => setStatus('All')}>
                  All
                </StatusPill>
                {statuses.map((name) => (
                  <StatusPill key={name} active={status === name} onClick={() => setStatus(name)}>
                    {name}
                  </StatusPill>
                ))}
              </div>
            </div>
          </div>
        </form>

        <section className="mt-8 min-w-0" aria-live="polite">
          {outcome.mode === 'empty' && (
            <EmptyState count={companies.length} onPick={setQuery} />
          )}

          {outcome.mode === 'short' && (
            <p className="text-sm text-slate-600">Type at least 2 characters to search.</p>
          )}

          {outcome.mode === 'browse' && (
            <p className="text-sm text-slate-600">
              {countLabel}
              {state !== 'All' ? ` in ${state}` : ''}
              {status !== 'All' ? ` · ${status}` : ''}
            </p>
          )}

          {outcome.mode === 'results' && (
            <p className="text-sm text-slate-600">
              {countLabel}
              {filtersActive ? ' match these filters' : ''}
              {state !== 'All' ? ` · ${state}` : ''}
              {status !== 'All' ? ` · ${status}` : ''}
            </p>
          )}

          {outcome.mode === 'none' && (
            <NoResults query={query} state={state} status={status} onClear={clearFilters} />
          )}

          {(outcome.mode === 'results' || outcome.mode === 'browse') && (
            <ul className="mt-4 min-w-0 space-y-3">
              {outcome.results.map(({ company, matchedOn }) => (
                <li key={company.index} className="min-w-0">
                  <CompanyCard company={company} matchedOn={matchedOn} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}

function StatusPill({ active, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`max-w-full rounded-full border px-3 py-1.5 text-left text-sm break-words ${
        active
          ? 'border-[#0F172A] bg-[#0F172A] text-white'
          : 'border-[#E2E8F0] bg-white text-slate-700 hover:border-slate-300'
      }`}
    >
      {children}
    </button>
  )
}

function EmptyState({ count, onPick }) {
  return (
    <div className="min-w-0 rounded-xl border border-dashed border-[#E2E8F0] bg-white px-4 py-6 sm:px-6">
      <p className="text-base font-medium text-[#0F172A]">{count} Indian companies indexed</p>
      <p className="mt-1 text-sm text-slate-600">Try a name, a former name, or a CIN.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {EXAMPLES.map((example) => (
          <button
            key={example.label}
            type="button"
            onClick={() => onPick(example.label)}
            className="max-w-full min-w-0 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-left hover:border-slate-300"
          >
            <span className="block text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
              {example.hint}
            </span>
            <span
              className={`mt-0.5 block break-all text-sm font-medium text-[#0F172A] ${
                example.mono ? 'font-mono text-[13px]' : ''
              }`}
            >
              {example.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

function NoResults({ query, state, status, onClear }) {
  return (
    <div className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white px-4 py-6 sm:px-6">
      <h2 className="text-base font-semibold text-[#0F172A]">No companies matched</h2>
      <p className="mt-2 max-h-32 overflow-y-auto text-sm break-all text-slate-600">
        {query.trim()
          ? `Nothing matched “${query.trim()}”.`
          : 'Nothing matched the filters you selected.'}
      </p>
      <div className="mt-4">
        <ActiveFilters query={query} state={state} status={status} />
      </div>
      <button
        type="button"
        onClick={onClear}
        className="mt-4 rounded-lg bg-[#0F172A] px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
      >
        Clear filters
      </button>
      <div className="mt-5">
        <p className="text-sm font-medium text-[#0F172A]">What to try next</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-600">
          <li>Check the spelling, or search the company’s former name.</li>
          <li>Clear the state or status filter, then search again.</li>
          <li>Search by CIN if you have the company number.</li>
        </ul>
      </div>
    </div>
  )
}
