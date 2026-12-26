import Fuse from 'fuse.js'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const RANK = {
  number: { exact: 0, prefix: 1, contains: 2, fuzzy: 30 },
  name: { exact: 10, prefix: 11, contains: 12, fuzzy: 31 },
  old: { exact: 20, prefix: 21, contains: 22, fuzzy: 32 },
}

const GENERIC_TOKENS = new Set(['private', 'limited', 'india', 'company', 'co'])

const STATUS_ORDER = ['Active', 'Amalgamated', 'Strike Off', 'Under Liquidation']

/**
 * Lowercase, equate pvt/ltd with private/limited, drop parentheses and
 * punctuation, and collapse whitespace so "Pvt. Ltd." matches "Private Limited".
 */
export function normalize(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[()[\]{}.,/\\'"“”‘’:_+*&|!?-]/g, ' ')
    .replace(/\bpvt\b/g, 'private')
    .replace(/\bltd\b/g, 'limited')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Drop legal filler so fuzzy matching keys off the distinctive words. */
export function distinctive(value) {
  return normalize(value)
    .split(' ')
    .filter((token) => token && !GENERIC_TOKENS.has(token))
    .join(' ')
}

export function prepareCompanies(rows) {
  return rows
    .filter((row) => row && String(row.company_number || '').trim() && String(row.name || '').trim())
    .map((row, index) => {
      const oldName = String(row.old_name || '').trim()
      return {
        index,
        company_number: String(row.company_number).trim(),
        name: String(row.name).trim(),
        old_name: oldName,
        state: String(row.state || '').trim(),
        incorporated: String(row.incorporated || '').trim(),
        status: String(row.status || '').trim(),
        paid_up_capital_inr: Number(row.paid_up_capital_inr),
        normNumber: normalize(row.company_number),
        normName: normalize(row.name),
        normOld: normalize(oldName),
        nameKey: distinctive(row.name),
        oldKey: distinctive(oldName),
      }
    })
}

export function listStates(companies) {
  return [...new Set(companies.map((company) => company.state).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'en'),
  )
}

export function listStatuses(companies) {
  const present = new Set(companies.map((company) => company.status))
  const known = STATUS_ORDER.filter((status) => present.has(status))
  const extra = [...present].filter((status) => status && !STATUS_ORDER.includes(status)).sort()
  return [...known, ...extra]
}

export function formatDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '')
  if (!match) return iso || '—'
  const month = MONTHS[Number(match[2]) - 1]
  if (!month) return iso
  return `${match[3]} ${month} ${match[1]}`
}

export function formatCapital(amount) {
  const value = Number(amount)
  if (!Number.isFinite(value)) return '—'
  const crore = 10000000
  const lakh = 100000
  if (value >= crore) return `₹${(value / crore).toFixed(2)} Cr`
  if (value >= lakh) return `₹${(value / lakh).toFixed(1)} L`
  return `₹${value.toLocaleString('en-IN')}`
}

function structural(query, value, { minPrefix, minContains }) {
  if (!query || !value) return null
  if (value === query) return 'exact'
  // "pvt ltd" alone is true of almost every company, so it is not a useful match.
  if (!distinctive(query)) return null
  if (query.length >= minPrefix && value.startsWith(query)) return 'prefix'
  if (query.length >= minContains && value.includes(query)) return 'contains'

  const queryTokens = distinctive(query).split(' ').filter(Boolean)
  if (queryTokens.length < 2) return null
  const valueTokens = value.split(' ')
  const tokensMatch = queryTokens.every(
    (token) => token.length >= 2 && valueTokens.some((part) => part.startsWith(token)),
  )
  return tokensMatch ? 'prefix' : null
}

function allowsCinFuzzy(query) {
  return query.length >= 6 && /\d/.test(query)
}

function editDistance(left, right) {
  if (left === right) return 0
  const aLen = left.length
  const bLen = right.length
  if (Math.abs(aLen - bLen) > 3) return 4
  const row = new Array(bLen + 1)
  for (let col = 0; col <= bLen; col += 1) row[col] = col
  for (let i = 1; i <= aLen; i += 1) {
    let previous = i - 1
    row[0] = i
    for (let col = 1; col <= bLen; col += 1) {
      const current = row[col]
      const cost = left[i - 1] === right[col - 1] ? 0 : 1
      row[col] = Math.min(previous + cost, row[col] + 1, row[col - 1] + 1)
      previous = current
    }
  }
  return row[bLen]
}

function tokenLimit(token) {
  if (token.length <= 4) return 1
  if (token.length <= 8) return 2
  return 3
}

