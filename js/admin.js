/* ===== Admin: login + dashboard ===== */
const EyeOffIcon = () => html`<${Icon} d=${['M17.94 17.94A10 10 0 0 1 12 19c-6.5 0-10-7-10-7a18 18 0 0 1 5.06-5.94', 'M9.9 4.24A9 9 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-2.16 3.19', 'M1 1l22 22', 'M14.12 14.12a3 3 0 1 1-4.24-4.24']} size=${18} />`;

function Login({ onLogin, onBack }) {
  const [pass, setPass] = useState('');
  const [show, setShow] = useState(false);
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
              <input id="pw" type=${show ? 'text' : 'password'} className=${'form-input has-toggle ' + (error ? 'invalid' : '')} placeholder="Enter admin password" value=${pass} onChange=${e => { setPass(e.target.value); setError(''); }} autoFocus autoComplete="current-password" />
              <button type="button" className="pw-toggle" onClick=${() => setShow(v => !v)} aria-label=${show ? 'Hide password' : 'Show password'} title=${show ? 'Hide password' : 'Show password'}>${show ? html`<${EyeOffIcon} />` : html`<${EyeIcon} />`}</button>
            </div>
            ${error && html`<div className="form-error"><${AlertIcon} /> ${error}</div>`}
          </div>
          <button type="submit" className="btn btn-primary btn-lg block" disabled=${busy}>${busy ? 'Checking…' : 'Sign in'}</button>
        </form>
        <button type="button" className="btn btn-ghost block" onClick=${onBack}><${ArrowLeftIcon} /> Back to gallery</button>
      </div>
    </div>`;
}

/* Crop to a centered square and compress, like social-app profile photos */
function cropSquare(file, size = 512) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height), c = document.createElement('canvas');
      c.width = c.height = Math.min(size, s);
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => (b ? resolve(b) : reject(new Error('Could not process the image'))), 'image/jpeg', 0.9);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file is not a valid image')); };
    img.src = url;
  });
}

function AvatarUploader({ value, name, onChange, onError }) {
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const ref = useRef(null);
  const handle = async f => {
    if (!f) return;
    if (!f.type.startsWith('image/')) return onError('Please choose an image file (JPG, PNG or WebP).');
    if (f.size > 10 * 1024 * 1024) return onError('That image is too large. The limit is 10 MB.');
    setBusy(true);
    try {
      const blob = await cropSquare(f);
      const path = `members/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error } = await sb.storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
      if (error) throw error;
      onChange(sb.storage.from('avatars').getPublicUrl(path).data.publicUrl);
    } catch (e) {
      const m = (e && e.message) || 'Upload failed';
      onError(/bucket not found/i.test(m) ? 'Photo storage is not set up yet. Open "Photo upload setup" on this page and run the SQL in Supabase.'
        : /row-level|policy|unauthorized/i.test(m) ? 'Supabase blocked the upload. Run the "Photo upload setup" SQL shown on this page.' : m);
    }
    setBusy(false);
  };
  return html`
    <div className="uploader">
      <div className=${'uploader-avatar ' + (drag ? 'drag' : '') + (busy ? ' busy' : '')} onClick=${() => ref.current && ref.current.click()}
        onDragOver=${e => { e.preventDefault(); setDrag(true); }} onDragLeave=${() => setDrag(false)}
        onDrop=${e => { e.preventDefault(); setDrag(false); handle(e.dataTransfer.files[0]); }} role="button" tabIndex="0" aria-label="Upload profile photo">
        <${Avatar} member=${{ avatar: value }} name=${name || '?'} size=${96} key=${value} />
        <span className="uploader-overlay">${busy ? html`<span className="spinner small"></span>` : html`<${UploadIcon} />`}</span>
      </div>
      <div className="uploader-actions">
        <div className="row wrap">
          <button type="button" className="btn btn-secondary btn-sm" onClick=${() => ref.current && ref.current.click()} disabled=${busy}><${UploadIcon} /> ${value ? 'Change photo' : 'Upload photo'}</button>
          ${value && html`<button type="button" className="btn btn-ghost btn-sm" onClick=${() => onChange('')} disabled=${busy}>Remove</button>`}
        </div>
        <div className="form-hint"><span>JPG, PNG or WebP. Cropped to a square automatically. You can also drop an image on the photo.</span></div>
      </div>
      <input ref=${ref} type="file" accept="image/*" hidden onChange=${e => { handle(e.target.files[0]); e.target.value = ''; }} />
    </div>`;
}

