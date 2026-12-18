/* ===== Admin: login + dashboard ===== */
function Login({ onLogin, onBack }) {
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async e => {
    e.preventDefault();
    if (!pass) return setError('Enter your password.');
    if (!(window.crypto && crypto.subtle)) return setError('Secure login needs HTTPS or localhost.');
    setBusy(true); setError('');
    const h = await sha256('ainezta:' + pass);
    if (h === ADMIN_PASSWORD_HASH) onLogin();
    else { setError('Incorrect password. Please try again.'); setPass(''); setBusy(false); }
  };

  return html`
    <div className="login-page">
      <div className="login-card">
        <img className="login-logo" src="ainezta.webp" alt="Ainezta" />
        <h1>Admin sign in</h1>
        <p>Enter your password to manage the clip library.</p>
        <form onSubmit=${submit}>
          <div className="form-group">
            <label className="form-label" htmlFor="pw">Password</label>
            <div className="input-affix"><${LockIcon} />
              <input id="pw" type="password" className=${'form-input ' + (error ? 'invalid' : '')} placeholder="Enter admin password" value=${pass} onChange=${e => { setPass(e.target.value); setError(''); }} autoFocus autoComplete="current-password" />
            </div>
            ${error && html`<div className="form-error"><${AlertIcon} /> ${error}</div>`}
          </div>
          <button type="submit" className="btn btn-primary btn-lg block" disabled=${busy}>${busy ? 'Checking…' : 'Sign in'}</button>
        </form>
        <button type="button" className="btn btn-ghost block" onClick=${onBack}><${ArrowLeftIcon} /> Back to gallery</button>
      </div>
    </div>`;
}

const EMPTY_FORM = { title: '', hero: '', ign: '', url: '', thumb: '', duration: '', clip_type: 'Clip', description: '' };

