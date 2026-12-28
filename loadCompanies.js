import Papa from 'papaparse'
import csvText from './companies.csv?raw'
import {
  createSearcher,
  listStates,
  listStatuses,
  prepareCompanies,
} from './companies.js'

function readCompanies() {
  const parsed = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
  })

  const companies = prepareCompanies(parsed.data)

  return {
    companies,
    states: listStates(companies),
    statuses: listStatuses(companies),
    search: createSearcher(companies),
    error: companies.length
      ? null
      : 'companies.csv did not contain any company rows.',
  }
}

export const directory = readCompanies()
