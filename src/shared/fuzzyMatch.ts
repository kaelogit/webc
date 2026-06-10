/** Simple subsequence fuzzy match — lower score is better; null = no match. */
export function fuzzyMatch(query: string, text: string): number | null {
  const q = query.trim().toLowerCase()
  if (!q) return 0
  const t = text.toLowerCase()
  let qi = 0
  let score = 0
  let lastIndex = -1
  for (let i = 0; i < t.length && qi < q.length; i++) {
    if (t[i] === q[qi]) {
      score += i - lastIndex - 1
      if (lastIndex === i - 1) score -= 1
      lastIndex = i
      qi++
    }
  }
  return qi === q.length ? score + t.length * 0.01 : null
}
