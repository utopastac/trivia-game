import assert from 'node:assert/strict'
import test from 'node:test'
import { buildCards } from './generate-cards.mjs'

const prefixes = {
  'questions/geography.md': 'GEO',
  'questions/entertainment.md': 'ENT',
  'questions/history.md': 'HIS',
  'questions/art-and-literature.md': 'ART',
  'questions/science-and-nature.md': 'SCI',
  'questions/sports-and-leisure.md': 'SPO',
}

function block(prefix, n, type = 'open') {
  const difficulty = n <= 210 ? 'easy' : n <= 492 ? 'medium' : 'hard'
  const source = n > 500 ? `source: https://example.org/${prefix}/${n}\n` : ''
  return `---
id: ${prefix}-${String(n).padStart(3, '0')}
difficulty: ${difficulty}
type: ${type}
tricksy: false
${source}---
**Q**: Which ${prefix} item is number ${n}?
${type === 'multiple-choice' ? `A) ${n}\nB) ${n + 1}\nC) ${n + 2}\nD) ${n + 3}\n` : ''}**A**: ${type === 'true-false' ? 'True.' : type === 'multiple-choice' ? `A) ${n}` : n}
`
}

const files = Object.fromEntries(Object.entries(prefixes).map(([file, prefix]) => [
  file, Array.from({ length: 600 }, (_, i) => block(prefix, i + 1)).join('\n'),
]))
const geography = files['questions/geography.md']
  .replace(block('GEO', 1), `---
id: GEO-001
difficulty: easy
type: multiple-choice
tricksy: true
source: https://example.org/canberra
---
**Q**: What is the capital of *Australia*?

A) Sydney
B) Melbourne
C) Canberra
D) Brisbane

**A**: C) Canberra
**Fact**: Canberra was named in 1913.
`)
  .replace(block('GEO', 2), block('GEO', 2, 'true-false')
    .replace('Which GEO item is number 2?', 'Rome is in France.')
    .replace('True.', 'False. It is in Italy.'))

function compile(geo) {
  return buildCards(file => (file === 'questions/geography.md' ? geo : files[file]))
}

function rejectsEdits(rows) {
  for (const [before, after, expected] of rows) {
    assert.throws(() => compile(geography.replace(before, after)), expected, `${before} -> ${after}`)
  }
}

test('pairs all six categories by ID and includes only player fields', () => {
  const cards = compile(`# Geography Questions\n\n${geography}\n---\n`.replaceAll('\n', '\r\n'))
  assert.equal(cards.length, 600)
  for (const [i, card] of cards.entries()) {
    const number = String(i + 1).padStart(3, '0')
    assert.equal(card.id, `card-${number}`)
    assert.deepEqual(card.entries.map(e => [e.id, e.category]),
      Object.values(prefixes).map((prefix, category) => [`${prefix}-${number}`, category]))
  }
  assert.deepEqual(cards[0].entries[0], {
    id: 'GEO-001', category: 0, difficulty: 'easy', tricksy: true,
    question: 'What is the capital of *Australia*? A) Sydney, B) Melbourne, C) Canberra, D) Brisbane',
    answer: 'Canberra', fact: 'Canberra was named in 1913.',
  })
  assert.deepEqual(cards[1].entries[0], {
    id: 'GEO-002', category: 0, difficulty: 'easy', tricksy: false,
    question: 'True or false: Rome is in France.', answer: 'False. It is in Italy.',
  })
  assert.deepEqual(cards.at(-1).entries[5], {
    id: 'SPO-600', category: 5, difficulty: 'hard', tricksy: false,
    question: 'Which SPO item is number 600?', answer: '600',
  })
})

test('reports missing records, duplicate IDs, wrong category or order and incorrect totals', () => {
  rejectsEdits([
    [block('GEO', 600), '', /geography\.md: expected 600 questions, found 599/],
    [block('GEO', 14), '', /GEO-015.*expected id: GEO-014/],
    ['id: GEO-002', 'id: GEO-001', /duplicate id; expected GEO-002/],
    ['id: GEO-001', 'id: HIS-001', /geography\.md:1 \(HIS-001\): expected id: GEO-001/],
    ['id: GEO-001', 'id: GEO-111', /expected id: GEO-001/],
    ['difficulty: easy', 'difficulty: hard', /expected 210 easy, found 209[\s\S]*expected 108 hard, found 109/],
  ])
})

