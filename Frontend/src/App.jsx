import { useState, useRef, useEffect, useCallback } from 'react'
import './App.css'

import { HISTORY } from './utils/constants'
import { fmt } from './utils/helpers'
import { getAnswerAPI, clearCacheAPI } from './api/ragApi'

import AddFilesModal from './components/modals/AddFilesModal'
import ClearCacheModal from './components/modals/ClearCacheModal'
import PdfViewerModal from './components/modals/PdfViewerModal'

import Sidebar from './components/chat/Sidebar'
import Topbar from './components/chat/Topbar'
import WelcomeScreen from './components/chat/WelcomeScreen'
import MessageList from './components/chat/MessageList'
import ChatInput from './components/chat/ChatInput'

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
  const [pdfChunkId, setPdfChunkId]         = useState(null)
  
  const streamRef = useRef(null)

  // Close modals on Escape
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') { 
        setShowAddFiles(false); 
        setShowClearCache(false); 
        setPdfChunkId(null); 
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const streamText = useCallback((fullText, msgId, sources = []) => {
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
        setMessages(prev => prev.map(m => m.id === msgId ? { ...m, streaming: false, sources: sources } : m))
      }
    }, 28)
  }, [])

  const sendMessage = useCallback(async () => {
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
    
    try {
      const data = await getAnswerAPI(text);
      
      let reply = "Sorry, I couldn't get an answer.";
      let chunkId = null;
      
      if (data && data.Predicted) {
        if (data.Predicted.answer) {
          reply = data.Predicted.answer;
        }
        if (data.Predicted.metadata && data.Predicted.metadata.chunk_id !== undefined) {
          chunkId = data.Predicted.metadata.chunk_id;
        }
      }
      
      setIsTyping(false)
      const botId = Date.now() + 1
      const sources = (chunkId !== null && chunkId !== "N/A" && !isNaN(Number(chunkId))) ? [{ label: 'Source Document', page: 'Ref', chunk_id: Number(chunkId) }] : [];
      setMessages(prev => [...prev, { id: botId, role: 'bot', text: '', time: fmt(new Date()), streaming: true, sources }])
      streamText(reply, botId, sources)
    } catch (err) {
      setIsTyping(false)
      const botId = Date.now() + 1
      setMessages(prev => [...prev, { id: botId, role: 'bot', text: "Error connecting to backend.", time: fmt(new Date()), streaming: false }])
    }
  }, [input, isTyping, streaming, streamText])

  const clearChat = () => {
    setMessages([])
    clearInterval(streamRef.current)
    setIsTyping(false)
    setStreaming(false)
  }

  const handleClearCacheConfirm = async () => {
    try {
      await clearCacheAPI();
    } catch (err) { console.error(err); }
    setStoredFiles([])
    setShowClearCache(false)
    setCacheCleared(true)
    setTimeout(() => setCacheCleared(false), 3000)
  }

  const handleSuggestion = (sug) => {
    setInput(sug.title + ': ')
    document.getElementById('chat-input')?.focus()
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
      <PdfViewerModal chunkId={pdfChunkId} onClose={() => setPdfChunkId(null)} />

      {/* ── Toast notification ─────────────────────── */}
      {cacheCleared && (
        <div className="toast">✅ Cache cleared successfully!</div>
      )}

      {/* ── Sidebar ─────────────────────────────────── */}
      <Sidebar 
        history={history} 
        setHistory={setHistory} 
        storedFiles={storedFiles} 
        setShowAddFiles={setShowAddFiles} 
        clearChat={clearChat} 
      />

      {/* ── Main chat ─────────────────────────────── */}
      <div className="chat-main">
        <Topbar 
          storedFiles={storedFiles} 
          setShowAddFiles={setShowAddFiles} 
          setShowClearCache={setShowClearCache} 
        />

        <div className="messages-wrapper">
          {messages.length === 0 ? (
            <WelcomeScreen handleSuggestion={handleSuggestion} />
          ) : (
            <MessageList 
              messages={messages} 
              isTyping={isTyping} 
              setPdfChunkId={setPdfChunkId} 
            />
          )}
        </div>

        <ChatInput 
          input={input}
          setInput={setInput}
          sendMessage={sendMessage}
          isTyping={isTyping}
          streaming={streaming}
          setShowAddFiles={setShowAddFiles}
        />

      </div>
    </div>
  )
}
