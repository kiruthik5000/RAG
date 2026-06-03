import { useState, useRef, useEffect, useCallback } from 'react'
import './App.css'

/* ── Helpers ─────────────────────────────────────────── */
const fmt = (d) =>
  d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

const FILE_ICONS = {
  pdf: '📄', doc: '📝', docx: '📝', txt: '📃',
  csv: '📊', xlsx: '📊', xls: '📊',
  png: '🖼', jpg: '🖼', jpeg: '🖼',
  json: '🗂', md: '📋',
}
const fileIcon = (name) => {
  const ext = name.split('.').pop().toLowerCase()
  return FILE_ICONS[ext] || '📁'
}
const fmtSize = (bytes) => {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1048576).toFixed(1) + ' MB'
}

const SUGGESTIONS = [
  { icon: '📄', title: 'Summarize Documents', desc: 'Get concise summaries from your knowledge base' },
  { icon: '🔍', title: 'Search Knowledge', desc: 'Find relevant info across all indexed files' },
  { icon: '💡', title: 'Ask a Question', desc: 'Chat naturally with your data in plain English' },
  { icon: '📊', title: 'Analyze & Compare', desc: 'Extract insights and comparisons from docs' },
]

const HISTORY = [
  { id: 1, label: 'Quarterly Report Analysis', active: true },
  { id: 2, label: 'Product Roadmap Q3' },
  { id: 3, label: 'Legal Contract Review' },
  { id: 4, label: 'Customer Feedback Summary' },
]

const MOCK_SOURCES = [
  { label: 'report_q2.pdf', page: 'p.12' },
  { label: 'strategy.docx', page: 'p.3' },
  { label: 'data_2024.csv', page: 'row 42' },
]

const BOT_REPLIES = [
  "Based on the indexed documents, here's what I found: The quarterly report indicates a **23% increase** in revenue compared to the previous period. Key drivers include improved customer retention and new market segments.",
  "Great question! According to the knowledge base, there are **three main factors** to consider:\n\n1. Market positioning — your current share is 18%\n2. Competitive landscape — two major entrants in Q3\n3. Product differentiation — feature gap identified in user research",
  "I analyzed the relevant documents and here's a concise summary:\n\nThe strategy document outlines a phased approach with milestones in June, September, and December. Resource allocation favors engineering (40%) followed by marketing (30%).",
  "Interesting! The data shows a clear correlation between customer satisfaction scores and renewal rates. Documents referencing this topic span **6 files** in your knowledge base.",
]

