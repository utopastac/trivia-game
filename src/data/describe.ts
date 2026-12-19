import type { TriviaCardData } from './cards'
import standard from './describe-standard.json'
import children from './describe-children.json'

export const PROMPT_LABELS = ['People', 'Places', 'Things', 'Nature', 'Actions', 'Wildcard'] as const

export const DESCRIBE_PACKS = [
  { id: 'standard', name: 'Standard', theme: 'describe-standard', rows: standard },
  { id: 'children', name: 'Children aged 7 to 12', theme: 'describe-children', rows: children },
] as const

export type DescribePack = typeof DESCRIBE_PACKS[number]
export type GameCard = TriviaCardData | { id: string; prompts: string[] }
