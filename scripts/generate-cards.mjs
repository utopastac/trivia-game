/**
 * node scripts/generate-cards.mjs [--pack ID | --all] [--check]
 * Defaults to the classic bank. Validate all selected banks before writing.
 * With --check, validate only, without changing generated JSON.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Keep this order in sync with CATEGORIES in src/data/categories.ts.
const categories = [
  { file: 'geography', prefix: 'GEO' },
  { file: 'entertainment', prefix: 'ENT', subtype: ['film', 'music', 'tv', 'theatre'] },
  { file: 'history', prefix: 'HIS', era: ['ancient', 'medieval', 'early-modern', '19c', '20c', '21c'] },
  { file: 'art-and-literature', prefix: 'ART', subtype: ['literature', 'visual-art', 'architecture', 'poetry', 'mythology'] },
  { file: 'science-and-nature', prefix: 'SCI', subtype: ['biology', 'physics', 'chemistry', 'astronomy', 'technology', 'medicine', 'environment', 'natural-world'] },
  { file: 'sports-and-leisure', prefix: 'SPO', subtype: ['football', 'cricket', 'tennis', 'athletics', 'olympics', 'american-sport', 'combat', 'leisure', 'motorsport', 'other'] },
]
const packDifficultyTargets = [
  { easy: 28, medium: 37, hard: 15 },
  { easy: 28, medium: 37, hard: 15 },
  ...Array.from({ length: 4 }, () => ({ easy: 28, medium: 38, hard: 14 })),
]
const packTypeTargets = { open: 52, 'multiple-choice': 24, 'true-false': 4 }
function themedPack(id) {
  return {
    source: `questions/packs/${id}`, output: `src/data/packs/${id}.json`, cardCount: 80,
    difficultyTargets: packDifficultyTargets, typeTargets: packTypeTargets, maxTrueFalse: 4,
    sourceRequiredFrom: 1,
  }
}

export const PACKS = {
  classic: {
    source: 'questions', output: 'src/data/cards.json', cardCount: 600,
    difficultyTargets: { easy: 210, medium: 282, hard: 108 }, maxTrueFalse: 30,
    sourceRequiredFrom: 501,
  },
  '2026': themedPack('2026'),
  'children-7-12': themedPack('children-7-12'),
  'pub-quiz': themedPack('pub-quiz'),
  christmas: themedPack('christmas'),
}
const pad = n => String(n).padStart(3, '0')

function* questionBlocks(content, file, errors) {
  const lines = content.split(/\r?\n/).map((text, i) => ({ text: text.trim(), line: i + 1 }))
    .filter(({ text }) => text)
  let i = lines[0]?.text.startsWith('# ') ? 1 : 0

  // Stop at the next section's marker too, so one missing divider doesn't
  // turn the rest of the file into malformed frontmatter.
  function section(nextMarker) {
    const values = []
    while (i < lines.length && lines[i].text !== '---' && !lines[i].text.startsWith(nextMarker)) {
      values.push(lines[i++].text)
    }
    return values
  }

  while (i < lines.length) {
    const { text, line } = lines[i]
    if (text !== '---') {
      errors.push(`${file}:${line}: expected an opening --- on its own line`)
      if (!text.startsWith('id:')) {
        i++
        continue
      }
    } else {
      i++
      if (i === lines.length) break // Optional final divider.
    }
    if (lines[i].text === '---') {
      errors.push(`${file}:${line}: unexpected consecutive --- dividers`)
      continue
    }
    const header = section('**Q**:')
    if (lines[i]?.text === '---') i++
    else errors.push(`${file}:${line}: missing closing --- after ${header[0] ?? 'frontmatter'}`)
    yield { line, header, body: section('id:') }
  }
}

function validSource(value) {
  return /^https?:\/\/[^\s/\\][^\s\\]*$/i.test(value) && URL.canParse(value)
}

function normalise(text) {
  return text.normalize('NFKC').toLowerCase().replace(/[*_`~]/g, '').replace(/\s+/g, ' ').trim()
}

const trueFalsePrefix = /^true\s+or\s+false\s*:\s*/i
const metadata = /\b(?:id|difficulty|type|tricksy|source|subtype|era|category|url)(?:\*\*)?\s*:|https?:\/\/|www\./i
const questionId = new RegExp(`\\b(?:${categories.map(c => c.prefix).join('|')})-\\d{3}\\b`, 'i')
const markup = /<!--|\*\*(?:Q|A|Fact|Answer|Question)\*\*\s*:|^[A-Z]\)|\s[A-D]\)\s/i

