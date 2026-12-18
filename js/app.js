/* ===== App root ===== */
function App() {
  const [view, setView] = useState('gallery');
  const [authed, setAuthed] = useState(() => { try { return sessionStorage.getItem(SESSION_KEY) === ADMIN_PASSWORD_HASH; } catch { return false; } });
  const go = v => { setView(v); window.scrollTo({ top: 0 }); };
  const goAdmin = () => go(authed ? 'admin' : 'login');
  const login = () => { try { sessionStorage.setItem(SESSION_KEY, ADMIN_PASSWORD_HASH); } catch {} setAuthed(true); go('admin'); };
  const logout = () => { try { sessionStorage.removeItem(SESSION_KEY); } catch {} setAuthed(false); go('gallery'); };

  return html`<div>
    ${view === 'gallery' && html`<${Gallery} onAdminClick=${goAdmin} />`}
    ${view === 'login' && html`<${Login} onLogin=${login} onBack=${() => go('gallery')} />`}
    ${view === 'admin' && authed && html`<${Admin} onBack=${() => go('gallery')} onLogout=${logout} />`}
  </div>`;
}
ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);

/* Nav elevation on scroll */
addEventListener('scroll', () => {
  document.documentElement.toggleAttribute('data-scrolled', scrollY > 8);
}, { passive: true });