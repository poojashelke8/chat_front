import React, { useEffect, useState, useRef, useCallback } from 'react'
import axios from 'axios'

// Change this line
// const curr_user_id = 1

// To read from URL or prop
const curr_user_id = parseInt(new URLSearchParams(window.location.search).get('user')) || 1

const Chat_screen = ({ receiverId, receiverName = 'User' }) => {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [wsStatus, setWsStatus] = useState('disconnected') // 'connecting' | 'connected' | 'disconnected'
  const wsRef = useRef(null)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  // Scroll to bottom whenever messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Load previous messages
  useEffect(() => {
    if (!receiverId) return

    const fetchMessages = async () => {
      try {
        const res = await axios.get(`http://127.0.0.1:8002/${curr_user_id}/${receiverId}`)
        setMessages(
          res.data.details.map((msg) => ({
            id: msg.id,
            content: msg.content,
            sender_id: msg.sender_id,
            timestamp: msg.created_at || null,
          }))
        )
      } catch (err) {
        console.error('Failed to load messages:', err)
      }
    }

    fetchMessages()
  }, [receiverId])

  // WebSocket connection
  const receiverIdRef = useRef(receiverId)
  useEffect(() => {
  receiverIdRef.current = receiverId
}, [receiverId])

  useEffect(() => {
    if (!curr_user_id) return

    setWsStatus('connecting')
    const ws = new WebSocket(`ws://localhost:8002/ws/${curr_user_id}`)
    wsRef.current = ws

    ws.onopen = () => setWsStatus('connected')

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      if (data.error) {
        console.error('WS error from server:', data.error)
        return
      }
      // Only show messages from the current chat partner
      if  (Number(data.sender_id) === Number(receiverIdRef.current)) {
      // (data.sender_id === receiverId) {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now(),
            content: data.message || data.content,
            sender_id: data.sender_id,
            timestamp: new Date().toISOString(),
          },
        ])
      }
    }

    ws.onclose = () => setWsStatus('disconnected')
    ws.onerror = () => setWsStatus('disconnected')

    return () => ws.close()
  }, [curr_user_id])

  const sendMessage = useCallback(() => {
    const text = input.trim()
    if (!text || !receiverId) return
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return

    const payload = {
      type: 'direct',
      receiver_id: receiverId,
      content: text,
    }

    wsRef.current.send(JSON.stringify(payload))

    // Optimistically add own message
    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        content: text,
        sender_id: curr_user_id,
        timestamp: new Date().toISOString(),
      },
    ])

    setInput('')
    inputRef.current?.focus()
  }, [input, receiverId])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const formatTime = (ts) => {
    if (!ts) return ''
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const initials = receiverName
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  const statusColor = {
    connected: '#22c55e',
    connecting: '#f59e0b',
    disconnected: '#94a3b8',
  }[wsStatus]

  const statusLabel = {
    connected: 'Online',
    connecting: 'Connecting…',
    disconnected: 'Offline',
  }[wsStatus]

  if (!receiverId) {
    return (
      <div style={styles.empty}>
        <div style={styles.emptyIcon}>💬</div>
        <p style={styles.emptyText}>Select a conversation to start chatting</p>
      </div>
    )
  }

  return (
    <div style={styles.wrap}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.avatar}>{initials}</div>
        <div style={styles.headerInfo}>
          <span style={styles.headerName}>{receiverName}</span>
          <div style={styles.statusRow}>
            <span style={{ ...styles.dot, background: statusColor }} />
            <span style={styles.statusTxt}>{statusLabel}</span>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div style={styles.messages}>
        {messages.length === 0 && (
          <div style={styles.systemMsg}>No messages yet — say hello!</div>
        )}

        {messages.map((msg) => {
          const isMine = msg.sender_id === curr_user_id
          return (
            <div key={msg.id} style={{ ...styles.msgRow, justifyContent: isMine ? 'flex-end' : 'flex-start' }}>
              {!isMine && <div style={{ ...styles.avatar, ...styles.smallAvatar }}>{initials}</div>}
              <div style={{ maxWidth: '65%' }}>
                <div style={isMine ? styles.bubbleMine : styles.bubbleTheirs}>
                  {msg.content}
                </div>
                {msg.timestamp && (
                  <div style={{ ...styles.meta, textAlign: isMine ? 'right' : 'left' }}>
                    {formatTime(msg.timestamp)}
                  </div>
                )}
              </div>
            </div>
          )
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <div style={styles.inputArea}>
        <textarea
          ref={inputRef}
          style={styles.textarea}
          placeholder={wsStatus === 'connected' ? 'Type a message…' : 'Waiting for connection…'}
          value={input}
          onChange={(e) => {
            setInput(e.target.value)
            e.target.style.height = 'auto'
            e.target.style.height = Math.min(e.target.scrollHeight, 100) + 'px'
          }}
          onKeyDown={handleKeyDown}
          disabled={wsStatus !== 'connected'}
          rows={1}
        />
        <button
          style={{
            ...styles.sendBtn,
            opacity: wsStatus === 'connected' && input.trim() ? 1 : 0.45,
            cursor: wsStatus === 'connected' && input.trim() ? 'pointer' : 'not-allowed',
          }}
          onClick={sendMessage}
          disabled={wsStatus !== 'connected' || !input.trim()}
          aria-label="Send"
        >
          <SendIcon />
        </button>
      </div>
    </div>
  )
}

const SendIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="22" y1="2" x2="11" y2="13" />
    <polygon points="22 2 15 22 11 13 2 9 22 2" />
  </svg>
)

const styles = {
  wrap: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    maxHeight: '100vh',
    background: '#ffffff',
    fontFamily: 'Inter, system-ui, sans-serif',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    padding: '12px 16px',
    borderBottom: '1px solid #f1f5f9',
    background: '#ffffff',
    flexShrink: 0,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: '50%',
    background: '#ede9fe',
    color: '#6d28d9',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 13,
    fontWeight: 600,
    flexShrink: 0,
  },
  smallAvatar: {
    width: 28,
    height: 28,
    fontSize: 11,
    alignSelf: 'flex-end',
    marginBottom: 4,
  },
  headerInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  },
  headerName: {
    fontSize: 15,
    fontWeight: 600,
    color: '#0f172a',
  },
  statusRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: '50%',
    flexShrink: 0,
  },
  statusTxt: {
    fontSize: 12,
    color: '#94a3b8',
  },
  messages: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    background: '#f8fafc',
  },
  msgRow: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: 8,
  },
  bubbleMine: {
    background: '#6d28d9',
    color: '#ffffff',
    padding: '9px 14px',
    borderRadius: '16px 16px 4px 16px',
    fontSize: 14,
    lineHeight: 1.5,
    wordBreak: 'break-word',
  },
  bubbleTheirs: {
    background: '#ffffff',
    color: '#0f172a',
    padding: '9px 14px',
    borderRadius: '16px 16px 16px 4px',
    fontSize: 14,
    lineHeight: 1.5,
    border: '1px solid #e2e8f0',
    wordBreak: 'break-word',
  },
  meta: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 3,
    paddingLeft: 2,
    paddingRight: 2,
  },
  inputArea: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: 8,
    padding: '10px 12px',
    borderTop: '1px solid #f1f5f9',
    background: '#ffffff',
    flexShrink: 0,
  },
  textarea: {
    flex: 1,
    resize: 'none',
    border: '1px solid #e2e8f0',
    borderRadius: 12,
    padding: '9px 12px',
    fontSize: 14,
    fontFamily: 'Inter, system-ui, sans-serif',
    color: '#0f172a',
    background: '#f8fafc',
    maxHeight: 100,
    lineHeight: 1.5,
    outline: 'none',
    transition: 'border-color 0.15s',
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: '50%',
    background: '#6d28d9',
    color: '#ffffff',
    border: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    transition: 'opacity 0.15s',
  },
  systemMsg: {
    textAlign: 'center',
    fontSize: 12,
    color: '#94a3b8',
    padding: '8px 0',
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100vh',
    gap: 12,
    background: '#f8fafc',
  },
  emptyIcon: {
    fontSize: 40,
  },
  emptyText: {
    fontSize: 14,
    color: '#94a3b8',
  },
}

export default Chat_screen























// import React,{useEffect, useState} from 'react'
// import axios from 'axios';

// const Chat_screen = ({ receiverId }) => {
//   const curr_user_id = 1;
//   const[messages,setMessages] = useState([])




//     useEffect(() => {
//     if (!receiverId) return

//     const fetchMessages = async () => {
//         const res = await axios.get(`http://127.0.0.1:8002/${curr_user_id}/${receiverId}`)
//         setMessages(res.data.details)
//         console.log(res.data)
//     }

//     fetchMessages()
// }, [receiverId])
    
//   return (
//     <div>
//     <div>Chat_screen - {receiverId}</div>
// {messages.map((msg) => (
//         <div key={msg.id} >
//             <p>{msg.content}</p>
//             </div> ))}
//     </div>
//   )
// }

// export default Chat_screen