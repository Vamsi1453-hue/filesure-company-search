import { useMemo, useState } from 'react'
import { directory } from './loadCompanies.js'
import { formatCapital, formatDate } from './companies.js'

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

  <p className="mt-3 break-all font-mono text-[13px] leading-5 text-slate-700">
    {company.company_number}