/* ════════════════════════════════════════════════════════ */
/*  Add Files Modal                                         */
/* ════════════════════════════════════════════════════════ */
function AddFilesModal({ onClose, storedFiles, setStoredFiles }) {
  const [dragging, setDragging]   = useState(false)
  const [uploading, setUploading] = useState(false)
  const [staged, setStaged]       = useState([])       // files staged in this session
  const [uploadDone, setUploadDone] = useState(false)
  const fileInputRef = useRef(null)

  const addFiles = (fileList) => {
    const incoming = Array.from(fileList).map(f => ({
      id: Date.now() + Math.random(),
      name: f.name,
      size: f.size,
      type: f.type,
      file: f,
      status: 'ready',   // ready | uploading | done | error
      progress: 0,
    }))
    setStaged(prev => [...prev, ...incoming])
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    addFiles(e.dataTransfer.files)
  }

  const removeStaged = (id) => setStaged(prev => prev.filter(f => f.id !== id))

  const simulateUpload = () => {
    if (staged.length === 0) return
    setUploading(true)
    setUploadDone(false)

    // Mark all as uploading
    setStaged(prev => prev.map(f => ({ ...f, status: 'uploading', progress: 0 })))

    staged.forEach((file, idx) => {
      let prog = 0
      const interval = setInterval(() => {
        prog += Math.floor(Math.random() * 18) + 6
        if (prog >= 100) {
          prog = 100
          clearInterval(interval)
          setStaged(prev => prev.map(f => f.id === file.id ? { ...f, status: 'done', progress: 100 } : f))

          // When last file finishes
          if (idx === staged.length - 1) {
            setTimeout(() => {
              setStoredFiles(prev => [
                ...prev,
                ...staged.map(f => ({
                  id: f.id,
                  name: f.name,
                  size: f.size,
                  addedAt: new Date().toLocaleString(),
                }))
              ])
              setUploading(false)
              setUploadDone(true)
              setStaged([])
            }, 400)
          }
        } else {
          setStaged(prev => prev.map(f => f.id === file.id ? { ...f, progress: prog } : f))
        }
      }, 60 + idx * 20)
    })
  }

  const removeStored = (id) => setStoredFiles(prev => prev.filter(f => f.id !== id))

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal add-files-modal" onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="modal-header">
          <div className="modal-title">
            <span className="modal-title-icon">📁</span>
            <div>
              <div className="modal-title-text">Add Files</div>
              <div className="modal-title-sub">Upload documents to your knowledge base</div>
            </div>
          </div>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {/* Drop zone */}
        <div
          className={`drop-zone ${dragging ? 'dragging' : ''}`}
          onDragOver={e => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.txt,.csv,.xlsx,.json,.md"
            style={{ display: 'none' }}
            onChange={e => addFiles(e.target.files)}
          />
          <div className="drop-icon">{dragging ? '📂' : '☁'}</div>
          <div className="drop-title">{dragging ? 'Drop files here' : 'Drag & drop files'}</div>
          <div className="drop-sub">or <span className="drop-link">browse</span> · PDF, DOCX, TXT, CSV, XLSX, JSON, MD</div>
        </div>

        {/* Staged files */}
        {staged.length > 0 && (
          <div className="file-section">
            <div className="file-section-title">Staged ({staged.length})</div>
            <div className="file-list">
              {staged.map(f => (
                <div key={f.id} className={`file-item ${f.status}`}>
                  <span className="file-item-icon">{fileIcon(f.name)}</span>
                  <div className="file-item-info">
                    <span className="file-item-name">{f.name}</span>
                    <span className="file-item-meta">{fmtSize(f.size)}</span>
                    {f.status === 'uploading' && (
                      <div className="progress-bar-wrap">
                        <div className="progress-bar" style={{ width: f.progress + '%' }} />
                      </div>
                    )}
                  </div>
                  <div className="file-item-right">
                    {f.status === 'ready'     && <button className="file-remove-btn" onClick={() => removeStaged(f.id)}>✕</button>}
                    {f.status === 'uploading' && <span className="file-status uploading">{f.progress}%</span>}
                    {f.status === 'done'      && <span className="file-status done">✓</span>}
                  </div>
                </div>
              ))}
            </div>
            <button
              className="upload-btn"
              onClick={simulateUpload}
              disabled={uploading}
            >
              {uploading ? '⏳ Uploading…' : `⬆ Upload ${staged.length} file${staged.length > 1 ? 's' : ''}`}
            </button>
          </div>
        )}

        {uploadDone && (
          <div className="upload-success">
            ✅ Files successfully added to your knowledge base!
          </div>
        )}

        {/* Stored files */}
        {storedFiles.length > 0 && (
          <div className="file-section">
            <div className="file-section-title">Knowledge Base ({storedFiles.length} files)</div>
            <div className="file-list stored">
              {storedFiles.map(f => (
                <div key={f.id} className="file-item done">
                  <span className="file-item-icon">{fileIcon(f.name)}</span>
                  <div className="file-item-info">
                    <span className="file-item-name">{f.name}</span>
                    <span className="file-item-meta">{fmtSize(f.size)} · Added {f.addedAt}</span>
                  </div>
                  <button className="file-remove-btn" onClick={() => removeStored(f.id)}>🗑</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {storedFiles.length === 0 && staged.length === 0 && !uploadDone && (
          <div className="empty-kb">
            <span>📭</span>
            <span>No files in knowledge base yet. Upload files above to get started.</span>
          </div>
        )}

      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════ */
/*  Clear Cache Confirm Modal                               */
/* ════════════════════════════════════════════════════════ */
function ClearCacheModal({ onClose, onConfirm }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal confirm-modal" onClick={e => e.stopPropagation()}>
        <div className="confirm-icon">🗑</div>
        <h3 className="confirm-title">Clear Cache?</h3>
        <p className="confirm-desc">
          This will permanently delete all cached embeddings, vector indexes,
          and temporary data. Your source files will remain safe.
        </p>
        <div className="confirm-warning">
          ⚠ This action cannot be undone.
        </div>
        <div className="confirm-actions">
          <button className="confirm-cancel" onClick={onClose}>Cancel</button>
          <button className="confirm-ok" onClick={onConfirm}>Yes, Clear Cache</button>
        </div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════ */
/*  Main App                                                */
/* ════════════════════════════════════════════════════════ */
export default function App() {
  const [messages, setMessages]       = useState([])
  const [input, setInput]             = useState('')
  const [isTyping, setIsTyping]       = useState(false)
  const [streaming, setStreaming]     = useState(false)
  const [history, setHistory]         = useState(HISTORY)
  const [showAddFiles, setShowAddFiles]     = useState(false)
  const [showClearCache, setShowClearCache] = useState(false)
  const [storedFiles, setStoredFiles]       = useState([])
  const [cacheCleared, setCacheCleared]     = useState(false)
  const messagesEndRef = useRef(null)
  const textareaRef    = useRef(null)
  const streamRef      = useRef(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  useEffect(() => {
    const ta = textareaRef.current
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = Math.min(ta.scrollHeight, 180) + 'px'
  }, [input])

  // Close modals on Escape
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') { setShowAddFiles(false); setShowClearCache(false) }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const streamText = useCallback((fullText, msgId) => {
    let i = 0
    setStreaming(true)
    clearInterval(streamRef.current)
    streamRef.current = setInterval(() => {
      i += Math.floor(Math.random() * 4) + 1
      const chunk = fullText.slice(0, i)
      setMessages(prev => prev.map(m => m.id === msgId ? { ...m, text: chunk, streaming: i < fullText.length } : m))
      if (i >= fullText.length) {
        clearInterval(streamRef.current)
        setStreaming(false)
        setMessages(prev => prev.map(m => m.id === msgId ? { ...m, streaming: false, sources: MOCK_SOURCES } : m))
      }
    }, 28)
  }, [])

  const sendMessage = useCallback(() => {
    const text = input.trim()
    if (!text || isTyping || streaming) return
    const userMsg = { id: Date.now(), role: 'user', text, time: fmt(new Date()) }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setHistory(prev => [
      { id: Date.now(), label: text.slice(0, 32) + (text.length > 32 ? '…' : ''), active: true },
      ...prev.map(h => ({ ...h, active: false })),
    ])
    setIsTyping(true)
    const delay = 900 + Math.random() * 700
    setTimeout(() => {
      setIsTyping(false)
      const reply = BOT_REPLIES[Math.floor(Math.random() * BOT_REPLIES.length)]
      const botId = Date.now() + 1
      setMessages(prev => [...prev, { id: botId, role: 'bot', text: '', time: fmt(new Date()), streaming: true }])
      streamText(reply, botId)
    }, delay)
  }, [input, isTyping, streaming, streamText])

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  const handleSuggestion = (sug) => {
    setInput(sug.title + ': ')
    textareaRef.current?.focus()
  }

  const clearChat = () => {
    setMessages([])
    clearInterval(streamRef.current)
    setIsTyping(false)
    setStreaming(false)
  }

  const handleClearCacheConfirm = () => {
    setStoredFiles([])
    setShowClearCache(false)
    setCacheCleared(true)
    setTimeout(() => setCacheCleared(false), 3000)
  }

  const renderText = (text) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g)
    return parts.map((p, i) =>
      p.startsWith('**') && p.endsWith('**')
        ? <strong key={i}>{p.slice(2, -2)}</strong>
        : p
    )
  }

  return (
    <div className="app">

      {/* ── Modals ─────────────────────────────────── */}
      {showAddFiles && (
        <AddFilesModal
          onClose={() => setShowAddFiles(false)}
          storedFiles={storedFiles}
          setStoredFiles={setStoredFiles}
        />
      )}
      {showClearCache && (
        <ClearCacheModal
          onClose={() => setShowClearCache(false)}
          onConfirm={handleClearCacheConfirm}
        />
      )}

      {/* ── Toast notification ─────────────────────── */}
      {cacheCleared && (
        <div className="toast">✅ Cache cleared successfully!</div>
      )}

      {/* ── Sidebar ─────────────────────────────────── */}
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

        {/* Sidebar KB summary */}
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

      {/* ── Main chat ─────────────────────────────── */}
      <div className="chat-main">

        {/* Topbar */}
        <div className="topbar">
          <div className="topbar-left">
            <div className="model-badge">
              <span className="model-dot" />
              RAG · Gemini 1.5
            </div>
          </div>
          <div className="topbar-right">
            <button className="topbar-action-btn add-files-btn" onClick={() => setShowAddFiles(true)}>
              <span>📁</span> Add Files
              {storedFiles.length > 0 && <span className="file-count-badge">{storedFiles.length}</span>}
            </button>
            <button className="topbar-action-btn clear-cache-btn" onClick={() => setShowClearCache(true)}>
              <span>🗑</span> Clear Cache
            </button>
            <button className="icon-btn" title="Settings">⚙</button>
            <button className="icon-btn" title="Export">↗</button>
          </div>
        </div>

        {/* Messages */}
        <div className="messages-wrapper">
          <div className="messages-inner">
            {messages.length === 0 ? (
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
            ) : (
              <>
                <div className="date-divider">Today</div>
                {messages.map(msg => (
                  <div key={msg.id} className={`msg-row ${msg.role}`}>
                    <div className={`msg-avatar ${msg.role === 'bot' ? 'bot' : 'user-av'}`}>
                      {msg.role === 'bot' ? '🧠' : 'U'}
                    </div>
                    <div className="msg-content">
                      <div className={`bubble ${msg.role === 'bot' ? 'bot' : 'user-b'}`}>
                        {msg.text.split('\n').map((line, i) => (
                          <span key={i}>
                            {renderText(line)}
                            {i < msg.text.split('\n').length - 1 && <br />}
                          </span>
                        ))}
                        {msg.streaming && <span className="stream-cursor" />}
                      </div>
                      {msg.sources && (
                        <div className="sources">
                          {msg.sources.map((s, i) => (
                            <span key={i} className="source-chip" style={{ animationDelay: `${i * 60}ms` }}>
                              📎 {s.label} · {s.page}
                            </span>
                          ))}
                        </div>
                      )}
                      <span className="msg-time">{msg.time}</span>
                    </div>
                  </div>
                ))}
              </>
            )}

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
        </div>

        {/* Input */}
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

      </div>
    </div>
  )
}
