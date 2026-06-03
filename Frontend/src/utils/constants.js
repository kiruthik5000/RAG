export const SUGGESTIONS = [
  { icon: '📄', title: 'Summarize Documents', desc: 'Get concise summaries from your knowledge base' },
  { icon: '🔍', title: 'Search Knowledge', desc: 'Find relevant info across all indexed files' },
  { icon: '💡', title: 'Ask a Question', desc: 'Chat naturally with your data in plain English' },
  { icon: '📊', title: 'Analyze & Compare', desc: 'Extract insights and comparisons from docs' },
]

export const HISTORY = [
  { id: 1, label: 'Quarterly Report Analysis', active: true },
  { id: 2, label: 'Product Roadmap Q3' },
  { id: 3, label: 'Legal Contract Review' },
  { id: 4, label: 'Customer Feedback Summary' },
]

export const MOCK_SOURCES = [
  { label: 'report_q2.pdf', page: 'p.12' },
  { label: 'strategy.docx', page: 'p.3' },
  { label: 'data_2024.csv', page: 'row 42' },
]

export const BOT_REPLIES = [
  "Based on the indexed documents, here's what I found: The quarterly report indicates a **23% increase** in revenue compared to the previous period. Key drivers include improved customer retention and new market segments.",
  "Great question! According to the knowledge base, there are **three main factors** to consider:\n\n1. Market positioning — your current share is 18%\n2. Competitive landscape — two major entrants in Q3\n3. Product differentiation — feature gap identified in user research",
  "I analyzed the relevant documents and here's a concise summary:\n\nThe strategy document outlines a phased approach with milestones in June, September, and December. Resource allocation favors engineering (40%) followed by marketing (30%).",
  "Interesting! The data shows a clear correlation between customer satisfaction scores and renewal rates. Documents referencing this topic span **6 files** in your knowledge base.",
]

export const FILE_ICONS = {
  pdf: '📄', doc: '📝', docx: '📝', txt: '📃',
  csv: '📊', xlsx: '📊', xls: '📊',
  png: '🖼', jpg: '🖼', jpeg: '🖼',
  json: '🗂', md: '📋',
}
