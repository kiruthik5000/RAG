import React from 'react'

export default function Sidebar({ history, setHistory, storedFiles, setShowAddFiles, clearChat }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="logo-icon">🧠</div>
          <div>
            <div className="logo-text">RAG Assistant</div>
            <div className="logo-sub">AI · Powered</div>
          </div>
        </div>
        <button className="new-chat-btn" onClick={clearChat}>✦ New Chat</button>
      </div>

      <div className="sidebar-section-title">Recent Chats</div>
      <div className="chat-history">
        {history.map((h, i) => (
          <div
            key={h.id}
            className={`history-item ${h.active ? 'active' : ''}`}
            style={{ animationDelay: `${i * 40}ms` }}
            onClick={() => setHistory(prev => prev.map(x => ({ ...x, active: x.id === h.id })))}
          >
            <span className="icon">💬</span>
            <span>{h.label}</span>
          </div>
        ))}
      </div>

      {storedFiles.length > 0 && (
        <div className="sidebar-kb">
          <div className="sidebar-section-title">Knowledge Base</div>
          <div className="kb-count" onClick={() => setShowAddFiles(true)}>
            <span>📚</span> {storedFiles.length} file{storedFiles.length > 1 ? 's' : ''} indexed
          </div>
        </div>
      )}

      <div className="sidebar-footer">
        <div className="user-card">
          <div className="avatar">U</div>
          <div className="user-info">
            <div className="user-name">You</div>
            <div className="user-status"><span className="status-dot" /> Online</div>
          </div>
        </div>
      </div>
    </aside>
  )
}
