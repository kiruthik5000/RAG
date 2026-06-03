import React, { useRef, useEffect } from 'react'

export default function ChatInput({ input, setInput, sendMessage, isTyping, streaming, setShowAddFiles }) {
  const textareaRef = useRef(null)

  useEffect(() => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = Math.min(ta.scrollHeight, 180) + 'px'
  }, [input])

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  return (
    <div className="input-area">
      <div className="input-container">
        <div className="input-box">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask anything about your documents…"
            rows={1}
            id="chat-input"
          />
          <div className="input-actions">
            <button className="attach-btn" title="Add file" onClick={() => setShowAddFiles(true)}>📎</button>
            <button
              className="send-btn"
              onClick={sendMessage}
              disabled={!input.trim() || isTyping || streaming}
              title="Send"
            >
              ➤
            </button>
          </div>
        </div>
        <div className="input-hint">
          <kbd>Enter</kbd> to send &nbsp;·&nbsp; <kbd>Shift+Enter</kbd> for new line
        </div>
      </div>
    </div>
  )
}
