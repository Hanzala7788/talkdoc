import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { 
  Database, Send, Loader2, Search, FileText, ChevronLeft, User, Activity, 
  Plus, ArrowRight, DatabaseZap, Cpu, Library, Sparkles, Link, ShieldCheck, 
  Zap, Command, ArrowUpRight, Terminal, Clock, Box, Compass, Folder,
  MoreHorizontal, Bookmark, Share2, Mic, MessageSquare, Monitor, CheckCircle2,
  FolderClosed, Globe, Settings, LogOut, TrendingUp, BarChart2, Shield, Radio, HardDrive,
  Network, Eye, Server, Layers, Power, Wifi, Layers3, CpuIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import mermaid from 'mermaid';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, AreaChart, Area
} from 'recharts';

const API_BASE = 'https://controls-front-elections-promised.trycloudflare.com/api';

mermaid.initialize({ startOnLoad: false, theme: 'neutral', securityLevel: 'loose' });

const LuxeChart = ({ type, data, title }) => (
  <div className="ledger-entry" style={{margin: '32px auto'}}>
    <div className="tile" style={{padding: '24px 32px'}}>
      <div className="tile-label">{title || 'ANALYTICAL_TELEMETRY'}</div>
      <div style={{width: '100%', height: 300, marginTop: 24}}>
        <ResponsiveContainer>
          {type === 'area' ? (
            <AreaChart data={data}>
              <defs>
                <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.1}/>
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="name" fontSize={10} tick={{fill: '#94a3b8'}} axisLine={false} />
              <YAxis fontSize={10} tick={{fill: '#94a3b8'}} axisLine={false} />
              <Tooltip contentStyle={{borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12}} />
              <Area type="monotone" dataKey="value" stroke="#15803d" fill="url(#g1)" strokeWidth={2} />
            </AreaChart>
          ) : (
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="name" fontSize={10} tick={{fill: '#94a3b8'}} axisLine={false} />
              <Bar dataKey="value" fill="#15803d" radius={[4, 4, 0, 0]} barSize={40} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  </div>
);

const App = () => {
  const [activeMenu, setActiveMenu] = useState('Databases');
  const [view, setView] = useState('dashboard');
  const [databases, setDatabases] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newNode, setNewNode] = useState({ name: '', connection_string: '' });
  const [selectedFile, setSelectedFile] = useState(null);
  const [isRegistering, setIsRegistering] = useState(false);
  
  const chatEndRef = useRef(null);

  useEffect(() => { fetchDatabases(); fetchDocuments(); }, []);
  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, isTyping]);

  const fetchDatabases = async () => {
    try { const res = await axios.get(`${API_BASE}/databases/`); setDatabases(res.data); } catch (e) { console.error(e); }
  };
  const fetchDocuments = async () => {
    try { const res = await axios.get(`${API_BASE}/documents/`); setDocuments(res.data); } catch (e) { console.error(e); }
  };

  const startChat = (item) => {
    setSelectedItem(item);
    setMessages([{ 
      role: 'ai', 
      content: `## SIGNAL_LOCKED\nProtocol synced with node **${item.name}**. Relational grid is ready for interrogation.`,
      metadata: { id: Date.now() }
    }]);
    setView('chat');
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;
    const msg = { role: 'user', content: inputValue };
    setMessages(p => [...p, msg]);
    setInputValue('');
    setIsTyping(true);
    try {
      const res = await axios.post(`${API_BASE}/chat/`, {
        question: msg.content,
        history: messages, // Send full conversational context
        mode: selectedItem.type,
        db_id: selectedItem.type === 'database' ? selectedItem.id : null,
        doc_id: selectedItem.type === 'document' ? selectedItem.id : null
      });
      setMessages(p => [...p, { role: 'ai', content: res.data.answer }]);
    } catch (e) {
      setMessages(p => [...p, { role: 'ai', content: '### PROTOCOL_ERR\nSignal dropout detected. Re-syncing...' }]);
    } finally { setIsTyping(false); }
  };

  const handleRegisterNode = async () => {
    setIsRegistering(true);
    try {
      if (activeMenu === 'Databases') {
        if (!newNode.name || !newNode.connection_string) return;
        await axios.post(`${API_BASE}/databases/`, newNode);
        await fetchDatabases();
      } else {
        if (!selectedFile) return;
        const formData = new FormData();
        formData.append('file', selectedFile);
        await axios.post(`${API_BASE}/documents/`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        await fetchDocuments();
      }
      setIsModalOpen(false);
      setNewNode({ name: '', connection_string: '' });
      setSelectedFile(null);
    } catch (e) {
      console.error(e);
      alert('PROTOCOL_REJECTION: Signal cluster locked.');
    } finally { setIsRegistering(false); }
  };

  const handleDeleteNode = async (i) => {
    if (!window.confirm(`CONFIRM_PURGE: Sever link to [${i.name}]?`)) return;
    try {
      const endpoint = activeMenu === 'Databases' ? 'databases' : 'documents';
      await axios.delete(`${API_BASE}/${endpoint}/${i.id}/`);
      activeMenu === 'Databases' ? fetchDatabases() : fetchDocuments();
    } catch (e) { console.error(e); alert('PURGE_FAILED: Signal persistent.'); }
  };

  const filtered = (activeMenu === 'Databases' ? databases : documents).filter(i => (i.name||'').toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <Layers3 color="#15803d" strokeWidth={3} size={22} />
          <span>TalkDoc Ultra</span>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-group-label">Architecture</div>
          <div className={`nav-item ${activeMenu === 'Databases' && view === 'dashboard' ? 'active' : ''}`} onClick={() => {setActiveMenu('Databases'); setView('dashboard');}}>
            <Database size={16} /> <span>Databases</span>
          </div>
          <div className={`nav-item ${activeMenu === 'Documents' && view === 'dashboard' ? 'active' : ''}`} onClick={() => {setActiveMenu('Documents'); setView('dashboard');}}>
            <HardDrive size={16} /> <span>File Nodes</span>
          </div>

          <div className="nav-group-label" style={{marginTop: 20}}>Traces</div>
          {databases.slice(0, 4).map(db => (
            <div key={db.id} className="nav-item" onClick={() => startChat({...db, type: 'database'})}>
              <Radio size={14} /> <span>{db.name}</span>
              <div className="live-signal"></div>
            </div>
          ))}
        </nav>

        <div style={{padding: '16px 8px', borderTop: `1px solid var(--border)`}}>
          <div className="nav-item"><Settings size={16} /> <span>Config</span></div>
          <div className="nav-item" style={{color: '#f43f5e'}}><LogOut size={16} /> <span>Exit</span></div>
        </div>
      </aside>

      <main className="workspace">
        <header className="workspace-header">
          <div style={{display: 'flex', alignItems: 'center', gap: 12}}>
            {view === 'chat' && <button onClick={() => setView('dashboard')} style={{background: 'none', border: 'none', cursor: 'pointer', color: '#64748b'}}><ChevronLeft/></button>}
            <div className="breadcrumb">ROOT / <span>{selectedItem?.name || activeMenu.toUpperCase()}</span></div>
          </div>
          <div style={{display: 'flex', gap: 16, alignItems: 'center'}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 8, background: '#f0fdf4', padding: '4px 12px', borderRadius: 4, border: '1px solid #bbf7d0'}}>
              <Sparkles size={12} color="#15803d" />
              <span style={{fontSize: '0.65rem', fontWeight: 800, color: '#15803d'}}>ENCRYPTED_LINK</span>
            </div>
            <div style={{width: 32, height: 32, borderRadius: 4, background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
              <User size={16} color="#64748b" />
            </div>
          </div>
        </header>

        <AnimatePresence mode="wait">
          {view === 'dashboard' ? (
            <motion.div key="db" initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} exit={{opacity: 0}} className="view-port">
              <div className="bento-shell">
                <h1 style={{fontSize: '3.5rem', fontWeight: 800, letterSpacing: '-0.04em', lineHeight: 1, marginBottom: 12}}>Analytical <br/><span style={{color: '#15803d'}}>Workspace.</span></h1>
                <p style={{color: '#64748b', fontSize: '1.2rem', maxWidth: 600, marginBottom: 48}}>Autonomous grid for relational data extraction and document intelligence.</p>
                
                <div className="tile-row">
                  <div className="tile" style={{gridColumn: 'span 2'}}>
                    <div className="tile-label">Node Flux Matrix</div>
                    <div style={{display: 'flex', alignItems: 'baseline', gap: 8, margin: '16px 0'}}>
                      <span style={{fontSize: '3rem', fontWeight: 800}}>{filtered.length}</span>
                      <span style={{color: '#15803d', fontWeight: 700, fontSize: '0.9rem'}}>Verified Pipelines</span>
                    </div>
                    <LuxeChart type="area" data={[{name: '01', value: 30}, {name: '02', value: 45}, {name: '03', value: 35}, {name: '04', value: 60}, {name: '05', value: 50}]} />
                  </div>
                  <div style={{display: 'flex', flexDirection: 'column', gap: 24}}>
                    <div className="tile">
                      <div className="tile-label">System Uptime</div>
                      <div className="tile-value">99.8%</div>
                    </div>
                    <div className="tile primary">
                      <div className="tile-label" style={{color: 'rgba(255,255,255,0.6)'}}>New Node</div>
                      <div style={{fontSize: '1.1rem', fontWeight: 800, marginTop: 8, marginBottom: 16}}>Bridge Connection</div>
                      <button onClick={() => setIsModalOpen(true)} style={{width: '100%', padding: '10px', background: 'white', color: '#0f172a', border: 'none', borderRadius: 4, fontWeight: 800, cursor: 'pointer'}}>INITIATE_LINK</button>
                    </div>
                  </div>
                </div>

                <div className="tile" style={{marginTop: 56, padding: 0, overflow: 'hidden'}}>
                  <div style={{padding: '16px 24px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                    <div className="tile-label" style={{margin: 0}}>Signal Registry v5.0</div>
                    <div style={{display: 'flex', alignItems: 'center', gap: 10, background: 'white', padding: '4px 12px', border: '1px solid #e2e8f0', borderRadius: 4}}>
                      <Search size={12} color="#94a3b8" />
                      <input placeholder="Filter..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} style={{border: 'none', outline: 'none', fontSize: '0.75rem', width: 140}} />
                    </div>
                  </div>
                  <div className="data-grid-container" style={{margin: 0, border: 'none', borderRadius: 0}}>
                    <table className="data-grid">
                      <thead>
                        <tr>
                          <th>Identity</th>
                          <th>Status</th>
                          <th>Connection</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map(i => (
                          <tr key={i.id}>
                            <td style={{fontWeight: 700}}>{i.name}</td>
                            <td><span style={{color: '#15803d', fontWeight: 800}}>● ONLINE</span></td>
                            <td style={{color: '#64748b'}}>{i.connection_string || 'LOCAL_NODE'}</td>
                            <td style={{textAlign: 'right'}}>
                              <div style={{display: 'flex', gap: 8, justifyContent: 'flex-end'}}>
                                <button 
                                  onClick={() => handleDeleteNode(i)}
                                  style={{background: 'none', border: 'none', color: '#f43f5e', padding: '6px', cursor: 'pointer', borderRadius: 4, display: 'flex', alignItems: 'center'}}
                                  title="PURGE_IDENTITY"
                                >
                                  <LogOut size={14} />
                                </button>
                                <button onClick={() => startChat({...i, type: activeMenu === 'Databases' ? 'database' : 'document'})} style={{background: '#0f172a', color: 'white', padding: '6px 16px', border: 'none', borderRadius: 4, fontWeight: 700, fontFamily: 'var(--font-mono)', fontSize: '0.65rem', cursor: 'pointer'}}>CORRECT</button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div key="chat" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}} style={{display: 'flex', flexDirection: 'column', height: '100%'}}>
              <div className="view-port">
                {messages.map((m, i) => (
                  <div key={i} className={`ledger-entry`}>
                    <div className={`entry-header ${m.role}`}>
                      {m.role === 'ai' ? <ShieldCheck size={12} /> : <User size={12} />}
                      <span>{m.role === 'ai' ? 'CORE INTELLIGENCE' : 'TECHNICAL OPERATOR'}</span>
                      {m.role === 'ai' && <span style={{marginLeft: 'auto', color: '#94a3b8'}}>INTEGRITY: 1.0</span>}
                    </div>
                    <div className="entry-body">
                      <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                        table({children}) { return <div className="data-grid-container"><table className="data-grid">{children}</table></div> },
                        code({node, inline, className, children, ...props}) {
                          const lang = /language-(\w+)/.exec(className || '')?.[1] || '';
                          const content = String(children).replace(/\n$/, '');
                          if (!inline && lang === 'mermaid') return <div className="tile" style={{margin: '16px 0', overflow: 'hidden'}}><div ref={el => { if(el) mermaid.render('m'+i, content).then(r => el.innerHTML = r.svg) }} /></div>;
                          if (!inline && lang === 'json' && content.includes('chart_type')) {
                            try { const d = JSON.parse(content); return <LuxeChart type={d.chart_type} data={d.data} title={d.title}/>; } catch { return <code>{children}</code>; }
                          }
                          return !inline ? (
                            <pre><code className={className}>{children}</code></pre>
                          ) : (<code>{children}</code>);
                        }
                      }}>{m.content}</ReactMarkdown>
                    </div>
                  </div>
                ))}
                {isTyping && (
                  <div className="ledger-entry">
                    <div className="entry-header ai"><Loader2 className="animate-spin" size={12} /><span>EXECUTING_QUERY...</span></div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              <div className="command-center">
                <div className="command-bar">
                  <Terminal size={18} color="#94a3b8" />
                  <input placeholder="Enter command or analytical query..." value={inputValue} onChange={e => setInputValue(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} />
                  <div style={{display: 'flex', gap: 8, alignItems: 'center'}}>
                    {/* <Mic size={18} color="#94a3b8" /> */}
                    <button className="btn-execute" onClick={handleSendMessage}>Execute <Send size={14} /></button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="status-footer">
          <div className="status-item">SYSTEM_PROPORTIONAL: OK</div>
          <div className="status-item">LATENCY: 14MS</div>
          <div className="status-item active">BRIDGE_STABLE</div>
          <div className="status-item" style={{marginLeft: 'auto'}}>CORE_v5.0.0</div>
        </div>

        <AnimatePresence>
        {isModalOpen && (
          <div className="modal-overlay">
            <motion.div initial={{scale: 0.95, opacity: 0}} animate={{scale: 1, opacity: 1}} exit={{scale: 0.95, opacity: 0}} className="modal-content" style={{borderRadius: 8}}>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32}}>
                <h2 style={{fontSize: '1.2rem', fontWeight: 800, letterSpacing: '-0.02em'}}>INITIATE_SIGNAL_NODE</h2>
                <button onClick={() => setIsModalOpen(false)} style={{background: 'none', border: 'none', cursor: 'pointer', color: '#64748b'}}><ChevronLeft/></button>
              </div>
              <div style={{display: 'grid', gap: 24}}>
                {activeMenu === 'Databases' ? (
                  <>
                    <div>
                      <label style={{fontSize: '0.65rem', fontWeight: 900, color: '#94a3b8', display: 'block', marginBottom: 8, fontFamily: 'var(--font-mono)'}}>NODE_IDENTITY</label>
                      <input 
                        placeholder="e.g. Cluster_Delta" 
                        value={newNode.name}
                        onChange={e => setNewNode({...newNode, name: e.target.value})}
                        style={{width: '100%', padding: '12px', borderRadius: 4, border: '1px solid #e2e8f0', background: '#f8fafc', outline: 'none', fontSize: '0.9rem'}} 
                      />
                    </div>
                    <div>
                      <label style={{fontSize: '0.65rem', fontWeight: 900, color: '#94a3b8', display: 'block', marginBottom: 8, fontFamily: 'var(--font-mono)'}}>PROTOCOL_ENDPOINT</label>
                      <input 
                        placeholder="postgresql://..." 
                        value={newNode.connection_string}
                        onChange={e => setNewNode({...newNode, connection_string: e.target.value})}
                        style={{width: '100%', padding: '12px', borderRadius: 4, border: '1px solid #e2e8f0', background: '#f8fafc', outline: 'none', fontSize: '0.9rem'}} 
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <label style={{fontSize: '0.65rem', fontWeight: 900, color: '#94a3b8', display: 'block', marginBottom: 8, fontFamily: 'var(--font-mono)'}}>FILE_PAYLOAD_BUFFER</label>
                    <div style={{border: '2px dashed #e2e8f0', borderRadius: 4, padding: '40px 20px', textAlign: 'center', background: '#f8fafc', cursor: 'pointer', position: 'relative'}}
                      onClick={() => document.getElementById('file-upload').click()}
                    >
                      <input 
                        id="file-upload"
                        type="file" 
                        style={{display: 'none'}} 
                        onChange={e => setSelectedFile(e.target.files[0])}
                      />
                      <FileText size={32} color="#94a3b8" style={{display: 'block', margin: '0 auto 12px'}} />
                      <span style={{fontSize: '0.8rem', fontWeight: 700, color: '#64748b'}}>
                        {selectedFile ? selectedFile.name : 'Ingest Analytical Signal (PDF/TXT)'}
                      </span>
                    </div>
                  </div>
                )}
                <button 
                  onClick={handleRegisterNode}
                  disabled={isRegistering}
                  style={{background: '#0f172a', color: 'white', border: 'none', padding: '16px', borderRadius: 4, fontWeight: 800, marginTop: 12, fontSize: '0.7rem', letterSpacing: '0.05em', fontFamily: 'var(--font-mono)', cursor: 'pointer', opacity: isRegistering ? 0.7 : 1}}
                >
                  {isRegistering ? (activeMenu === 'Databases' ? 'ESTABLISHING_LINK...' : 'INGESTING_PAYLOAD...') : (activeMenu === 'Databases' ? 'CONFIRM_PROTOCOL_LINK' : 'INITIALIZE_SIGNAL_READ')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      </main>
    </div>
  );
};

export default App;