test('compares stems across files regardless of case, formatting, spacing, punctuation or options', () => {
  rejectsEdits([
    ['What is the capital of *Australia*?', 'WHICH   **Ent** item is number 1!', /ENT-001.*duplicate question stem.*GEO-001/],
    ['Rome is in France.', 'True or false: which GEO item is number 3.', /GEO-003.*duplicate question stem.*GEO-002/],
  ])
})

test('does not silently skip a malformed field, body, divider or extra text', () => {
  rejectsEdits([
    ['type: multiple-choice', 'type: other', /expected type:/],
    ['difficulty: easy', 'difficulty: trivial', /difficulty must be/],
    ['tricksy: true', '', /tricksy must be/],
    ['tricksy: true', 'tricksy: yes', /tricksy must be/],
    ['tricksy: true', 'tricksy: true\ntricksy: false', /duplicate tricksy/],
    ['tricksy: true', 'tricksy: true\nextra: value', /unknown field: extra/],
    ['---\n**Q**:', '**Q**:', /geography\.md:1: missing closing --- after id: GEO-001$/],
    ['---\nid: GEO-002', 'id: GEO-002', /geography\.md:\d+: expected an opening --- on its own line$/],
    ['---\nid:', '---\n---\nid:', /consecutive ---/],
    ['**Q**: What is the capital of *Australia*?', '**Q**:', /non-empty \*\*Q\*\*/],
    ['**A**: C) Canberra', '**A**:', /non-empty \*\*A\*\*/],
    ['Canberra was named in 1913.', '', /Fact.*complete sentence/],
    ['Canberra was named in 1913.', 'Canberra was named in', /Fact.*complete sentence/],
    ['Canberra was named in 1913.', 'One. Two. Three.', /Fact.*one or two/],
    ['**A**: 3\n', '**A**: 3\nstray text\n', /GEO-003.*expected/],
  ])
})

test('rejects embedded dividers, metadata and stray options in player text', () => {
  rejectsEdits([
    ['**A**: 3\n', '**A**: 3---\n', /GEO-003.*answer.*divider/],
    ['**A**: 3\n', '**A**: GEO-003\n', /GEO-003.*answer.*metadata/],
    ['named in 1913.', 'named in 1913. type: open.', /fact.*metadata/],
    ['A) Sydney', 'A) Sydney https://example.org', /A.*URL/],
    ['Rome is in France.', 'Rome is in France. **A**: True.', /question.*embedded/],
    ['**A**: 3\n', '**A**: C) Three\n', /answer.*option/],
    ['**A**: 3\n', 'A) Three\n**A**: 3\n', /unexpected line.*open/],
  ])
})

test('requires four distinct options in order and an exact letter and text match', () => {
  rejectsEdits([
    ['D) Brisbane', '', /four separate options/],
    ['B) Melbourne', 'C) Melbourne', /four separate options/],
    ['B) Melbourne', 'B) *SYDNEY*', /options must be distinct/],
    ['**A**: C) Canberra', '**A**: A) Canberra', /repeat one option exactly/],
    ['**A**: C) Canberra', '**A**: Canberra', /repeat one option exactly/],
  ])
})

test('validates true/false fields and enforces the 5% ceiling per category', () => {
  rejectsEdits([
    ['False. It is in Italy.', 'No.', /GEO-002.*True\. or False\./],
    ['False. It is in Italy.', 'False', /GEO-002.*True\. or False\./],
    ['False. It is in Italy.', 'False. One. Two.', /GEO-002.*optional short clause/],
    ['type: true-false', 'type: open', /GEO-002.*requires type: true-false/],
  ])
  const tooMany = Array.from({ length: 600 }, (_, i) => block('GEO', i + 1, i < 31 ? 'true-false' : 'open'))
  assert.throws(() => compile(tooMany.join('\n')), /geography\.md: at most 30 true-false questions, found 31/)
})

test('validates supplied sources and requires them from 501 onwards', () => {
  rejectsEdits([
    ['source: https://example.org/GEO/501\n', '', /GEO-501.*source:/],
    ['https://example.org/GEO/600', 'https://', /GEO-600.*source:/],
    ['https://example.org/canberra', 'ftp://example.org', /GEO-001.*source:/],
  ])
})

