import React from 'react';

async function api(path, token, options = {}) {
  const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
  const response = await fetch(`${apiBase}/api${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || 'The request could not be completed.');
    error.data = data;
    throw error;
  }
  return data;
}

function apiUrl(path) {
  return `${(import.meta.env.VITE_API_URL || '').replace(/\/$/, '')}${path}`;
}

function localDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function Icon({ type }) {
  const paths = {
    home: <><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-7h6v7"/></>,
    bag: <><path d="M5 8h14l1 13H4L5 8Z"/><path d="M9 8a3 3 0 0 1 6 0"/></>,
    chat: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8A8.5 8.5 0 0 1 8.7 3.9a8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/></>,
    ticket: <><path d="M3 8V5h18v3a3 3 0 0 0 0 6v5H3v-5a3 3 0 0 0 0-6Z"/><path d="M13 5v2m0 3v2m0 3v2"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1L15.8 21h-2.7l-.4-2.1a8 8 0 0 1-1.8-1l-1.8.7-1.4-2.4 1.5-1.2a7 7 0 0 1 0-2l-1.5-1.2 1.4-2.4 1.8.7a8 8 0 0 1 1.8-1L13.1 7h2.7l.4 2.1a8 8 0 0 1 1.7 1l1.7-.7L21 11.8l-1.5 1.2a7 7 0 0 1-.1 2Z"/></>,
    spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 14 .9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9L19 14Z"/></>,
  };
  return <svg className="app-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[type] || paths.home}</svg>;
}

function PageHead({ eyebrow, title, detail, action }) {
  return <div className="page-head"><div><div className="app-eyebrow">{eyebrow}</div><h1>{title}</h1>{detail && <p>{detail}</p>}</div>{action}</div>;
}

function Notice({ text, error }) {
  return text ? <div className={`notice ${error ? 'notice-error' : ''}`} role="status">{text}</div> : null;
}

function Empty({ children }) {
  return <div className="empty-state">{children}</div>;
}

function EditCompany({ company, token, onChanged }) {
  const [message, setMessage] = React.useState('');
  async function save(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try { await api(`/admin/companies/${company._id}`, token, { method: 'PATCH', body: JSON.stringify(values) }); setMessage('Company saved.'); onChanged(); }
    catch (err) { setMessage(err.message); }
  }
  async function remove() {
    try { await api(`/admin/companies/${company._id}`, token, { method: 'DELETE' }); onChanged(); }
    catch (err) { setMessage(err.message); }
  }
  return <details className="manage-row"><summary><b>{company.name}</b><span>{company.slug}</span></summary><form onSubmit={save}><label>Name<input name="name" defaultValue={company.name} required/></label><label>Slug<input name="slug" defaultValue={company.slug} required/></label><label>Description<textarea name="description" defaultValue={company.description} required/></label><label>Policy<textarea name="policy" defaultValue={company.policy} required/></label><button className="soft-btn">Save changes</button><button type="button" className="soft-btn delete-btn" onClick={remove}>Delete company</button>{message && <small>{message}</small>}</form></details>;
}

function EditProduct({ product, token, onChanged }) {
  const [message, setMessage] = React.useState('');
  async function save(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    values.price = Number(values.price);
    values.renewalDiscountPercent = Number(values.renewalDiscountPercent || 0);
    try { await api(`/admin/products/${product._id}`, token, { method: 'PATCH', body: JSON.stringify(values) }); setMessage('Product saved.'); onChanged(); }
    catch (err) { setMessage(err.message); }
  }
  async function remove() {
    try { await api(`/admin/products/${product._id}`, token, { method: 'DELETE' }); onChanged(); }
    catch (err) { setMessage(err.message); }
  }
  return <details className="manage-row"><summary><b>{product.name}</b><span>{product.company?.name} · {product.type} · {product.currency} {product.price}</span></summary><form onSubmit={save}><label>Name<input name="name" defaultValue={product.name} required/></label><label>Type<select name="type" defaultValue={product.type}><option value="one-time">One-time</option><option value="subscription">Subscription</option></select></label><label>Price<input type="number" min="0" step="0.01" name="price" defaultValue={product.price} required/></label><label>Renewal discount (%)<input type="number" min="0" max="100" name="renewalDiscountPercent" defaultValue={product.renewalDiscountPercent}/></label><label>Description<textarea name="description" defaultValue={product.description} required/></label><label>Policy<textarea name="policy" defaultValue={product.policy} required/></label><button className="soft-btn">Save changes</button><button type="button" className="soft-btn delete-btn" onClick={remove}>Delete product</button>{message && <small>{message}</small>}</form></details>;
}

function EditFaq({ faq, token, onChanged }) {
  const [message, setMessage] = React.useState('');
  async function save(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try { await api(`/admin/faqs/${faq._id}`, token, { method: 'PATCH', body: JSON.stringify(values) }); setMessage('Answer saved.'); onChanged(); }
    catch (err) { setMessage(err.message); }
  }
  async function remove() {
    try { await api(`/admin/faqs/${faq._id}`, token, { method: 'DELETE' }); onChanged(); }
    catch (err) { setMessage(err.message); }
  }
  return <details className="manage-row"><summary>{faq.question}</summary><form onSubmit={save}><label>Question<input name="question" defaultValue={faq.question} required/></label><label>Answer<textarea name="answer" defaultValue={faq.answer} required/></label><button className="soft-btn">Save changes</button><button type="button" className="soft-btn delete-btn" onClick={remove}>Delete answer</button>{message && <small>{message}</small>}</form></details>;
}

function Store({ token, purchases = false }) {
  const [companies, setCompanies] = React.useState([]);
  const [products, setProducts] = React.useState([]);
  const [owned, setOwned] = React.useState([]);
  const [companyFilter, setCompanyFilter] = React.useState('all');
  const [error, setError] = React.useState('');
  React.useEffect(() => {
    Promise.all([api('/companies', token), purchases ? api('/me/purchases', token) : api('/products', token)])
      .then(([companyData, data]) => {
        setCompanies(companyData.companies);
        if (purchases) setOwned(data.purchases);
        else setProducts(data.products);
      }).catch((err) => setError(err.message));
  }, [token, purchases]);
  const visibleProducts = purchases ? owned.map((purchase) => ({ ...purchase.product, purchase })) : products;
  const filtered = visibleProducts.filter((product) => companyFilter === 'all' || product.company?._id === companyFilter || product.company === companyFilter);
  return <>
    <PageHead eyebrow={purchases ? 'YOUR ACCOUNT' : 'OUR CLIENT COMPANIES'} title={purchases ? 'My purchases' : 'Find your product'} detail={purchases ? 'Your purchase history and the policies that apply to each item.' : 'Browse products and policies from our partner companies.'} />
    <Notice text={error} error />
    <div className="filter-row"><label htmlFor="company-filter">Company</label><select id="company-filter" value={companyFilter} onChange={(event) => setCompanyFilter(event.target.value)}><option value="all">All companies</option>{companies.map((company) => <option key={company._id} value={company._id}>{company.name}</option>)}</select></div>
    <div className="product-grid">{filtered.map((product) => <article className="product-card" key={product._id}>
      <div className="product-top"><span className="product-kind">{product.type === 'subscription' ? 'SUBSCRIPTION' : 'ONE-TIME PURCHASE'}</span><span className="product-price">{new Intl.NumberFormat('en-US', { style: 'currency', currency: product.currency || 'USD' }).format(product.price)}{product.type === 'subscription' ? <small> / month</small> : null}</span></div>
      <div className="product-company">{product.company?.name}</div><h2>{product.name}</h2><p>{product.description}</p>
      {product.purchase && <div className="purchase-meta">Purchased {new Date(product.purchase.purchasedAt).toLocaleDateString()} · {product.purchase.status}</div>}
      <div className="product-actions"><a className="text-link" href={apiUrl(`/api/products/${product._id}/policy`)}>Download product policy</a><a className="text-link" href={apiUrl(`/api/companies/${product.company?.slug}/policy`)}>Company policy</a></div>
    </article>)}</div>
    {!error && filtered.length === 0 && <Empty>{purchases ? 'You do not have any purchases yet.' : 'No products match this company.'}</Empty>}
  </>;
}

function ChatPage({ token }) {
  const [companies, setCompanies] = React.useState([]);
  const [products, setProducts] = React.useState([]);
  const [companyId, setCompanyId] = React.useState('');
  const [productId, setProductId] = React.useState('');
  const [chatId, setChatId] = React.useState('');
  const [messages, setMessages] = React.useState([]);
  const [draft, setDraft] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [notice, setNotice] = React.useState('');
  const [error, setError] = React.useState(false);
  const [offerTicket, setOfferTicket] = React.useState(false);
  React.useEffect(() => { api('/companies', token).then((data) => { setCompanies(data.companies); setCompanyId(data.companies[0]?._id || ''); }).catch((err) => { setNotice(err.message); setError(true); }); }, [token]);
  React.useEffect(() => {
    if (!companyId) return;
    api(`/products?company=${companyId}`, token).then((data) => { setProducts(data.products); setProductId(''); }).catch((err) => { setNotice(err.message); setError(true); });
  }, [companyId, token]);
  async function send(event) {
    event.preventDefault();
    if (!draft.trim() || !companyId || busy) return;
    const message = draft.trim();
    setDraft(''); setNotice(''); setError(false); setOfferTicket(false);
    setMessages((items) => [...items, { role: 'customer', text: message }]);
    setBusy(true);
    try {
      const data = await api('/chat', token, { method: 'POST', body: JSON.stringify({ companyId, productId: productId || undefined, message, chatId: chatId || undefined }) });
      setChatId(data.chatId);
      setMessages((items) => [...items, { role: 'assistant', text: data.reply, escalated: data.escalated, ticket: data.ticket }]);
      if (data.escalated) setNotice(`A human support ticket was opened (${data.ticket.id}).`);
    } catch (err) {
      if (err.data?.chatId) setChatId(err.data.chatId);
      setNotice(err.message); setError(true);
      if (err.data?.offerTicket) setOfferTicket(true);
      if (err.message && !err.message.includes('assistant')) setMessages((items) => [...items, { role: 'assistant', text: err.message }]);
    } finally { setBusy(false); }
  }
  async function createTicket() {
    const last = [...messages].reverse().find((item) => item.role === 'customer');
    try {
      const data = await api('/tickets', token, { method: 'POST', body: JSON.stringify({ chatId: chatId || undefined, subject: 'Help requested from the support chat', message: last?.text || 'The chat assistant was unavailable.' }) });
      setNotice(`Your support ticket is open (${data.ticket.id}).`); setError(false); setOfferTicket(false);
    } catch (err) { setNotice(err.message); setError(true); }
  }
  async function requestCallback() {
    try {
      const data = await api('/callback-requests', token, { method: 'POST', body: JSON.stringify({ companyId, message: draft.trim() }) });
      setNotice(data.message); setError(false);
    } catch (err) { setNotice(err.message); setError(true); }
  }
  return <>
    <PageHead eyebrow="INBOUND SUPPORT" title="Talk to us" detail="Choose the company and product so we can use the right support information." />
    <div className="chat-layout"><section className="chat-card"><div className="chat-selectors"><label>Company<select value={companyId} onChange={(event) => { setCompanyId(event.target.value); setChatId(''); setMessages([]); }}><option value="">Choose a company</option>{companies.map((company) => <option key={company._id} value={company._id}>{company.name}</option>)}</select></label><label>Product<select value={productId} onChange={(event) => { setProductId(event.target.value); setChatId(''); setMessages([]); }}><option value="">General question</option>{products.map((product) => <option key={product._id} value={product._id}>{product.name}</option>)}</select></label></div>
      <div className="message-list">{messages.length === 0 && <div className="chat-welcome"><div className="chat-welcome-mark"><Icon type="chat" /></div><b>Hello, how can we help?</b><span>Tell us what you need. We will use the selected company&apos;s product and policy details.</span></div>}{messages.map((item, index) => <div key={`${index}-${item.role}`} className={`message-row ${item.role}`}><div className="message-bubble"><span className="message-author">{item.role === 'customer' ? 'You' : 'Kindred support'}</span>{item.text}{item.ticket && <small>Ticket {item.ticket.id} · {item.ticket.status}</small>}</div></div>)}{busy && <div className="typing-indicator">Support is reviewing the company information…</div>}</div>
      <Notice text={notice} error={error} />{offerTicket && <button className="button secondary ticket-offer" onClick={createTicket}>Create a human support ticket</button>}
      <form className="chat-compose" onSubmit={send}><textarea value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={2000} placeholder="Write your message…" disabled={busy || !companyId} /><button className="button" disabled={busy || !draft.trim() || !companyId}>{busy ? 'Sending…' : 'Send'}<span>→</span></button></form><button className="text-link callback-button" style={{ border: 0, background: 'transparent', padding: '5px 0', cursor: 'pointer', fontSize: 10 }} onClick={requestCallback} disabled={!companyId}>Request a callback task</button>
    </section><aside className="chat-aside"><div className="aside-icon"><Icon type="spark" /></div><h3>Answers from the right source</h3><p>Our assistant uses the selected company&apos;s product details, policies, and FAQs. If the information is missing or the issue needs a person, it can open a support ticket.</p></aside></div>
  </>;
}

function ContactPreferences({ token }) {
  const [prefs, setPrefs] = React.useState(null);
  const [notice, setNotice] = React.useState('');
  React.useEffect(() => { api('/me/contact-preferences', token).then((data) => setPrefs(data.preferences)).catch((err) => setNotice(err.message)); }, [token]);
  async function update(patch) {
    try { const data = await api('/me/contact-preferences', token, { method: 'PATCH', body: JSON.stringify(patch) }); setPrefs(data.preferences); setNotice('Your contact preferences were saved.'); }
    catch (err) { setNotice(err.message); }
  }
  return <><PageHead eyebrow="YOUR ACCOUNT" title="Contact preferences" detail="Choose how Kindred may contact you about your purchases and offers."/><Notice text={notice}/>{prefs && <div className="settings-card">
    <label className="setting-row"><span><b>Opt out of all contact</b><small>We will not create follow-up tasks or offers for your account.</small></span><input type="checkbox" checked={prefs.contactOptOut} onChange={(event) => update({ contactOptOut: event.target.checked })}/></label>
    <label className="setting-row"><span><b>Relevant offers</b><small>Allow optional offers from companies whose products you have purchased.</small></span><input type="checkbox" checked={prefs.solicitationConsent} disabled={prefs.contactOptOut} onChange={(event) => update({ solicitationConsent: event.target.checked })}/></label>
  </div>}</>;
}

function AgentDesk({ token, view }) {
  const [tickets, setTickets] = React.useState([]);
  const [calls, setCalls] = React.useState([]);
  const [notice, setNotice] = React.useState('');
  const [error, setError] = React.useState(false);
  const refresh = React.useCallback(async () => {
    try {
      if (view === 'tickets') setTickets((await api('/tickets', token)).tickets);
      else setCalls((await api('/agent/call-list', token)).calls);
      setError(false);
    } catch (err) { setNotice(err.message); setError(true); }
  }, [token, view]);
  React.useEffect(() => { refresh(); }, [refresh]);
  async function updateTicket(id, patch) {
    try { await api(`/tickets/${id}`, token, { method: 'PATCH', body: JSON.stringify(patch) }); setNotice('Ticket updated.'); refresh(); }
    catch (err) { setNotice(err.message); setError(true); }
  }
  async function completeCall(id) {
    try { await api(`/agent/call-list/${id}/complete`, token, { method: 'PATCH', body: '{}' }); setNotice('Call task marked complete.'); refresh(); }
    catch (err) { setNotice(err.message); setError(true); }
  }
  return <><PageHead eyebrow="AGENT WORKSPACE" title={view === 'tickets' ? 'Support tickets' : 'Call list'} detail={view === 'tickets' ? 'Review escalated conversations and update their status.' : 'Call backs are follow-up tasks; no calls are placed by this system.'} action={<button className="button secondary compact-button" onClick={refresh}>Refresh</button>}/><Notice text={notice} error={error}/>
    {view === 'tickets' ? <div className="stack-list">{tickets.map((ticket) => <article className="data-card" key={ticket._id}><div className="data-card-top"><span className={`status-pill status-${ticket.status}`}>{ticket.status}</span><span>{new Date(ticket.createdAt).toLocaleString()}</span></div><h2>{ticket.subject}</h2><div className="data-muted">{ticket.customer?.name} · {ticket.company?.name} · {ticket.customer?.email}</div><p>{ticket.summary}</p>{ticket.chat?.messages?.length > 0 && <details><summary>Conversation</summary><div className="conversation-transcript">{ticket.chat.messages.map((message, index) => <p key={index}><b>{message.role}:</b> {message.text}</p>)}</div></details>}<div className="card-actions"><button className="soft-btn" onClick={() => updateTicket(ticket._id, { assignToMe: true, status: 'in-progress' })}>Assign to me</button><select value={ticket.status} onChange={(event) => updateTicket(ticket._id, { status: event.target.value })}><option value="open">Open</option><option value="in-progress">In progress</option><option value="resolved">Resolved</option></select></div></article>)}{tickets.length === 0 && !error && <Empty>No support tickets are waiting.</Empty>}</div> : <div className="stack-list">{calls.map((call) => <article className="data-card" key={call._id}><div className="data-card-top"><span className="status-pill status-open">{call.kind.replace('-', ' ')}</span><span>{call.scheduledAt ? new Date(call.scheduledAt).toLocaleDateString() : 'No date'}</span></div><h2>{call.purchase?.product?.name || 'Customer follow-up'}</h2><div className="data-muted">{call.customer?.name} · {call.customer?.email}</div><p>{call.note}</p><button className="soft-btn" onClick={() => completeCall(call._id)}>Mark task complete</button></article>)}{calls.length === 0 && !error && <Empty>No call tasks are waiting.</Empty>}</div>}</>;
}

function AdminDesk({ token, view }) {
  const [reports, setReports] = React.useState(null);
  const [companies, setCompanies] = React.useState([]);
  const [products, setProducts] = React.useState([]);
  const [faqs, setFaqs] = React.useState([]);
  const [emails, setEmails] = React.useState([]);
  const [checks, setChecks] = React.useState([]);
  const [date, setDate] = React.useState(localDate());
  const [notice, setNotice] = React.useState('');
  const [error, setError] = React.useState(false);
  const [companyForm, setCompanyForm] = React.useState({ name: '', slug: '', description: '', policy: '' });
  const [productForm, setProductForm] = React.useState({ company: '', name: '', type: 'one-time', price: '', description: '', policy: '', renewalDiscountPercent: '10' });
  const [faqForm, setFaqForm] = React.useState({ company: '', product: '', question: '', answer: '' });
  const [mysteryForm, setMysteryForm] = React.useState({ companyId: '', productId: '', message: '', score: 4 });
  const [mysteryReply, setMysteryReply] = React.useState('');

  const load = React.useCallback(async () => {
    try {
      if (view === 'overview') setReports((await api('/admin/reports', token)).reports);
      if (view === 'catalog') { const [c, p] = await Promise.all([api('/admin/companies', token), api('/admin/products', token)]); setCompanies(c.companies); setProducts(p.products); }
      if (view === 'faqs') { const [c, f, p] = await Promise.all([api('/admin/companies', token), api('/admin/faqs', token), api('/admin/products', token)]); setCompanies(c.companies); setFaqs(f.faqs); setProducts(p.products); }
      if (view === 'outbox') setEmails((await api('/admin/outbox', token)).emails);
      if (view === 'mystery') { const [c, p, m] = await Promise.all([api('/companies', token), api('/products', token), api('/admin/mystery-checks', token)]); setCompanies(c.companies); setProducts(p.products); setChecks(m.checks); }
      setError(false);
    } catch (err) { setNotice(err.message); setError(true); }
  }, [token, view]);
  React.useEffect(() => { load(); }, [load]);

  async function action(path, body, success, method = 'POST') {
    const options = { method };
    if (body !== undefined) options.body = JSON.stringify(body);
    try { const data = await api(path, token, options); setNotice(data.message || success); setError(false); await load(); return data; }
    catch (err) { setNotice(err.message); setError(true); return null; }
  }
  function changeCompanyForm(event) { setCompanyForm((value) => ({ ...value, [event.target.name]: event.target.value })); }
  function changeProductForm(event) { setProductForm((value) => ({ ...value, [event.target.name]: event.target.value })); }
  function changeFaqForm(event) { setFaqForm((value) => ({ ...value, [event.target.name]: event.target.value })); }

  return <>
    <PageHead eyebrow="ADMIN WORKSPACE" title={{ overview: 'Agency overview', catalog: 'Company and products', faqs: 'Knowledge base', followups: 'Run follow-ups', outbox: 'Email outbox', solicitation: 'Relevant offers', mystery: 'Mystery checks' }[view]} detail={{ overview: 'A snapshot of customer support activity.', catalog: 'Manage partner companies and their product catalog.', faqs: 'Edit the company specific answers used by support.', followups: 'Create one time only tasks for the selected demo date.', outbox: 'Prepared email messages are stored here; no email is sent.', solicitation: 'Save relevant offers only for customers who opted in.', mystery: 'Pose as a customer, review the answer, and record a quality score.' }[view]} action={<button className="button secondary compact-button" onClick={load}>Refresh</button>}/>
    <Notice text={notice} error={error}/>
    {view === 'overview' && <>{reports && <div className="stat-grid">{Object.entries({ Customers: reports.customers, Agents: reports.agents, Products: reports.products, Purchases: reports.purchases, 'Open tickets': reports.openTickets, 'Call tasks': reports.pendingCalls, 'Outbox emails': reports.outboxEmails, 'Mystery checks': reports.mysteryChecks }).map(([label, value]) => <div className="stat-card" key={label}><span>{label}</span><b>{value}</b></div>)}</div>}<div className="admin-shortcuts"><button className="soft-btn" onClick={() => window.dispatchEvent(new CustomEvent('kindred-nav', { detail: 'followups' }))}>Run follow-ups</button><button className="soft-btn" onClick={() => window.dispatchEvent(new CustomEvent('kindred-nav', { detail: 'outbox' }))}>View email outbox</button></div></>}

    {view === 'catalog' && <div className="admin-columns"><section className="form-card"><h2>Add a company</h2><form onSubmit={async (event) => { event.preventDefault(); if (await action('/admin/companies', companyForm, 'Company added.')) setCompanyForm({ name: '', slug: '', description: '', policy: '' }); }}><label>Company name<input name="name" value={companyForm.name} onChange={changeCompanyForm} required/></label><label>URL slug<input name="slug" value={companyForm.slug} onChange={changeCompanyForm} required/></label><label>Description<textarea name="description" value={companyForm.description} onChange={changeCompanyForm} required/></label><label>Company policy<textarea name="policy" value={companyForm.policy} onChange={changeCompanyForm} required/></label><button className="button">Save company<span>→</span></button></form></section>
      <section className="form-card"><h2>Add a product</h2><form onSubmit={async (event) => { event.preventDefault(); if (await action('/admin/products', productForm, 'Product added.')) setProductForm((value) => ({ ...value, name: '', price: '', description: '', policy: '' })); }}><label>Company<select name="company" value={productForm.company} onChange={changeProductForm} required><option value="">Choose one</option>{companies.map((company) => <option key={company._id} value={company._id}>{company.name}</option>)}</select></label><label>Product name<input name="name" value={productForm.name} onChange={changeProductForm} required/></label><div className="form-pair"><label>Type<select name="type" value={productForm.type} onChange={changeProductForm}><option value="one-time">One-time</option><option value="subscription">Subscription</option></select></label><label>Price<input type="number" name="price" min="0" step="0.01" value={productForm.price} onChange={changeProductForm} required/></label></div>{productForm.type === 'subscription' && <label>Renewal discount (%)<input type="number" min="1" max="100" name="renewalDiscountPercent" value={productForm.renewalDiscountPercent} onChange={changeProductForm}/></label>}<label>Description<textarea name="description" value={productForm.description} onChange={changeProductForm} required/></label><label>Product policy<textarea name="policy" value={productForm.policy} onChange={changeProductForm} required/></label><button className="button">Save product<span>→</span></button></form></section>
      <section className="form-card full-width"><h2>Current catalog</h2><div className="compact-list">{companies.map((company) => <EditCompany key={company._id} company={company} token={token} onChanged={load}/>)}{products.map((product) => <EditProduct key={product._id} product={product} token={token} onChanged={load}/>)}</div></section></div>}

    {view === 'faqs' && <div className="admin-columns"><section className="form-card"><h2>Add an answer</h2><form onSubmit={async (event) => { event.preventDefault(); if (await action('/admin/faqs', faqForm, 'FAQ added.')) setFaqForm({ ...faqForm, product: '', question: '', answer: '' }); }}><label>Company<select name="company" value={faqForm.company} onChange={(event) => { setFaqForm((value) => ({ ...value, company: event.target.value, product: '' })); }} required><option value="">Choose one</option>{companies.map((company) => <option key={company._id} value={company._id}>{company.name}</option>)}</select></label><label>Product (optional)<select name="product" value={faqForm.product} onChange={changeFaqForm}><option value="">All company products</option>{products.filter((product) => product.company?._id === faqForm.company || product.company === faqForm.company).map((product) => <option key={product._id} value={product._id}>{product.name}</option>)}</select></label><label>Question<input name="question" value={faqForm.question} onChange={changeFaqForm} required/></label><label>Answer<textarea name="answer" value={faqForm.answer} onChange={changeFaqForm} required/></label><button className="button">Save answer<span>→</span></button></form></section><section className="form-card"><h2>Current answers ({faqs.length})</h2><div className="compact-list faq-list">{faqs.map((faq) => <EditFaq key={faq._id} faq={faq} token={token} onChanged={load}/>)}</div></section></div>}

    {view === 'followups' && <section className="form-card action-panel"><div className="action-symbol"><Icon type="spark"/></div><h2>Run the demo follow-ups</h2><p>For subscriptions expiring the day after this date, create one call task and one saved email with the product&apos;s renewal discount. For one-time purchases already made by this date, create one feedback task and one saved email. Opted-out customers are skipped. Existing records are never repeated.</p><label>Run date<input type="date" value={date} onChange={(event) => setDate(event.target.value)}/></label><button className="button" onClick={() => action('/admin/follow-ups/run', { date }, 'Follow-ups completed.')}>Run follow-ups<span>→</span></button></section>}

    {view === 'outbox' && <div className="stack-list">{emails.map((email) => <article className="data-card" key={email._id}><div className="data-card-top"><span className="status-pill status-open">{email.kind.replace('-', ' ')}</span><span>Saved {new Date(email.createdAt).toLocaleString()}</span></div><h2>To {email.customer?.name || 'Unknown customer'} · {email.customer?.email}</h2><div className="data-muted">{email.company?.name} · {email.purchase?.product?.name}</div><p>{email.note}</p></article>)}{emails.length === 0 && !error && <Empty>The outbox is empty. Emails are never sent by this demo.</Empty>}</div>}

    {view === 'solicitation' && <section className="form-card action-panel"><div className="action-symbol"><Icon type="users"/></div><h2>Create relevant offers</h2><p>Save one relevant offer per eligible customer and company. Only customers who agreed to offers and have not opted out are included. The offer is saved in the outbox and no email is sent.</p><label>Run date<input type="date" value={date} onChange={(event) => setDate(event.target.value)}/></label><button className="button" onClick={() => action('/admin/solicitations/run', { date }, 'Solicitations completed.')}>Create opted-in offers<span>→</span></button></section>}

    {view === 'mystery' && <div className="admin-columns"><section className="form-card"><h2>Run a quality check</h2><form onSubmit={async (event) => { event.preventDefault(); const data = await action('/admin/mystery-checks', mysteryForm, 'Mystery check saved.'); if (data) setMysteryReply(data.reply); }}><label>Company<select value={mysteryForm.companyId} onChange={(event) => setMysteryForm((value) => ({ ...value, companyId: event.target.value, productId: '' }))} required><option value="">Choose one</option>{companies.map((company) => <option key={company._id} value={company._id}>{company.name}</option>)}</select></label><label>Product<select value={mysteryForm.productId} onChange={(event) => setMysteryForm((value) => ({ ...value, productId: event.target.value }))} required><option value="">Choose one</option>{products.filter((product) => product.company?._id === mysteryForm.companyId || product.company === mysteryForm.companyId).map((product) => <option key={product._id} value={product._id}>{product.name}</option>)}</select></label><label>Test customer message<textarea value={mysteryForm.message} onChange={(event) => setMysteryForm((value) => ({ ...value, message: event.target.value }))} required/></label><label>Score the answer<select value={mysteryForm.score} onChange={(event) => setMysteryForm((value) => ({ ...value, score: Number(event.target.value) }))}>{[1, 2, 3, 4, 5].map((score) => <option key={score} value={score}>{score} / 5</option>)}</select></label><button className="button">Get reply and save score<span>→</span></button></form>{mysteryReply && <div className="bot-reply"><b>Assistant reply</b><p>{mysteryReply}</p></div>}</section><section className="form-card"><h2>Recent checks</h2><div className="compact-list">{checks.map((check) => <details key={check._id}><summary>{check.company?.name} · {check.score}/5</summary><p>{check.note}</p></details>)}{checks.length === 0 && <Empty>No mystery checks have been recorded.</Empty>}</div></section></div>}
  </>;
}

const navItems = {
  customer: [['store', 'Products', 'home'], ['purchases', 'My purchases', 'bag'], ['chat', 'Support chat', 'chat'], ['preferences', 'Contact settings', 'settings']],
  agent: [['tickets', 'Tickets', 'ticket'], ['calls', 'Call list', 'users']],
  admin: [['overview', 'Overview', 'home'], ['catalog', 'Companies & products', 'bag'], ['faqs', 'FAQs', 'chat'], ['followups', 'Follow-ups', 'ticket'], ['outbox', 'Email outbox', 'users'], ['solicitation', 'Solicitation', 'spark'], ['mystery', 'Mystery checks', 'settings']],
};

export default function App() {
  const [token, setToken] = React.useState(() => sessionStorage.getItem('support-token') || '');
  const [user, setUser] = React.useState(null);
  const [email, setEmail] = React.useState('admin@kindred.demo');
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [view, setView] = React.useState('overview');
  const [mobileMenu, setMobileMenu] = React.useState(false);

  React.useEffect(() => {
    if (!token) return;
    api('/auth/me', token).then((data) => { setUser(data.user); setView(data.user.role === 'admin' ? 'overview' : data.user.role === 'agent' ? 'tickets' : 'store'); }).catch(() => { sessionStorage.removeItem('support-token'); setToken(''); setUser(null); });
  }, [token]);
  React.useEffect(() => {
    const navigate = (event) => setView(event.detail);
    window.addEventListener('kindred-nav', navigate);
    return () => window.removeEventListener('kindred-nav', navigate);
  }, []);

  async function login(event) {
    event.preventDefault(); setError(''); setBusy(true);
    try {
      const data = await api('/auth/login', '', { method: 'POST', body: JSON.stringify({ email, password }) });
      sessionStorage.setItem('support-token', data.token); setToken(data.token); setUser(data.user);
      setView(data.user.role === 'admin' ? 'overview' : data.user.role === 'agent' ? 'tickets' : 'store');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  function logout() { sessionStorage.removeItem('support-token'); setToken(''); setUser(null); }

  if (!user) return <main className="page-shell"><header className="topbar"><a className="brand" href="/"><span className="brand-icon"><Icon type="chat"/></span><span>kindred<span className="brand-dot">.</span></span></a><span className="phase-label"><span className="status-dot"/>SUPPORT, WITH A HUMAN TOUCH</span></header><section className="hero"><div className="hero-copy"><div className="eyebrow"><Icon type="spark"/> CUSTOMER CARE, CONNECTED</div><h1>Good support<br/>feels <em>closer.</em></h1><p>One thoughtful team for every customer conversation. Sign in to continue to your Kindred workspace.</p><div className="trust-note"><span>Private, role-based access for customers, agents, and admins.</span></div></div><div className="login-card"><div className="card-kicker">YOUR WORKSPACE</div><h2>Welcome back</h2><p className="form-intro">Sign in with your account details.</p><form onSubmit={login}><label htmlFor="login-email">Email address</label><input id="login-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required/><label htmlFor="login-password">Password</label><input id="login-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required/>{error && <div className="error-message" role="alert">{error}</div>}<button className="button" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}<span>→</span></button></form><div className="demo-note"><span className="demo-dot"/>Admin email prefilled · use <strong>DEMO_ADMIN_PASSWORD</strong> from server .env</div></div></section><footer><span>Kindred Customer Support Agency</span><span>Thoughtful by design</span></footer></main>;

  const items = navItems[user.role] || [];
  const title = items.find((item) => item[0] === view)?.[1] || 'Workspace';
  return <main className="app-shell"><header className="app-topbar"><a className="brand" href="/"><span className="brand-icon"><Icon type="chat"/></span><span>kindred<span className="brand-dot">.</span></span></a><div className="topbar-right"><span className="role-chip">{user.role}</span><span className="topbar-user">{user.name}</span><button className="signout-button" onClick={logout}>Sign out</button><button className="mobile-menu-button" onClick={() => setMobileMenu((open) => !open)}>Menu</button></div></header><div className="workspace"><aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}><div className="sidebar-caption">{user.role.toUpperCase()} WORKSPACE</div>{items.map(([id, label, icon]) => <button key={id} className={`nav-button ${view === id ? 'nav-active' : ''}`} onClick={() => { setView(id); setMobileMenu(false); }}><Icon type={icon}/><span>{label}</span></button>)}<div className="sidebar-bottom"><div className="user-avatar">{user.name.split(' ').map((part) => part[0]).join('').slice(0, 2)}</div><div><b>{user.name}</b><small>{user.email}</small></div></div></aside><section className="workspace-content"><div className="mobile-current-view">{title}</div>{user.role === 'customer' && view === 'store' && <Store token={token}/>}{user.role === 'customer' && view === 'purchases' && <Store token={token} purchases/>}{user.role === 'customer' && view === 'chat' && <ChatPage token={token}/>}{user.role === 'customer' && view === 'preferences' && <ContactPreferences token={token}/>}{user.role === 'agent' && <AgentDesk token={token} view={view === 'calls' ? 'calls' : 'tickets'}/>}{user.role === 'admin' && <AdminDesk token={token} view={view}/>}</section></div><footer className="app-footer"><span>Kindred Customer Support Agency</span><span>Customer data stays within its account permissions.</span></footer></main>;
}

