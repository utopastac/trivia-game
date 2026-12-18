export interface Category {
  name: string
  abbr: string
  color: string
}

export const CATEGORIES: Category[] = [
  { name: 'Geography',        abbr: 'G',  color: '#6292FA' },
  { name: 'Entertainment',    abbr: 'E',  color: '#EC4899' },
  { name: 'History',          abbr: 'H',  color: '#EAB308' },
  { name: 'Art & Literature', abbr: 'AL', color: '#6922E3' },
  { name: 'Science & Nature', abbr: 'SN', color: '#16A34A' },
  { name: 'Sports & Leisure', abbr: 'SL', color: '#FF8A4D' },
]