for (const packId of ['2026', 'children-7-12', 'pub-quiz', 'christmas']) {
  function packBlock(prefix, n, category, type = n <= 4 ? 'true-false' : n <= 28 ? 'multiple-choice' : 'open') {
    return block(prefix, n, type)
      .replace('difficulty: easy', `difficulty: ${n <= 28 ? 'easy' : n <= (category < 2 ? 65 : 66) ? 'medium' : 'hard'}`)
      .replace('tricksy: false\n', `tricksy: false\nsource: https://example.org/${packId}/${prefix}/${n}\n`)
  }
  const packFiles = Object.fromEntries(Object.entries(prefixes).map(([file, prefix], category) => [
    file.replace('questions/', `questions/packs/${packId}/`),
    Array.from({ length: 80 }, (_, i) => packBlock(prefix, i + 1, category)).join('\n'),
  ]))
  const file = `questions/packs/${packId}/geography.md`
  const compilePack = (content = packFiles[file]) => buildCards(
    path => path === file ? content : packFiles[path], packId,
  )

  test(`${packId} pairs 80 questions in category order with category-specific difficulty targets`, () => {
    const cards = compilePack()
    assert.equal(cards.length, 80)
    assert.deepEqual(cards[0].entries.map(entry => entry.id), Object.values(prefixes).map(prefix => `${prefix}-001`))
    for (let category = 0; category < 6; category++) {
      const entries = cards.map(card => card.entries[category])
      assert.deepEqual(['easy', 'medium', 'hard'].map(level => entries.filter(e => e.difficulty === level).length),
        category < 2 ? [28, 37, 15] : [28, 38, 14])
      assert.ok(entries.every(entry => entry.category === category))
    }
    const entries = cards.flatMap(card => card.entries)
    assert.deepEqual(['easy', 'medium', 'hard'].map(level => entries.filter(e => e.difficulty === level).length), [168, 226, 86])
  })

  test(`${packId} requires every source, exact totals and mix, and no more than four true/false questions`, () => {
    for (const [before, after, expected] of [
      [`source: https://example.org/${packId}/GEO/1\n`, '', /GEO-001.*expected source:/],
      [`https://example.org/${packId}/GEO/2`, 'not-a-url', /GEO-002.*expected source:/],
      ['difficulty: easy', 'difficulty: medium', /expected 28 easy, found 27[\s\S]*expected 37 medium, found 38/],
      [packBlock('GEO', 29, 0), packBlock('GEO', 29, 0, 'true-false'), /at most 4 true-false questions, found 5/],
    ]) {
      assert.throws(() => compilePack(packFiles[file].replace(before, after)), expected)
    }
    const missingLast = packFiles[file].slice(0, packFiles[file].lastIndexOf('---\nid: GEO-080'))
    assert.throws(() => compilePack(missingLast), /expected 80 questions, found 79/)
  })

  test(`${packId} rejects the wrong difficulty split in every category`, () => {
    for (const [category, [classicFile, prefix]] of Object.entries(prefixes).entries()) {
      const path = classicFile.replace('questions/', `questions/packs/${packId}/`)
      const original = packBlock(prefix, 66, category)
      const changed = original.replace(category < 2 ? 'difficulty: hard' : 'difficulty: medium',
        category < 2 ? 'difficulty: medium' : 'difficulty: hard')
      assert.throws(() => buildCards(
        name => name === path ? packFiles[name].replace(original, changed) : packFiles[name], packId,
      ), category < 2 ? /expected 37 medium, found 38[\s\S]*expected 15 hard, found 14/
        : /expected 38 medium, found 37[\s\S]*expected 14 hard, found 15/)
    }
  })

  test(`${packId} requires exactly 52 open, 24 multiple-choice and 4 true-false questions`, () => {
    for (const [n, type, expected] of [
      [1, 'open', /expected 52 open questions, found 53[\s\S]*expected 4 true-false questions, found 3/],
      [5, 'open', /expected 52 open questions, found 53[\s\S]*expected 24 multiple-choice questions, found 23/],
      [29, 'multiple-choice', /expected 52 open questions, found 51[\s\S]*expected 24 multiple-choice questions, found 25/],
    ]) {
      assert.throws(() => compilePack(packFiles[file].replace(
        packBlock('GEO', n, 0), packBlock('GEO', n, 0, type),
      )), expected)
    }
  })
}