const DRIVE_THUMB = 'https://lh3.googleusercontent.com/d/';
function ThumbField({ value, onChange }) {
  const [text, setText] = useState(value || '');
  const [broken, setBroken] = useState(false);
  const valid = t => !!extractGDriveId(t) || t.startsWith(DRIVE_THUMB);
  useEffect(() => { if (!value) setText(t => (valid(t) ? '' : t)); setBroken(false); }, [value]);
  const change = e => {
    const v = e.target.value.trim(); setText(e.target.value);
    const id = extractGDriveId(v);
    if (id) onChange(DRIVE_THUMB + id); else if (v.startsWith(DRIVE_THUMB)) onChange(v); else onChange('');
  };
  const invalid = text.trim() !== '' && !valid(text.trim());
  return html`
    <div className="form-group">
      <label className="form-label">Thumbnail (Google Drive link)</label>
      <div className="input-affix"><${LinkIcon} />
        <input type="text" className=${'form-input ' + (invalid ? 'invalid' : '')} placeholder="Paste a Google Drive share link to the image" value=${text} onChange=${change} />
      </div>
      ${invalid ? html`<div className="form-error"><${AlertIcon} /> That is not a Google Drive link. Only Google Drive image links are accepted.</div>`
        : value ? html`<div className="thumb-line"><img src=${value} alt="" onError=${() => setBroken(true)} onLoad=${() => setBroken(false)} />
            ${broken ? html`<span className="form-error"><${AlertIcon} /> Can't load this image. In Drive, set sharing to "Anyone with the link".</span>` : html`<span className="form-hint ok"><${CheckIcon} /> Thumbnail ready.</span>`}</div>`
        : html`<div className="form-hint"><span>Upload the image to Google Drive, set sharing to "Anyone with the link", then paste the link here.</span></div>`}
    </div>`;
}