function tooManySentences(text) {
  // Ignore initials, common titles and decimal points when counting stops.
  const breaks = text.match(/(?<!\b(?:\p{Lu}|Dr|Mr|Mrs|Ms|St))[.!?]["'’”)*]*\s+(?=\p{Lu})/gu)
  return (breaks?.length ?? 0) > 1
}

function parseBody(body, type, report) {
  let stem = body.shift()?.match(/^\*\*Q\*\*:\s+(.+)$/)?.[1]
  if (!stem) return report('expected a non-empty **Q**: line')
  let fact
  if (body.at(-1)?.startsWith('**Fact**:')) {
    fact = body.pop().match(/^\*\*Fact\*\*:\s+(.+)$/)?.[1]
    if (!fact || !/[\p{L}\p{N}]/u.test(fact) || !/[.!?]["'’”)*]*$/.test(fact) || tooManySentences(fact)) {
      return report('**Fact**: must contain one or two complete sentences or be omitted')
    }
  }
  let answer = body.pop()?.match(/^\*\*A\*\*:\s+(.+)$/)?.[1]
  if (!answer) return report('expected a non-empty **A**: before the optional **Fact**:')

  const options = body
  if (type === 'multiple-choice') {
    const labels = options.map(line => line.match(/^([A-D])\) \S/)?.[1]).join('')
    if (options.length !== 4 || labels !== 'ABCD') {
      return report('expected exactly four separate options, A) through D) in order')
    }
    if (new Set(options.map(option => normalise(option.slice(3)))).size !== 4) {
      return report('multiple-choice options must be distinct')
    }
    if (!options.includes(answer)) return report('**A**: must repeat one option exactly, including its letter')
    answer = answer.slice(3)
  } else if (options.length) {
    return report(`unexpected line between **Q**: and **A**: for ${type}: ${options[0]}`)
  }

  if (type === 'true-false') {
    stem = stem.replace(trueFalsePrefix, '').replace(/\?+$/, '').trim()
    if (trueFalsePrefix.test(stem)) return report('repeated True or false: prefix')
    if (!/^(?:True|False)\.(?: (?!True\.|False\.)\S.*)?$/.test(answer) || tooManySentences(answer)) {
      return report('expected **A**: True. or False. with an optional short clause')
    }
  } else if (trueFalsePrefix.test(stem) || /^(?:True|False)\.(?: |$)/.test(answer)) {
    return report('a true/false question requires type: true-false')
  }

  const fields = [['question', stem], ['answer', answer], ...options.map(o => [o[0], o.slice(3)])]
  if (fact) fields.push(['fact', fact])
  for (const [name, value] of fields) {
    if (!normalise(value)) return report(`empty ${name}`)
    if (value.includes('---')) return report(`${name} contains an embedded --- divider`)
    if (metadata.test(value) || questionId.test(value)) return report(`${name} contains metadata or a URL`)
    if (markup.test(value)) return report(`${name} contains an embedded field or option`)
    if (value.includes('\u2014')) return report(`remove the em dash in ${name}`)
  }

  const question = type === 'true-false' ? `True or false: ${stem}`
    : options.length ? `${stem} ${options.join(', ')}` : stem
  return { stem, question, answer, fact }
}

export function buildCards(readQuestionFile, packId = 'classic') {
  if (!Object.hasOwn(PACKS, packId)) throw new RangeError(`Unknown pack: ${packId}`)
  const { source: sourceDirectory, cardCount, difficultyTargets, typeTargets, maxTrueFalse, sourceRequiredFrom } = PACKS[packId]
  const errors = []
  const stems = new Map()
  const columns = categories.map((spec, category) => {
    const file = `${sourceDirectory}/${spec.file}.md`
    const entries = []
    const ids = new Set()
    const idPattern = new RegExp(`^${spec.prefix}-(\\d{3})$`)
    const counts = { easy: 0, medium: 0, hard: 0 }
    const types = { open: 0, 'multiple-choice': 0, 'true-false': 0 }
    let trueFalse = 0
    let next = 1

    for (const { line, header, body } of questionBlocks(readQuestionFile(file), file, errors)) {
      const expected = `${spec.prefix}-${pad(next)}`
      const meta = Object.create(null)
      const report = message => { errors.push(`${file}:${line} (${meta.id ?? expected}): ${message}`) }
      for (const field of header) {
        const match = /^([a-z]+):\s+(.+)$/.exec(field)
        if (!match) {
          report(`malformed frontmatter line: ${field}`)
          continue
        }
        const [, key, value] = match
        if (key in meta) report(`duplicate ${key} field`)
        if (key === 'subtype' || key === 'era') {
          if (!spec[key]?.includes(value)) report(`invalid ${key}: ${value}`)
        } else if (!['id', 'difficulty', 'type', 'tricksy', 'source'].includes(key)) {
          report(`unknown field: ${key}`)
        }
        meta[key] = value
      }
      const { id, difficulty, type, tricksy, source } = meta
      const number = Number(idPattern.exec(id)?.[1])
      if (ids.has(id)) report(`duplicate id; expected ${expected}`)
      else if (number > cardCount) report(`id exceeds ${spec.prefix}-${cardCount}`)
      else if (id !== expected) report(`expected id: ${expected}`)
      if (number) ids.add(id)
      next = (number || next) + 1
      if (Object.hasOwn(counts, difficulty)) counts[difficulty]++
      else report('difficulty must be easy, medium or hard')
      if (Object.hasOwn(types, type)) types[type]++
      else report('expected type: open, multiple-choice or true-false')
      if (type === 'true-false') trueFalse++
      if (!['true', 'false'].includes(tricksy)) report('tricksy must be true or false')
      if ((number >= sourceRequiredFrom || source !== undefined) && !validSource(source)) {
        report('expected source: followed by an HTTP(S) URL')
      }

      const parsed = parseBody(body, type, report)
      if (!parsed) continue
      const { stem, question, answer, fact } = parsed
      const key = normalise(stem).replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
      if (!key) report('empty question stem')
      else if (stems.has(key)) report(`duplicate question stem, first used by ${stems.get(key)}`)
      else stems.set(key, `${id} (${file}:${line})`)
      entries.push({ id, category, question, answer, difficulty, ...(fact ? { fact } : {}), tricksy: tricksy === 'true' })
    }

    if (ids.size !== cardCount) errors.push(`${file}: expected ${cardCount} questions, found ${ids.size} unique IDs`)
    const targets = Array.isArray(difficultyTargets) ? difficultyTargets[category] : difficultyTargets
    for (const [level, target] of Object.entries(targets)) {
      if (counts[level] !== target) errors.push(`${file}: expected ${target} ${level}, found ${counts[level]}`)
    }
    for (const [type, target] of Object.entries(typeTargets ?? {})) {
      if (types[type] !== target) errors.push(`${file}: expected ${target} ${type} questions, found ${types[type]}`)
    }
    if (trueFalse > maxTrueFalse) errors.push(`${file}: at most ${maxTrueFalse} true-false questions, found ${trueFalse}`)
    return entries
  })

  if (errors.length) {
    throw new Error(`Question validation failed (${errors.length} error${errors.length === 1 ? '' : 's'}):\n${errors.join('\n')}`)
  }
  return Array.from({ length: cardCount }, (_, i) => ({
    id: `card-${pad(i + 1)}`,
    entries: columns.map(column => column[i]),
  }))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const args = process.argv.slice(2)
    let check = false
    let selected
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--check' && !check) check = true
      else if (args[i] === '--all' && !selected) selected = Object.keys(PACKS)
      else if (args[i] === '--pack' && !selected && Object.hasOwn(PACKS, args[i + 1])) selected = [args[++i]]
      else throw new Error(`Usage: node scripts/generate-cards.mjs [--pack ${Object.keys(PACKS).join('|')} | --all] [--check]`)
    }
    const root = new URL('../', import.meta.url)
    const failures = []
    const built = []
    for (const packId of selected ?? ['classic']) {
      try {
        const cards = buildCards(file => readFileSync(new URL(file, root), 'utf8'), packId)
        built.push({ packId, cards })
        console.log(`${packId}: validated ${cards.length} cards (${cards.length * categories.length} questions).`)
      } catch (error) {
        failures.push(`${packId}: ${error.message}`)
      }
    }
    if (failures.length) throw new Error(failures.join('\n'))
    if (!check) {
      for (const { packId, cards } of built) {
        const destination = new URL(PACKS[packId].output, root)
        mkdirSync(new URL('.', destination), { recursive: true })
        writeFileSync(destination, JSON.stringify(cards, null, 2))
        console.log(`Written to ${PACKS[packId].output}`)
      }
    }
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
