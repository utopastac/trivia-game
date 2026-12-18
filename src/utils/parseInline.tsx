import type { ReactNode } from 'react'

/** Parses **bold** and *italic* markers into React elements. */
export function parseInline(text: string): ReactNode {
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g
  const parts: ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index))
    }
    const raw = match[0]
    if (raw.startsWith('**')) {
      parts.push(<strong key={match.index}>{raw.slice(2, -2)}</strong>)
    } else {
      parts.push(<em key={match.index}>{raw.slice(1, -1)}</em>)
    }
    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex))
  }

  return parts.length === 1 && typeof parts[0] === 'string' ? parts[0] : <>{parts}</>
}