function Admin({ onBack, onLogout }) {
  const [page, setPage] = useState('dashboard');
  const [clips, setClips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [tq, setTq] = useState('');
  const [tType, setTType] = useState('all');
  const [selected, setSelected] = useState([]);
  const lastIdx = useRef(null);
  const set = patch => setForm(p => ({ ...p, ...patch }));

  const fetchClips = async () => {
    setLoading(true);
    const { data, error } = await sb.from('clips').select('*').order('created_at', { ascending: false });
    if (!error) { setClips(data || []); setSelected(sel => sel.filter(id => (data || []).some(c => c.id === id))); }
    setLoading(false);
  };
  useEffect(() => { fetchClips(); }, []);

  const toast = msg => SwalBW.fire({ toast: true, position: 'top-end', icon: 'success', title: msg, showConfirmButton: false, timer: 2200, timerProgressBar: true, iconColor: '#a1a1aa' });
  const fail = text => SwalBW.fire({ icon: 'error', title: 'Something went wrong',
    text: /description/i.test(text) ? 'The database has no "description" column yet. In Supabase, open the SQL Editor and run: alter table clips add column description text;' : text });
  const resetForm = () => { setForm(EMPTY_FORM); setEditId(null); };
  const go = id => { if (id === 'upload' && page !== 'upload') { /* keep edit state if editing */ } setPage(id); window.scrollTo({ top: 0 }); };

  const submit = async e => {
    e && e.preventDefault();
    if (!form.title.trim() || !form.hero.trim()) return SwalBW.fire({ icon: 'warning', title: 'Missing fields', text: 'Skin name and hero are required.' });
    setSaving(true);
    const payload = { ...form, title: form.title.trim(), hero: form.hero.trim(), clip_type: form.clip_type || 'Clip', date: new Date().toISOString().slice(0, 10) };
    if (editId !== null) {
      const { error } = await sb.from('clips').update(payload).eq('id', editId);
      if (error) fail(error.message); else { toast('Clip updated'); resetForm(); await fetchClips(); setPage('clips'); }
    } else {
      const { error } = await sb.from('clips').insert([payload]);
      if (error) fail(error.message); else { toast('Clip added'); resetForm(); await fetchClips(); setPage('clips'); }
    }
    setSaving(false);
  };

  const remove = c => SwalBW.fire({
    title: 'Delete this clip?', text: `"${c.title}" will be removed permanently.`, icon: 'warning',
    showCancelButton: true, confirmButtonColor: '#ef4444', confirmButtonText: 'Delete',
  }).then(async r => {
    if (!r.isConfirmed) return;
    const { error } = await sb.from('clips').delete().eq('id', c.id);
    if (error) fail(error.message); else { toast('Clip deleted'); await fetchClips(); }
  });

  const edit = c => {
    setForm({ title: c.title || '', hero: c.hero || '', ign: c.ign || '', url: c.url || '', thumb: c.thumb || '', duration: c.duration || '', clip_type: c.clip_type || 'Clip', description: c.description || '' });
    setEditId(c.id); go('upload');
  };

  const confirmLogout = () => SwalBW.fire({ title: 'Sign out?', icon: 'question', showCancelButton: true, confirmButtonText: 'Sign out' }).then(r => r.isConfirmed && onLogout());

  const entranceCount = clips.filter(isEntrance).length;
  const regularCount = clips.filter(isRegular).length;
  const heroCount = new Set(clips.map(c => c.hero).filter(Boolean)).size;
  const noVideo = clips.filter(c => !c.url).length;
  const navItems = [['dashboard', 'Dashboard', GridIcon], ['upload', editId ? 'Edit clip' : 'Add clip', UploadIcon], ['clips', 'Manage clips', ListIcon]];

  const tableRows = clips.filter(c =>
    (tType === 'all' || (tType === 'entrance' ? isEntrance(c) : isRegular(c))) &&
    (!tq || [c.title, c.hero, c.ign].some(v => (v || '').toLowerCase().includes(tq.toLowerCase()))));

  const pick = (id, idx, shift) => {
    if (shift && lastIdx.current !== null) {
      const [a, b] = [Math.min(lastIdx.current, idx), Math.max(lastIdx.current, idx)];
      const ids = tableRows.slice(a, b + 1).map(c => c.id);
      setSelected(sel => [...new Set([...sel, ...ids])]);
    } else setSelected(sel => (sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id]));
    lastIdx.current = idx;
  };
  const rowClick = (e, c, idx) => {
    if (e.target.closest('button, a, input')) return;
    if (e.ctrlKey || e.metaKey || e.shiftKey || selected.length) pick(c.id, idx, e.shiftKey);
  };
  const selectAll = () => setSelected(tableRows.map(c => c.id));
  const clearSel = () => { setSelected([]); lastIdx.current = null; };

  const bulkDelete = () => SwalBW.fire({
    title: `Delete ${selected.length} clip${selected.length > 1 ? 's' : ''}?`, text: 'They will be removed from the database permanently.', icon: 'warning',
    showCancelButton: true, confirmButtonColor: '#ef4444', confirmButtonText: `Delete ${selected.length}`,
  }).then(async r => {
    if (!r.isConfirmed) return;
    const { error } = await sb.from('clips').delete().in('id', selected);
    if (error) fail(error.message); else { toast(`${selected.length} clip${selected.length > 1 ? 's' : ''} deleted`); clearSel(); await fetchClips(); }
  });

  useEffect(() => {
    const onKey = e => {
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      if (e.key === 'Escape') clearSel();
      if (page === 'clips' && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); selectAll(); }
      if (page === 'clips' && e.key === 'Delete' && selected.length) bulkDelete();
    };
    document.addEventListener('keydown', onKey); return () => document.removeEventListener('keydown', onKey);
  });
  useEffect(() => { clearSel(); }, [page, tq, tType]);


  const ClipTable = ({ rows, compact, selectable }) => html`
    <div className="table-wrap">
      <table className="table">
        <thead><tr>${selectable && html`<th className="chk-col"><input type="checkbox" className="chk" checked=${rows.length > 0 && selected.length === rows.length} onChange=${() => (selected.length === rows.length ? clearSel() : selectAll())} aria-label="Select all" /></th>`}<th>Clip</th><th>Category</th><th>Hero</th>${!compact && html`<th>Owner</th><th>Duration</th><th>Source</th>`}<th className="right">Actions</th></tr></thead>
        <tbody>${rows.map((c, idx) => html`
          <tr key=${c.id} className=${selectable ? 'selectable ' + (selected.includes(c.id) ? 'sel' : '') : ''} onClick=${selectable ? (e => rowClick(e, c, idx)) : undefined}>
            ${selectable && html`<td className="chk-col"><input type="checkbox" className="chk" checked=${selected.includes(c.id)} onChange=${() => {}} onClick=${e => { e.stopPropagation(); pick(c.id, idx, e.shiftKey); }} aria-label="Select clip" /></td>`}
            <td><div className="cell-clip">
              <div className="mini-thumb">${c.thumb ? html`<img src=${c.thumb} alt="" onError=${e => (e.target.style.display = 'none')} />` : html`<${FilmIcon} />`}</div>
              <strong>${c.title}</strong>
            </div></td>
            <td><span className=${'badge static ' + (isEntrance(c) ? 'entrance' : 'clip')}>${typeLabel(c)}</span></td>
            <td>${c.hero}</td>
            ${!compact && html`
              <td>${c.ign || '—'}</td>
              <td>${c.duration || '—'}</td>
              <td><span className=${'tag ' + (c.url ? '' : 'warn')}>${c.url?.includes('drive.google') ? 'Google Drive' : c.url ? 'Direct URL' : 'No video'}</span></td>`}
            <td><div className="row end">
              <button className="btn btn-secondary btn-sm" onClick=${() => edit(c)}><${EditIcon} /> Edit</button>
              <button className="btn btn-danger btn-sm" onClick=${() => remove(c)} aria-label="Delete"><${TrashIcon} /></button>
            </div></td>
          </tr>`)}</tbody>
      </table>
    </div>`;

  return html`
    <div className="admin">
      <div className="admin-main">
        <header className="topbar">
          <div className="row"><button className="brand" onClick=${onBack} aria-label="View site"><img src="ainezta.webp" alt="" /><span>Ainezta Clips</span></button><span className="topbar-tag">Admin</span></div>
          <div className="row">
            <span className=${'status ' + (loading ? '' : 'ok')}><i></i>Connected to Supabase</span>
            <button className="btn btn-primary btn-sm" onClick=${() => { resetForm(); go('upload'); }}><${PlusIcon} /> New clip</button>
          </div>
        </header>

        <main className="admin-content">
          ${page === 'dashboard' && html`
            <div className="page-title"><h1>Overview</h1><p>A snapshot of your MLBB clip library.</p></div>
            <div className="metrics">
              <div className="metric"><span>Total clips</span><strong>${clips.length}</strong></div>
              <div className="metric"><span>Entrance animations</span><strong className="c-entrance">${entranceCount}</strong></div>
              <div className="metric"><span>Gameplay clips</span><strong className="c-clip">${regularCount}</strong></div>
              <div className="metric"><span>Heroes covered</span><strong>${heroCount}</strong></div>
            </div>
            ${noVideo > 0 && html`<div className="banner"><${AlertIcon} /> ${noVideo} clip${noVideo > 1 ? 's have' : ' has'} no video URL attached.
              <button className="text-btn" onClick=${() => go('clips')}>Review</button></div>`}
            <div className="panel">
              <div className="panel-head"><h3>Recent uploads</h3><button className="btn btn-ghost btn-sm" onClick=${() => go('clips')}>View all <${ArrowRightIcon} /></button></div>
              ${loading ? html`<div className="state"><div className="spinner"></div></div>`
                : clips.length === 0 ? html`<div className="state"><h3>No clips yet</h3><p>Add your first clip to get started.</p><button className="btn btn-primary" onClick=${() => go('upload')}>Add a clip</button></div>`
                : html`<${ClipTable} rows=${clips.slice(0, 5)} compact />`}
            </div>
            <div className="panel pad">
              <h3>Quick tips</h3>
              <ul className="tips">
                <li>Clips are stored in Supabase and appear for visitors instantly. No redeploy needed.</li>
                <li>Tag each upload as an Entrance Animation or Clip so visitors can browse by collection.</li>
                <li>Host videos on Google Drive: paste the share link and it is converted automatically.</li>
              </ul>
            </div>`}

          ${page === 'upload' && html`
            <div className="page-title"><h1>${editId ? 'Edit clip' : 'Add a new clip'}</h1><p>${editId ? 'Update the details saved in the database.' : 'Fill in the details below. The clip is saved straight to Supabase.'}</p></div>
            <form className="editor" onSubmit=${submit}>
              <div className="editor-main">
                <div className="panel pad">
                  <h3>Details</h3>
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <div className="segmented">
                      ${[['Clip', 'Gameplay clip'], ['Entrance Animation', 'Entrance animation']].map(([v, l]) => html`
                        <button type="button" key=${v} className=${form.clip_type === v ? 'on ' + getTypeKey(v) : ''} onClick=${() => set({ clip_type: v })}>${l}</button>`)}
                    </div>
                  </div>
                  <div className="form-grid">
                    <div className="form-group span2"><label className="form-label">Skin name <em>*</em></label>
                      <input type="text" className="form-input" placeholder="e.g. Street Punk" value=${form.title} onChange=${e => set({ title: e.target.value })} /></div>
                    <div className="form-group"><label className="form-label">Hero <em>*</em></label>
                      <input type="text" className="form-input" list="hero-list" placeholder="Type hero name" value=${form.hero} onChange=${e => set({ hero: e.target.value })} />
                      <datalist id="hero-list">${HEROES.map(h => html`<option key=${h} value=${h}></option>`)}</datalist></div>
                    <div className="form-group"><label className="form-label">Duration</label>
                      <input type="text" className="form-input" placeholder="e.g. 0:15" value=${form.duration} onChange=${e => set({ duration: e.target.value })} /></div>
                    <div className="form-group span2"><label className="form-label">Owner</label>
                      <input type="text" className="form-input" placeholder="Clip owner" value=${form.ign} onChange=${e => set({ ign: e.target.value })} />
                      <div className="form-hint"><span>Separate multiple owners with commas.</span></div></div>
                    <div className="form-group span2"><label className="form-label">Description</label>
                      <textarea className="form-input" rows="4" maxLength="600" placeholder="Details about this clip: what happens, rank or match info, editing notes, credits…" value=${form.description} onChange=${e => set({ description: e.target.value })}></textarea>
                      <div className="form-hint"><span>Shown to visitors when they open the clip.</span><span className="char-count">${(form.description || '').length}/600</span></div></div>
                  </div>
                </div>

                <div className="panel pad">
                  <h3>Media</h3>
                  <${GDriveConverter} value=${form.url} onChange=${url => set({ url })} />
                  <div className="form-group">
                    <label className="form-label">Thumbnail image URL</label>
                    <div className="input-affix"><${LinkIcon} />
                      <input type="text" className="form-input" placeholder="https://… (Imgur, Discord CDN or Google Drive image)" value=${form.thumb}
                        onChange=${e => { const v = e.target.value, id = extractGDriveId(v); set({ thumb: id ? `https://lh3.googleusercontent.com/d/${id}` : v }); }} />
                    </div>
                  </div>
                </div>

                <div className="row wrap">
                  <button type="submit" className="btn btn-primary btn-lg" disabled=${saving}>${saving ? 'Saving…' : editId ? 'Save changes' : 'Add to library'}</button>
                  <button type="button" className="btn btn-secondary btn-lg" onClick=${() => { resetForm(); go('clips'); }}>Cancel</button>
                </div>
              </div>

              <aside className="editor-side">
                <div className="panel pad sticky">
                  <h3>Live preview</h3>
                  <div className="card preview">
                    <div className="card-thumb">
                      ${form.thumb ? html`<img key=${form.thumb} src=${form.thumb} alt="" onError=${e => (e.target.style.display = 'none')} />` : null}
                      <div className="card-placeholder"><${FilmIcon} /></div>
                      <${TypeBadge} type=${form.clip_type} />
                      ${form.duration && html`<span className="card-duration">${form.duration}</span>`}
                    </div>
                    <div className="card-body">
                      <div className="card-hero">${form.hero || 'Hero'}</div>
                      <h3 className="card-title">${form.title || 'Skin name'}</h3>
                      <div className="card-foot"><span className="card-owner">${(form.ign || '').split(',')[0].trim() || 'Owner'}</span></div>
                    </div>
                  </div>
                  <div className="form-hint"><span>This is how the card appears in the gallery.</span></div>
                </div>
              </aside>
            </form>`}

          ${page === 'clips' && html`
            <div className="page-title"><h1>Manage clips</h1><p>${clips.length} clip${clips.length !== 1 ? 's' : ''} in the database. Tip: Ctrl+click to select several, Shift+click for a range, Ctrl+A for all.</p></div>
            <div className="panel">
              <div className="panel-tools">
                <div className="search small"><${SearchIcon} /><input placeholder="Search skin, hero or owner" value=${tq} onChange=${e => setTq(e.target.value)} /></div>
                <div className="segmented compact">
                  ${[['all', 'All'], ['entrance', 'Entrances'], ['clip', 'Clips']].map(([v, l]) => html`<button type="button" key=${v} className=${tType === v ? 'on' : ''} onClick=${() => setTType(v)}>${l}</button>`)}
                </div>
              </div>
              ${loading ? html`<div className="state"><div className="spinner"></div><p>Loading from database…</p></div>`
                : tableRows.length === 0 ? html`<div className="state"><h3>${clips.length ? 'No matches' : 'No clips yet'}</h3><p>${clips.length ? 'Try a different search or filter.' : 'Add your first clip to get started.'}</p></div>`
                : html`<${ClipTable} rows=${tableRows} selectable />`}
            </div>`}
        </main>
      </div>

      ${page === 'clips' && selected.length > 0 && html`
        <div className="bulkbar" role="toolbar">
          <span><strong>${selected.length}</strong> selected</span>
          ${selected.length < tableRows.length && html`<button className="btn btn-ghost btn-sm" onClick=${selectAll}>Select all ${tableRows.length}</button>`}
          <button className="btn btn-ghost btn-sm" onClick=${clearSel}>Clear</button>
          <button className="btn btn-danger btn-sm" onClick=${bulkDelete}><${TrashIcon} /> Delete selected</button>
        </div>`}
      <nav className="dock" aria-label="Admin navigation">
        ${navItems.map(([id, label, Ico]) => html`
          <button key=${id} className=${'dock-item ' + (page === id ? 'active' : '')} data-label=${label} aria-label=${label} onClick=${() => go(id)}>
            <${Ico} />${id === 'clips' && clips.length > 0 && html`<span className="dock-count">${clips.length > 99 ? '99+' : clips.length}</span>`}
          </button>`)}
        <span className="dock-sep"></span>
        <button className="dock-item" data-label="View site" aria-label="View site" onClick=${onBack}><${EyeIcon} /></button>
        <button className="dock-item danger" data-label="Sign out" aria-label="Sign out" onClick=${confirmLogout}><${LogoutIcon} /></button>
      </nav>
    </div>`;
}