/** Every distinctive query word must sit close to some word in the field. */
function tokensClose(query, value) {
  const queryTokens = distinctive(query).split(' ').filter((token) => token.length >= 2)
  const valueTokens = distinctive(value).split(' ').filter(Boolean)
  if (!queryTokens.length || !valueTokens.length) return false
  return queryTokens.every((token) =>
    valueTokens.some((part) => {
      if (part.startsWith(token) || token.startsWith(part)) return true
      return editDistance(token, part) <= tokenLimit(token)
    }),
  )
}

function byName(a, b) {
  return a.name.localeCompare(b.name, 'en') || a.company_number.localeCompare(b.company_number)
}

function fuseIndex(list, key, threshold) {
  return new Fuse(list, {
    keys: [key],
    includeScore: true,
    ignoreLocation: true,
    threshold,
    distance: 120,
    minMatchCharLength: 3,
  })
}

export function createSearcher(companies) {
  const nameFuse = fuseIndex(companies, 'nameKey', 0.4)
  const oldFuse = fuseIndex(companies, 'oldKey', 0.4)
  const cinFuse = fuseIndex(companies, 'normNumber', 0.28)

  return function search(rawQuery, filters = {}) {
    const query = normalize(rawQuery)
    const state = filters.state || 'All'
    const status = filters.status || 'All'
    const pool = companies.filter(
      (company) =>
        (state === 'All' || company.state === state) &&
        (status === 'All' || company.status === status),
    )

    if (!query) {
      if (state === 'All' && status === 'All') {
        return { mode: 'empty', results: [] }
      }
      return {
        mode: 'browse',
        results: [...pool]
          .sort(byName)
          .map((company) => ({ company, matchedOn: null })),
      }
    }

    if (query.length < 2) {
      return { mode: 'short', results: [] }
    }

    const allowed = new Set(pool.map((company) => company.index))
    const nameScores = new Map()
    const oldScores = new Map()
    const cinScores = new Map()

    const fuzzyQuery = distinctive(query)
    if (fuzzyQuery.length >= 3) {
      for (const hit of nameFuse.search(fuzzyQuery)) {
        if (allowed.has(hit.item.index) && hit.item.nameKey) nameScores.set(hit.item.index, hit.score ?? 1)
      }
      for (const hit of oldFuse.search(fuzzyQuery)) {
        if (allowed.has(hit.item.index) && hit.item.oldKey) {
          oldScores.set(hit.item.index, hit.score ?? 1)
        }
      }
      if (allowsCinFuzzy(query)) {
        for (const hit of cinFuse.search(query)) {
          if (allowed.has(hit.item.index)) cinScores.set(hit.item.index, hit.score ?? 1)
        }
      }
    }

    const hits = []
    for (const company of pool) {
      const fields = []
      const consider = (field, kind, score = 0) => {
        if (!kind) return
        fields.push({ field, kind, rank: RANK[field][kind], score })
      }

      consider('number', structural(query, company.normNumber, { minPrefix: 3, minContains: 6 }))
      consider('name', structural(query, company.normName, { minPrefix: 2, minContains: 3 }))
      consider(
        'old',
        company.normOld ? structural(query, company.normOld, { minPrefix: 2, minContains: 3 }) : null,
      )

      if (!fields.some((field) => field.field === 'number') && cinScores.has(company.index)) {
        consider('number', 'fuzzy', cinScores.get(company.index))
      }
      if (
        !fields.some((field) => field.field === 'name') &&
        nameScores.has(company.index) &&
        tokensClose(query, company.nameKey)
      ) {
        consider('name', 'fuzzy', nameScores.get(company.index))
      }
      if (
        !fields.some((field) => field.field === 'old') &&
        oldScores.has(company.index) &&
        tokensClose(query, company.oldKey)
      ) {
        consider('old', 'fuzzy', oldScores.get(company.index))
      }

      if (!fields.length) continue
      fields.sort((a, b) => a.rank - b.rank || a.score - b.score)
      const best = fields[0]
      hits.push({
        company,
        matchedOn: best.field,
        rank: best.rank,
        score: best.score,
        fuzzy: best.kind === 'fuzzy',
      })
    }

    const structuralHits = hits.filter((hit) => !hit.fuzzy)
    let kept = hits
    if (structuralHits.length) {
      kept = hits.filter((hit) => !hit.fuzzy || hit.score <= 0.2)
    } else if (hits.length) {
      const bestScore = Math.min(...hits.map((hit) => hit.score))
      const cutoff = Math.min(0.42, bestScore + 0.16)
      kept = hits.filter((hit) => hit.score <= cutoff)
    }

    kept.sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank
      if (a.score !== b.score) return a.score - b.score
      if (a.matchedOn === 'number' && b.matchedOn === 'number') {
        return a.company.company_number.localeCompare(b.company.company_number)
      }
      return byName(a.company, b.company)
    })

    return {
      mode: kept.length ? 'results' : 'none',
      results: kept.map(({ company, matchedOn }) => ({ company, matchedOn })),
    }
  }
}
