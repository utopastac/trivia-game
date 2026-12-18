# Question Format Specification

All question files live in `/questions/` and use Markdown with YAML frontmatter per question block.

## File Names
- `questions/geography.md`
- `questions/entertainment.md`
- `questions/history.md`
- `questions/art-and-literature.md`
- `questions/science-and-nature.md`
- `questions/sports-and-leisure.md`

## Question Block Format

Each question is a self-contained block separated by `---` dividers.

```markdown
---
id: GEO-001
difficulty: easy
type: multiple-choice
tricksy: false
---

**Q**: What is the capital of Australia?

A) Sydney
B) Melbourne
C) Canberra
D) Brisbane

**A**: C) Canberra

**Fact**: Canberra was chosen in 1908 and founded in 1913 as a compromise between Sydney and Melbourne, which both wanted to be the capital.

---
id: GEO-002
difficulty: hard
type: open
tricksy: true
---

**Q**: Is Reno, Nevada, further east or further west than Los Angeles?

**A**: Further west

**Fact**: California's coast slants south-east, so Los Angeles (about 118.2°W) lies east of Reno (about 119.8°W).

---
```

## Field Definitions

| Field | Values | Notes |
|---|---|---|
| `id` | `CAT-NNN` | Category prefix + 3-digit number. GEO, ENT, HIS, ART, SCI, SPO |
| `difficulty` | `easy`, `medium`, `hard` | |
| `type` | `open`, `multiple-choice`, `true-false` | True/false should be rare: max 5% of questions per category |
| `tricksy` | `true`, `false` | Designed to catch people out |
| `source` | URL | Research reference in frontmatter; not shown on player-facing cards |

## Rules

- **UK audience**: write for players across the UK, using British terms and familiar units. Give UK and European subjects more space while keeping a worldwide spread. Judge the knowledge needed to answer, including clues and options. A World Cup hosted in the US is international; knowing a host stadium's US league tenants is specialist local knowledge. Keep a few widely recognisable US subjects at an accessible level.
- **Children aged 7 to 12**: judge familiarity and difficulty for UK children. Use short, concrete clues and avoid relying on adult viewing habits or another country's school curriculum.
- **Accuracy**: every question, answer, option and fact must be verifiable. If a claim can't be checked against a reliable source, rewrite or replace the question.
- **Research sources**: rewritten or replacement questions must include a reliable source URL in frontmatter.
- **Difficulty**, for a general adult UK audience: easy means most adults would know it, medium means a keen quizzer would, and hard means specialist but fair. Each category is 35% easy, 47% medium and 18% hard.
- **Short answers**: the answer is shown on the card, so keep it to a name, term, number or short phrase (about 8 words at most). Put explanations in the Fact field.
- **Fact field is optional**: one or two accurate sentences, only when genuinely interesting.
- **Multiple choice always has exactly 4 options** (A to D), with one correct option and three plausible wrong ones. The answer line repeats the option exactly, e.g. `**A**: C) Canberra`.
- **True/false questions** are discouraged. Use them only when the format reveals something surprising, up to 5% of questions per category. Format: `**A**: True.` or `**A**: False.`, optionally followed by one short clause.
- **Open questions are preferred**, especially for hard questions. Ask for a specific name, date, term or process. List accepted variants in brackets when needed.
- **Time-sensitive answers** (current records or holders) must state the year in the question, e.g. "As of 2026, ...".
- **One question at a time**: no second parts ("...and in which year?").
- **Plain writing**: concise, British spelling, no em dashes, no padding or praise words, and no wording that gives the answer away.
- **No question should repeat an answer or topic** within a category file. A shared generic answer (a number or a common country) is fine when the questions are unrelated.
- **Tricksy questions** must have a clear, unambiguous correct answer. The trick is in the assumption, not the answer.
