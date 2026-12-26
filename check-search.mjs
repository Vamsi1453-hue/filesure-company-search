import fs from 'node:fs'
import Papa from 'papaparse'
import { createSearcher, formatCapital, formatDate, listStates, listStatuses, normalize, prepareCompanies } from '../src/lib/companies.js'

const csv = fs.readFileSync(new URL('../companies.csv', import.meta.url), 'utf8')
const rows = Papa.parse(csv, { header: true, skipEmptyLines: 'greedy' }).data
const companies = prepareCompanies(rows)
const search = createSearcher(companies)

function show(label, query, filters) {
  const outcome = search(query, filters)
  console.log('\n==', label, outcome.mode, outcome.results.length)
  for (const hit of outcome.results.slice(0, 8)) {
    const c = hit.company
    console.log(
      `${hit.matchedOn || '-'} | ${c.name} | ${c.old_name || '-'} | ${c.status} | ${c.state} | ${c.company_number} | ${formatDate(c.incorporated)} | ${formatCapital(c.paid_up_capital_inr)}`,
    )
  }
}

console.log('count', companies.length)
console.log('states', listStates(companies))
console.log('statuses', listStatuses(companies))
console.log('norm', normalize('Everline Foods Pvt. Ltd.'), normalize('Quillon Agro India (Pvt) Ltd'))
show('typo', 'Arrohan Agro')
show('former', 'Everline Foods')
show('former full', 'Everline Foods Pvt Ltd')
show('dup', 'Aarohan Electricals')
show('cin', 'U91543WB1991PTC100411')
show('cin prefix', 'U91543WB1991')
show('pvt', 'Quillon Agro India Pvt Ltd')
show('none', 'zzzz-not-a-company')
show('filter', 'Aarohan Electricals', { state: 'Gujarat', status: 'Active' })
show('filter miss', 'Aarohan Electricals', { state: 'Kerala', status: 'Active' })
show('former typo', 'Everlne Foods')
show('cin typo', 'U91543WB1991PTC100412')
show('browse', '', { state: 'Delhi', status: 'All' })
