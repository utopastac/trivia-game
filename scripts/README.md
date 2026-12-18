# Question pack generation

The existing deck reads `questions/{category}.md` and writes `src/data/cards.json`.
It remains the default pack and retains its 600 questions per category.

Themed packs (`2026`, `children-7-12`, `pub-quiz` and `christmas`) read
`questions/packs/{pack}/{category}.md` and write `src/data/packs/{pack}.json`.
Keep IDs stable within each pack. The game uses them to remember played questions.

Each additional pack requires 80 questions per category:

| Categories | Easy | Medium | Hard |
|---|---:|---:|---:|
| Geography, Entertainment | 28 | 37 | 15 |
| History, Art and Literature, Science and Nature, Sports and Leisure | 28 | 38 | 14 |

This totals 168 easy, 226 medium, and 86 hard questions per pack. Each category
requires exactly 52 open, 24 multiple-choice, and 4 true-false questions.
Every question needs an HTTP(S) source URL. Category filenames, prefixes,
sequential IDs, and question formatting follow the existing deck. Classic
validation remains unchanged.

```sh
npm run generate-cards                         # Generate the existing deck
npm run generate-cards -- --pack 2026          # Generate one additional pack
npm run generate-packs                         # Generate all five packs
npm run check-packs                            # Validate all packs without writing
```

All selected packs must validate before any output is written. Missing source
files fail validation. Production builds regenerate all packs before bundling
the game for offline play.

In Game setup, choose a question pack and start a new deck. Category and
difficulty settings carry across pack choices. Reset to defaults resets those
settings without changing the selected pack. Packs without generated JSON are
shown as unavailable. Starting a deck clears the discard pile. The default mix
remains 35% easy, 47% medium, and 18% hard; the number of complete cards depends
on the selected pack's available questions at those difficulties. Each new
pack deals all 80 cards with all categories, played questions included and the default mix. Difficulty
quotas use largest-remainder rounding across the deck; category allocation
respects each category's available questions.
