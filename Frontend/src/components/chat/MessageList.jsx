import React, { useEffect, useRef } from 'react'
import { renderText } from '../../utils/helpers'

export default function MessageList({ messages, isTyping, setPdfChunkId }) {
  const messagesEndRef = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  return (
    <div className="messages-inner">
      <div className="date-divider">Today</div>
      {messages.map(msg => (
        <div key={msg.id} className={`msg-row ${msg.role}`}>
          <div className={`msg-avatar ${msg.role === 'bot' ? 'bot' : 'user-av'}`}>
            {msg.role === 'bot' ? '🧠' : 'U'}
          </div>
          <div className="msg-content">
            <div className={`bubble ${msg.role === 'bot' ? 'bot' : 'user-b'}`}>
              {String(msg.text || '').split('\n').map((line, i) => (
                <span key={i}>
                  {renderText(line)}
                  {i < String(msg.text || '').split('\n').length - 1 && <br />}
                </span>
              ))}
              {msg.streaming && <span className="stream-cursor" />}
            </div>
            {msg.sources && !msg.streaming && (
              <div className="sources">
                {msg.sources.map((s, i) => (
                  <span 
                    key={i} 
                    className="source-chip" 
                    style={{ animationDelay: `${i * 100}ms` }}
                    onClick={() => s.chunk_id ? setPdfChunkId(s.chunk_id) : null}
                  >
                    📎 {s.label} · {s.page}
                  </span>
                ))}
              </div>
            )}
            <span className="msg-time">{msg.time}</span>
          </div>
        </div>
      ))}

      {isTyping && (
        <div className="msg-row typing-row">
          <div className="msg-avatar bot">🧠</div>
          <div className="msg-content">
            <div className="bubble bot">
              <div className="typing-bubble">
                <div className="typing-dot" />
                <div className="typing-dot" />
                <div className="typing-dot" />
              </div>
            </div>
          </div>
        </div>
      )}
      <div ref={messagesEndRef} />
    </div>
  )
}
