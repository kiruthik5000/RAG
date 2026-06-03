import React from 'react'
import { SUGGESTIONS } from '../../utils/constants'

export default function WelcomeScreen({ handleSuggestion }) {
  return (
    <div className="welcome">
      <div className="welcome-orb">🧠</div>
      <h2>RAG Chatbot</h2>
      <p>
        Ask anything about your documents. I'll search the knowledge base
        and deliver precise, cited answers instantly.
      </p>
      <div className="suggestions">
        {SUGGESTIONS.map((s, i) => (
          <div
            key={i}
            className="suggestion-card"
            style={{ animationDelay: `${i * 80}ms` }}
            onClick={() => handleSuggestion(s)}
          >
            <div className="sug-icon">{s.icon}</div>
            <div className="sug-title">{s.title}</div>
            <div className="sug-desc">{s.desc}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
