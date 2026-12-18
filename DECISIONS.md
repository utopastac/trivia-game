# Decision Log
An evolving record of UX design decisions, in chronological order.

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-12-17 | Give the blue sections of the trivia cards a card-like texture and round the cards' corners. | This adds a tactile card treatment while making the card edges softer. |
| 2026-12-17 | Refine the cards toward a vintage board-game look with richer blue bands, gold trim, and warm ivory faces. | The visual reference favours tactile printed materials over a flat digital-card appearance. |
| 2026-12-17 | Lift the card toward the camera during a flip, then settle it back to its normal depth. | The added depth cue makes the flip feel more like handling a physical card. |
| 2026-12-17 | Set the trivia difficulty mix to 35% easy, 47% medium, and 18% hard, applied evenly across categories. | A lighter hard-question share should make play more approachable without overloading any one category. |
| 2026-12-17 | Reach the revised difficulty mix through researched question rewrites, not by changing what easy, medium, or hard mean. | Rewritten questions must genuinely fit their assigned difficulty while preserving the original standards. |
| 2026-12-17 | Hide mobile scroll, pile, and remaining-count labels while retaining card headings and accessible control names; make flings and pile landings feel more physical. | Remove helper copy that competes with the cards while keeping touch interactions discoverable through layout and motion. |
| 2026-12-17 | Center the mobile discard pile horizontally and tuck it partly offscreen. | Keep the pile visually present without competing with the active card, while leaving its visible portion large enough to tap. |
| 2026-12-17 | Keep only a small portion of the centered mobile discard pile visible, with enough scroll range to reveal it. | Tuck the pile further out of the way without making it inaccessible when players want to restore a card. |
| 2026-12-17 | Animate shuffling with a brief staggered fan and riffle of the visible stack before it settles. | Make the full-pack reorder feel like handling physical cards while preserving the existing shuffle result. |
| 2026-12-17 | Remove the discard button and rely on the card gesture to skip a question. | Keep the interface focused on the card while retaining the existing swipe-to-discard interaction. |
| 2026-12-17 | Make the shuffle animation visibly cut a packet and slide it underneath the rest of the deck. | Show the pack moving through a recognisable physical shuffle rather than only fanning side to side. |
| 2026-12-17 | Animate shuffling as a deliberate two-packet cut: lift the upper packet, separate the lower packet, slide the cut beneath it, then settle the deck before changing the visible card. | Keep the card face stable during the motion and make the shuffle read as one controlled physical action rather than several competing transforms. |
| 2026-12-17 | Pull the top cards completely clear, reveal the new top card during the cut and slide the original packet to the bottom of the pack. | Players can follow the same cards throughout the cut without a face swap when the deck lands. |
| 2026-12-17 | Carry the release direction and speed into the discard flight while the next card rises. Let a short flick dismiss and a pull-back cancel. | A single continuous throw should follow the hand, with enough control to change your mind before letting go. |
| 2026-12-17 | Shuffle the entire pack before the first card appears on each page load or refresh. | Each session starts in a fresh random order without needing to press Shuffle. |
| 2026-12-17 | Leave every discarded card in place until it is restored or the pack is shuffled. | The edges of the pile should stay put when another card lands on top. |
| 2026-12-17 | Move the pile further above the mobile table and further right on desktop. | Give the active pack more space while keeping the pile reachable for restores. |
| 2026-12-17 | Centre a labelled Shuffle deck button at the bottom of the screen, with a textured blue face and raised gold edge that depresses during the cut. | Keep the action within thumb reach and use the cards' colours and print texture to tie it to the pack. |
| 2026-12-17 | Shuffle only the remaining cards and leave the discard pile intact until players restore cards or refresh the page. | Shuffling during a game should not bring back questions already played. |
| 2026-12-17 | Replace the dashed discard target and visible labels with a recessed felt tray and one shadow beneath the pile. | Make the tray part of the table and avoid dark halos as discarded cards accumulate. |
| 2026-12-17 | On desktop, raise both stacks by 48px, widen the space between them and give Shuffle deck a 48px bottom margin. | Give the controls breathing room and separate the two piles without changing the mobile layout. |
| 2026-12-17 | Let players drag or flick the top discard back to the deck, keeping tap and keyboard restore. | The card grows as it approaches the deck, and a tentative or cancelled pull returns it to the pile without changing the order. |
| 2026-12-17 | Set mobile questions to 0.75rem and answers to 0.8125rem. | Reduce the jump from desktop and leave room for longer questions while respecting the player's text size settings. |
| 2026-12-18 | Offer the 2026 and ages 7–12 question packs as selectable decks, with 80 cards in each. | Keep the requested question sets available as distinct ways to play without replacing the existing deck. |
| 2026-12-18 | Keep each new pack at 80 playable cards by shifting one medium question to hard in each of two categories. | The small per-category adjustment makes the pack fit the existing 35/47/18 default difficulty mix while staying close to the writing guide's target. |
| 2026-12-18 | Offer a pack of six different questions per card from one chosen category. | Keep the familiar card format when playing a favourite subject. |
| 2026-12-18 | Let players set easy, medium and hard percentages across the pack. | Players can customise the challenge without forcing the same mix on every card. |
| 2026-12-18 | Reveal extra facts on demand from the answer side. | Keep answers easy to scan and let the reader share more when there is an interesting fact. |
| 2026-12-18 | Add 100 new questions per category beyond replacements for duplicates and damaged entries. | Grow the variety of questions in both mixed and single-category packs. |
| 2026-12-18 | Make all six questions readable on short phones without further shrinking the text. | The last rows of longer cards can fall outside the available space. |
| 2026-12-18 | Preview the number of complete cards in Deck settings and start a fresh pack only on confirmation. | A narrow selection makes a shorter pack. Players should see the size and know that applying settings clears discards, unlike shuffling. |
| 2026-12-18 | Show a small information button only beside answers with an extra fact. | A reader can open the detail without flipping the card or revealing extra text on every row. |
| 2026-12-18 | Include the original question in the fact dialog, without multiple-choice options. | Short answers such as "True" and facts that refer back to the question need context while the card is covered. |
| 2026-12-18 | Tighten the spacing around rows on short phones and allow vertical scrolling only when the questions or answers need it. | This keeps more of the card in view at the usual type size. A sideways fling or a swipe from a blue band can still discard the card. |
| 2026-12-18 | Open game setup from a gold-edged gear and keep dealing immediately on refresh. | Players can change the game when they want to without a setup step before every session. |
| 2026-12-18 | Match Shuffle deck with illustrated pack cards, coloured category pieces and tactile difficulty controls. | Showing the choices on the table makes them easier to compare and gives setup the same physical feel as playing. |
| 2026-12-18 | Divide one difficulty track with two brass handles and keep the three percentages editable. | Dragging keeps the total at 100% while typing allows an exact mix. |
| 2026-12-18 | Use the Shuffle deck finish for the eye, gear and Start new deck controls. | The controls should look and press like pieces from the same game. |
| 2026-12-18 | Keep the card count and start button in view as setup choices scroll on short phones. | Players can see how a change affects the deck without scrolling back to the bottom. |
| 2026-12-18 | Give each pack its own illustration, border and display lettering, using royal blue and gold for Classic, burgundy fireworks for 2026 and teal rockets and stars for Children. | Players should recognise the edition from its cards as well as its box. |
| 2026-12-18 | Carry the pack style through the cards, facts, controls and game setup while keeping the green felt. | The pieces belong to the chosen edition and the table stays familiar. |
| 2026-12-18 | Remove the discard warning from Game setup on all screen sizes. | Leave the footer for the card count and Start new deck. Starting a new deck still clears discards. |
| 2026-12-18 | Preview the chosen edition inside Game setup and apply it to the table pieces only on Start new deck. | Browsing the packs or cancelling should leave the game in progress untouched. |
| 2026-12-18 | Soften the gold trim and crests on the cards beneath the top card. | Repeated slivers of gold on the exposed edges distracted from the card in play. |
| 2026-12-18 | Show the next card's crest and trim at full brightness as soon as the top card moves. | Only the covered edges should look muted. The gold should stay bright until the card is covered again. |
| 2026-12-18 | Write all packs for UK players, with more UK and European material and a few widely recognised US references. | Players should be able to tackle the quiz without following US domestic leagues, local television or awards coverage. |
| 2026-12-18 | Show the active deck name in place of "Questions" on the front of each card. | Players can see which pack they are playing without opening Game setup. |
| 2026-12-18 | Use smaller, regular-weight category labels with more space on either side. | Longer names such as Geography and Entertainment need clear separation beneath the category pieces. |
| 2026-12-18 | Make Reset to defaults a raised button beneath the difficulty slider. | The text link was easy to miss beside the other game controls. |
| 2026-12-18 | Set difficulty only with the two slider handles and show live percentages beside Easy, Medium and Hard. | Each adjustment transfers points between neighbouring levels, so the mix always totals 100% and needs no separate total. |
| 2026-12-18 | Combine the live card count and Start action in one full-width button, such as "Start 600-card deck". | Players see how many cards they will get at the point they start the game. |
| 2026-12-18 | Keep green felt as the default and offer burgundy, midnight blue and charcoal felt, dark walnut and light oak. | Players can choose a different colour or switch from felt to wood without changing the question pack. |
| 2026-12-18 | Put textured table swatches in Game setup. | Players can compare finishes without adding another control to the playing table. |
| 2026-12-18 | Remember the table on this device across refreshes and pack changes. | Players can keep their preferred finish when starting a new game. |
| 2026-12-18 | Apply the table finish immediately and keep it when setup closes or the deck settings are reset. | Players can change the table mid-game without losing their place or starting a fresh deck. |
| 2026-12-18 | Add a soft vignette around the screen edges on dark walnut and light oak. | Darkening the outer grain draws attention towards the cards while keeping the centre of the table bright. |
| 2026-12-18 | Give the walnut discard tray a bottle-green felt insert and the oak tray a midnight-blue insert, each within a bevelled wood rim. | The contrasting felt makes each wood table feel like a purpose-built card table while keeping the discarded cards easy to read. |
| 2026-12-18 | Add a tight contact shadow and a softer down-right cast shadow beneath the full card stack. | Give the deck more weight against the table without increasing the shadows between individual cards. |
| 2026-12-18 | Mark all six questions as played when the answers are revealed. | Skipping a card without flipping it leaves the questions unplayed. |
| 2026-12-18 | Include played questions by default and offer a filter in Game setup. | Players can avoid repeats on this device without reducing the default deck size. |
| 2026-12-18 | Tap a sand timer to start a configurable countdown that shakes and sounds when time runs out. | The reader can finish asking the question before starting the clock. |
| 2026-12-18 | Give The Great British Pub Quiz and Christmas 80 cards each. | Match the size and six-category format of the other themed packs. |
| 2026-12-18 | Put a larger sand timer in an open circle at the bottom right, without the raised button background. | Make the countdown easier to see and keep it separate from Shuffle deck. |
| 2026-12-18 | Remove the timer's circular border and make the countdown smaller. | Keep the hourglass prominent and the numbers secondary. |
| 2026-12-18 | Replace the countdown with “Time’s up!” when the timer expires. | A single line keeps the hourglass the same size and avoids showing 0:00 alongside the message. |