const EMPTY_MEMBER = { name: '', avatar: '', bio: '', links: {} };
const EMPTY_FORM = { title: '', hero: '', ign: '', url: '', thumb: '', duration: '', clip_type: 'Clip', description: '', items: [{ hero: '', skin: '' }] };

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
  const [members, setMembers] = useState([]);
  const [membersError, setMembersError] = useState(false);
  const [memberForm, setMemberForm] = useState(EMPTY_MEMBER);
  const [memberEditId, setMemberEditId] = useState(null);
  const [mSaving, setMSaving] = useState(false);
  const [setupDone, setSetupDone] = useState(() => { try { return localStorage.getItem('ainezta_storage_ok') === '1'; } catch { return false; } });
  const markSetup = () => { try { localStorage.setItem('ainezta_storage_ok', '1'); } catch {} setSetupDone(true); };
  const set = patch => setForm(p => ({ ...p, ...patch }));

  const fetchClips = async () => {
    setLoading(true);
    const { data, error } = await sb.from('clips').select('*').order('created_at', { ascending: false });
    if (!error) { setClips(data || []); setSelected(sel => sel.filter(id => (data || []).some(c => c.id === id))); }
    setLoading(false);
  };
  useEffect(() => { fetchClips(); fetchMembers(); }, []);
  useEffect(() => {
    if (page !== 'members' || setupDone) return;
    sb.storage.from('avatars').list('', { limit: 1 }).then(({ error }) => { if (!error) markSetup(); }).catch(() => {});
  }, [page]);

  const toast = msg => SwalBW.fire({ toast: true, position: 'top-end', icon: 'success', title: msg, showConfirmButton: false, timer: 2200, timerProgressBar: true, iconColor: '#a1a1aa' });
  const fail = text => SwalBW.fire({ icon: 'error', title: 'Something went wrong',
    text: /\bitems\b/i.test(text) && /column|schema/i.test(text) ? 'The database has no "items" column yet. In Supabase, open the SQL Editor and run: ' + ITEMS_SQL
      : /description/i.test(text) ? 'The database has no "description" column yet. In Supabase, open the SQL Editor and run: alter table clips add column description text;' : text });
  const setItem = (i, patch) => setForm(p => ({ ...p, items: p.items.map((it, k) => (k === i ? { ...it, ...patch } : it)) }));
  const addItem = () => setForm(p => ({ ...p, items: [...p.items, { hero: '', skin: '' }] }));
  const removeItem = i => setForm(p => ({ ...p, items: p.items.filter((_, k) => k !== i) }));
  const resetForm = () => { setForm(EMPTY_FORM); setEditId(null); };
  const go = id => { if (id === 'upload' && page !== 'upload') { /* keep edit state if editing */ } setPage(id); window.scrollTo({ top: 0 }); };

  const submit = async e => {
    e && e.preventDefault();
    const isEnt = form.clip_type === 'Entrance Animation';
    const items = isEnt ? cleanItems(form.items) : [];
    if (!form.title.trim()) return SwalBW.fire({ icon: 'warning', title: 'Missing fields', text: isEnt ? 'Video title is required.' : 'Skin name and hero are required.' });
    if (isEnt ? !items.length : !form.hero.trim()) return SwalBW.fire({ icon: 'warning', title: 'Missing fields', text: isEnt ? 'Add at least one hero that appears in the video.' : 'Skin name and hero are required.' });
    setSaving(true);
    const heroes = [...new Set(items.map(i => i.hero))];
    const hero = isEnt ? (heroes.length > 1 ? 'Mixed' : heroes[0]) : form.hero.trim();
    const payload = { ...form, title: form.title.trim(), hero, items: isEnt ? items : null, clip_type: form.clip_type || 'Clip', date: new Date().toISOString().slice(0, 10) };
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
    setForm({ title: c.title || '', hero: c.hero || '', ign: c.ign || '', url: c.url || '', thumb: c.thumb || '', duration: c.duration || '', clip_type: c.clip_type || 'Clip', description: c.description || '',
      items: Array.isArray(c.items) && c.items.length ? c.items : (isEntrance(c) && c.hero && c.hero !== 'Mixed' ? [{ hero: c.hero, skin: c.title || '' }] : [{ hero: '', skin: '' }]) });
    setEditId(c.id); go('upload');
  };

  /* ----- Members ----- */
  const fetchMembers = async () => {
    const { data, error } = await sb.from('members').select('*').order('name');
    if (error) { setMembersError(true); setMembers([]); } else { setMembersError(false); setMembers(data || []); }
  };
  const setM = patch => setMemberForm(p => ({ ...p, ...patch }));
  const setLink = (k, v) => setMemberForm(p => ({ ...p, links: { ...p.links, [k]: v } }));
  const resetMember = () => { setMemberForm(EMPTY_MEMBER); setMemberEditId(null); };
  const clipCount = m => clips.filter(c => ownerNames(c).some(n => n.toLowerCase() === m.name.toLowerCase())).length;
  const memberNames = new Set(members.map(m => m.name.toLowerCase()));
  const unmatched = [...new Map(clips.flatMap(ownerNames).map(n => [n.toLowerCase(), n])).values()].filter(n => !memberNames.has(n.toLowerCase()));

  const submitMember = async e => {
    e && e.preventDefault();
    const name = memberForm.name.trim();
    if (!name) return SwalBW.fire({ icon: 'warning', title: 'Name required', text: 'Enter the member name. It must match the Owner name used in clips.' });
    setMSaving(true);
    const links = Object.fromEntries(Object.entries(memberForm.links).map(([k, v]) => [k, (v || '').trim()]).filter(([, v]) => v));
    const payload = { name, avatar: memberForm.avatar.trim(), bio: memberForm.bio.trim(), links };
    const { error } = memberEditId !== null ? await sb.from('members').update(payload).eq('id', memberEditId) : await sb.from('members').insert([payload]);
    if (error) fail(error.code === '23505' ? 'A member with that name already exists.' : /relation|schema cache|does not exist/i.test(error.message) ? 'The members table is not set up yet. Run the SQL shown on this page in Supabase.' : error.message);
    else { toast(memberEditId !== null ? 'Member updated' : 'Member added'); resetMember(); await fetchMembers(); }
    setMSaving(false);
  };
  const editMember = m => { setMemberForm({ name: m.name || '', avatar: m.avatar || '', bio: m.bio || '', links: m.links || {} }); setMemberEditId(m.id); window.scrollTo({ top: 0 }); };
  const removeMember = m => SwalBW.fire({ title: `Delete ${m.name}?`, text: 'Only the profile is removed. Their clips stay in the library.', icon: 'warning', showCancelButton: true, confirmButtonColor: '#ef4444', confirmButtonText: 'Delete' })
    .then(async r => { if (!r.isConfirmed) return; const { error } = await sb.from('members').delete().eq('id', m.id); if (error) fail(error.message); else { toast('Member deleted'); await fetchMembers(); } });

  const confirmLogout = () => SwalBW.fire({ title: 'Sign out?', icon: 'question', showCancelButton: true, confirmButtonText: 'Sign out' }).then(r => r.isConfirmed && onLogout());

  const entranceCount = clips.filter(isEntrance).length;
  const regularCount = clips.filter(isRegular).length;
  const heroCount = countHeroes(clips);
  const noVideo = clips.filter(c => !c.url).length;
  const heroTally = tallyHeroes(clips).slice(0, 6);
  const heroMax = heroTally.length ? heroTally[0][1] : 1;
  const entPct = clips.length ? Math.round((entranceCount / clips.length) * 100) : 0;
  const navItems = [['dashboard', 'Dashboard', GridIcon], ['upload', editId ? 'Edit clip' : 'Add clip', UploadIcon], ['clips', 'Manage clips', ListIcon], ['members', 'Members', UsersIcon]];

  const tableRows = clips.filter(c =>
    (tType === 'all' || (tType === 'entrance' ? isEntrance(c) : isRegular(c))) &&
    (!tq || [c.title, c.hero, c.ign, ...itemsSearchText(c)].some(v => (v || '').toLowerCase().includes(tq.toLowerCase()))));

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
            <td>${heroLabel(c)}</td>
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
            <button className="btn btn-primary btn-sm" onClick=${() => { resetForm(); go('upload'); }}><${PlusIcon} /> <span className="hide-sm">New clip</span></button>
          </div>
        </header>

        <main className="admin-content">
          ${page === 'dashboard' && html`
            <div className="page-title"><h1>Welcome back</h1><p>What would you like to do today?</p></div>
            <div className="actions">
              ${[['upload', UploadIcon, 'Add a clip', 'Upload a new gameplay clip or entrance animation', () => { resetForm(); go('upload'); }],
                 ['clips', ListIcon, 'Manage clips', 'Edit, search or delete clips in the library', () => go('clips')],
                 ['members', UsersIcon, 'Members', 'Add or edit profiles of members and owners', () => go('members')],
                 ['site', EyeIcon, 'View the site', 'See what visitors see', onBack]].map(([k, Ico, t, d, fn]) => html`
                <button key=${k} className="action" onClick=${fn}><span className="action-icon"><${Ico} /></span><span className="action-text"><strong>${t}</strong><span>${d}</span></span><${ArrowRightIcon} /></button>`)}
            </div>
            <div className="metrics">
              <div className="metric"><span>Total clips</span><strong>${clips.length}</strong></div>
              <div className="metric"><span>Entrance animations</span><strong className="c-entrance">${entranceCount}</strong></div>
              <div className="metric"><span>Gameplay clips</span><strong className="c-clip">${regularCount}</strong></div>
              <div className="metric"><span>Heroes covered</span><strong>${heroCount}</strong></div>
            </div>
            ${noVideo > 0 && html`<div className="banner"><${AlertIcon} /> ${noVideo} clip${noVideo > 1 ? 's have' : ' has'} no video URL attached.
              <button className="text-btn" onClick=${() => go('clips')}>Review</button></div>`}
            ${clips.length > 0 && html`
              <div className="split">
                <div className="panel pad">
                  <h3>Library mix</h3>
                  <div className="mix-bar"><span style=${{ width: entPct + '%' }}></span></div>
                  <div className="mix-legend"><span><i className="dot solid"></i>Entrances <strong>${entranceCount}</strong></span><span><i className="dot"></i>Clips <strong>${regularCount}</strong></span></div>
                </div>
                <div className="panel pad">
                  <h3>Top heroes</h3>
                  <div className="bars">${heroTally.map(([h, n]) => html`
                    <div key=${h} className="bar-row"><span className="bar-name">${h}</span><div className="bar-track"><i style=${{ width: Math.max(6, (n / heroMax) * 100) + '%' }}></i></div><span className="bar-n">${n}</span></div>`)}</div>
                </div>
              </div>`}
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
                  <h3><span className="step-badge">1</span> Clip details</h3>
                  <div className="form-group">
                    <label className="form-label">What are you uploading?</label>
                    <div className="choice-grid">
                      ${[['Clip', 'Gameplay clip', 'Kills, combos and highlights from a match'], ['Entrance Animation', 'Entrance animation', 'The cutscene when a hero enters with a skin']].map(([v, t, d]) => html`
                        <button type="button" key=${v} className=${'choice ' + (form.clip_type === v ? 'on' : '')} onClick=${() => set({ clip_type: v })}><strong>${t}</strong><span>${d}</span></button>`)}
                    </div>
                  </div>
                  <datalist id="hero-list">${HEROES.map(h => html`<option key=${h} value=${h}></option>`)}</datalist>
                  <div className="form-grid">
                    ${form.clip_type === 'Entrance Animation' ? html`
                      <div className="form-group span2"><label className="form-label">Video title <em>*</em></label>
                        <input type="text" className="form-input" placeholder="e.g. Collector entrances vol. 1" value=${form.title} onChange=${e => set({ title: e.target.value })} />
                        <div className="form-hint"><span>A name for this entrance video.</span></div></div>
                      <div className="form-group span2"><label className="form-label">Heroes and skins in this video <em>*</em></label>
                        <div className="items">
                          ${form.items.map((it, i) => html`
                            <div key=${i} className="item-row">
                              <span className="item-n">${i + 1}</span>
                              <input type="text" className="form-input" list="hero-list" placeholder="Hero" value=${it.hero} onChange=${e => setItem(i, { hero: e.target.value })} />
                              <input type="text" className="form-input" placeholder="Skin" value=${it.skin} onChange=${e => setItem(i, { skin: e.target.value })} />
                              <button type="button" className="icon-btn" aria-label="Remove hero" disabled=${form.items.length < 2} onClick=${() => removeItem(i)}><${XIcon} /></button>
                            </div>`)}
                        </div>
                        <div><button type="button" className="btn btn-secondary btn-sm" onClick=${addItem}><${PlusIcon} /> Add another hero</button></div>
                        <div className="form-hint"><span>One video can show many heroes and skins. Add each one that appears. With more than one hero, the clip shows as "Mixed" automatically.</span></div></div>
                      <div className="form-group"><label className="form-label">Duration</label>
                        <input type="text" className="form-input" placeholder="e.g. 0:15" value=${form.duration} onChange=${e => set({ duration: e.target.value })} /></div>
                      <div className="form-group"><label className="form-label">Owner</label>
                        <input type="text" className="form-input" placeholder="Clip owner" value=${form.ign} onChange=${e => set({ ign: e.target.value })} />
                        <div className="form-hint"><span>Separate multiple owners with commas.</span></div></div>`
                    : html`
                      <div className="form-group span2"><label className="form-label">Skin name <em>*</em></label>
                        <input type="text" className="form-input" placeholder="e.g. Street Punk" value=${form.title} onChange=${e => set({ title: e.target.value })} /></div>
                      <div className="form-group"><label className="form-label">Hero <em>*</em></label>
                        <input type="text" className="form-input" list="hero-list" placeholder="Type hero name" value=${form.hero} onChange=${e => set({ hero: e.target.value })} /></div>
                      <div className="form-group"><label className="form-label">Duration</label>
                        <input type="text" className="form-input" placeholder="e.g. 0:15" value=${form.duration} onChange=${e => set({ duration: e.target.value })} /></div>
                      <div className="form-group span2"><label className="form-label">Owner</label>
                        <input type="text" className="form-input" placeholder="Clip owner" value=${form.ign} onChange=${e => set({ ign: e.target.value })} />
                        <div className="form-hint"><span>Separate multiple owners with commas.</span></div></div>`}
                    <div className="form-group span2"><label className="form-label">Description</label>
                      <textarea className="form-input" rows="4" maxLength="600" placeholder="Details about this clip: what happens, rank or match info, editing notes, credits…" value=${form.description} onChange=${e => set({ description: e.target.value })}></textarea>
                      <div className="form-hint"><span>Shown to visitors when they open the clip.</span><span className="char-count">${(form.description || '').length}/600</span></div></div>
                  </div>
                </div>

                <div className="panel pad">
                  <h3><span className="step-badge">2</span> Video and thumbnail</h3>
                  <${GDriveConverter} value=${form.url} onChange=${url => set({ url })} />
                  <${ThumbField} key=${editId === null ? 'new' : editId} value=${form.thumb} onChange=${thumb => set({ thumb })} />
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
                      <div className="card-hero">${heroLabel({ hero: form.hero, items: form.clip_type === 'Entrance Animation' ? form.items : [] }) || 'Hero'}</div>
                      <h3 className="card-title">${form.title || (form.clip_type === 'Entrance Animation' ? 'Video title' : 'Skin name')}</h3>
                      <div className="card-foot"><span className="card-owner">${(form.ign || '').split(',')[0].trim() || 'Owner'}</span></div>
                    </div>
                  </div>
                  <div className="form-hint"><span>This is how the card appears in the gallery.</span></div>
                </div>
              </aside>
            </form>`}

          ${page === 'members' && html`
            <div className="page-title"><h1>Members</h1><p>Profiles for Ainezta members and clip owners. A profile links to clips automatically when its name matches the clip's Owner.</p></div>
            ${membersError && html`<div className="banner"><${AlertIcon} /><div>The members table isn't set up yet. Run this in the Supabase SQL Editor, then refresh:<pre className="sql">${MEMBERS_SQL}</pre></div></div>`}
            ${!setupDone && html`<details className="setup"><summary>Photo upload setup (one-time)</summary><p>Profile photos are stored in a public Supabase Storage bucket named <strong>avatars</strong>. Run this once in the SQL Editor:</p><pre className="sql">${STORAGE_SQL}</pre><button type="button" className="btn btn-secondary btn-sm" onClick=${markSetup}><${CheckIcon} /> I already ran this, hide it</button></details>`}
            <form className="editor" onSubmit=${submitMember}>
              <div className="editor-main">
                <div className="panel pad">
                  <h3>${memberEditId !== null ? 'Edit member' : 'Add member'}</h3>
                  ${memberEditId === null && unmatched.length > 0 && html`
                    <div className="form-group"><label className="form-label">Owners in your clips without a profile</label>
                      <div className="chips-inline">${unmatched.map(n => html`<button type="button" key=${n} className="chip" onClick=${() => setM({ name: n })}>${n}</button>`)}</div></div>`}
                  <div className="form-grid">
                    <div className="form-group span2"><label className="form-label">Name <em>*</em></label>
                      <input type="text" className="form-input" placeholder="Must match the Owner name in clips" value=${memberForm.name} onChange=${e => setM({ name: e.target.value })} /></div>
                    <div className="form-group span2"><label className="form-label">Profile photo</label>
                      <${AvatarUploader} value=${memberForm.avatar} name=${memberForm.name} onChange=${url => { setM({ avatar: url }); if (url) markSetup(); }} onError=${msg => { if (/SQL/.test(msg)) { try { localStorage.removeItem('ainezta_storage_ok'); } catch {} setSetupDone(false); } fail(msg); }} /></div>
                    <div className="form-group span2"><label className="form-label">Bio</label>
                      <textarea className="form-input" rows="3" maxLength="300" placeholder="A short intro about this member" value=${memberForm.bio} onChange=${e => setM({ bio: e.target.value })}></textarea>
                      <div className="form-hint"><span className="char-count">${memberForm.bio.length}/300</span></div></div>
                    ${SOCIALS.map(([k, label]) => html`
                      <div className="form-group" key=${k}><label className="form-label">${label}</label>
                        <div className="input-affix"><${SocialIcon} k=${k} /><input type="text" className="form-input" placeholder=${k === 'discord' ? 'Username or invite link' : 'https://…'} value=${memberForm.links[k] || ''} onChange=${e => setLink(k, e.target.value)} /></div></div>`)}
                  </div>
                  <div className="row wrap">
                    <button type="submit" className="btn btn-primary btn-lg" disabled=${mSaving}>${mSaving ? 'Saving…' : memberEditId !== null ? 'Save changes' : 'Add member'}</button>
                    ${memberEditId !== null && html`<button type="button" className="btn btn-secondary btn-lg" onClick=${resetMember}>Cancel</button>`}
                  </div>
                </div>
              </div>
              <aside className="editor-side">
                <div className="panel pad sticky">
                  <h3>Live preview</h3>
                  <div className="profile-preview">
                    <${Avatar} member=${memberForm} name=${memberForm.name || 'Name'} size=${72} />
                    <div className="team-name">${memberForm.name || 'Member name'}</div>
                    <p className="profile-bio">${memberForm.bio || 'Bio appears here.'}</p>
                    <${SocialLinks} links=${memberForm.links} />
                  </div>
                </div>
              </aside>
            </form>
            <div className="panel">
              <div className="panel-head"><h3>All members (${members.length})</h3></div>
              ${members.length === 0 ? html`<div className="state"><h3>No members yet</h3><p>Add the first profile above.</p></div>` : html`
                <div className="table-wrap"><table className="table">
                  <thead><tr><th>Member</th><th>Clips</th><th>Links</th><th className="right">Actions</th></tr></thead>
                  <tbody>${members.map(m => html`
                    <tr key=${m.id}>
                      <td><div className="cell-clip"><${Avatar} member=${m} size=${34} /><strong>${m.name}</strong></div></td>
                      <td>${clipCount(m)}</td>
                      <td>${Object.values(m.links || {}).filter(Boolean).length}</td>
                      <td><div className="row end">
                        <button type="button" className="btn btn-secondary btn-sm" onClick=${() => editMember(m)}><${EditIcon} /> Edit</button>
                        <button type="button" className="btn btn-danger btn-sm" onClick=${() => removeMember(m)} aria-label="Delete"><${TrashIcon} /></button>
                      </div></td>
                    </tr>`)}</tbody>
                </table></div>`}
            </div>`}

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
        <button className="dock-item hide-xs" data-label="View site" aria-label="View site" onClick=${onBack}><${EyeIcon} /></button>
        <button className="dock-item danger" data-label="Sign out" aria-label="Sign out" onClick=${confirmLogout}><${LogoutIcon} /></button>
      </nav>
    </div>`;
}
