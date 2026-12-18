/* ===== Footer ===== */
function Footer({ clips, onOpenFolder }) {
  const heroes = new Set(clips.map(c => c.hero).filter(Boolean)).size;
  return html`
    <footer className="footer">
      <div className="container footer-inner">
        <div className="footer-brand-col">
          <div className="brand"><img src="ainezta.webp" alt="" /><span>Ainezta Clips</span></div>
          <p>MLBB gameplay clips and entrance animations for GMV editors.</p>
        </div>
        <div>
          <div className="footer-title">Browse</div>
          <button className="footer-link" onClick=${() => onOpenFolder('Entrance Animation')}>Entrance animations</button>
          <button className="footer-link" onClick=${() => onOpenFolder('Clip')}>Gameplay clips</button>
        </div>
        <div>
          <div className="footer-title">Library</div>
          <span className="footer-link static">${clips.length} clips</span>
          <span className="footer-link static">${heroes} heroes</span>
        </div>
      </div>
      <div className="container footer-bottom">© 2026 Ainezta Clips. All rights reserved.</div>
    </footer>`;
}

/* ===== Folder cards ===== */
function FolderLanding({ clips, loading, onOpenFolder, favorites }) {
  const folders = [
    { key: 'Entrance Animation', typeKey: 'entrance', name: 'Entrance Animations',
      desc: 'Hero entrance cutscenes and skin intro sequences, ready for GMV openers.', items: clips.filter(isEntrance) },
    { key: 'Clip', typeKey: 'clip', name: 'Gameplay Clips',
      desc: 'Highlights, kills, combos and skill showcases to cut into your edits.', items: clips.filter(isRegular) },
  ];

  return html`
    <section className="section" id="folders">
      <div className="container">
        <div className="section-head">
          <div><h2>Browse the library</h2><p>Choose a collection, then filter by hero.</p></div>
        </div>
        <div className="folder-grid">
          ${folders.map(f => {
            const thumbs = f.items.filter(c => c.thumb).slice(0, 4);
            const saved = favorites.filter(id => f.items.some(c => String(c.id) === id)).length;
            return html`
              <button key=${f.key} className=${'folder ' + f.typeKey} onClick=${() => onOpenFolder(f.key)}>
                <div className="folder-top">
                  <span className="folder-icon"><${FolderIcon} /></span>
                  <span className="count-pill">${loading ? '…' : f.items.length} ${f.items.length === 1 ? 'clip' : 'clips'}</span>
                </div>
                <div className="folder-name">${f.name}</div>
                <div className="folder-desc">${f.desc}</div>
                <div className="folder-strip">
                  ${Array.from({ length: 4 }, (_, k) => thumbs[k]).map((c, k) => html`<div key=${k}>${c ? html`<img src=${c.thumb} alt="" loading="lazy" onError=${e => (e.target.style.display = 'none')} />` : null}</div>`)}
                </div>
                <div className="folder-foot">
                  <span className="link-arrow">Open collection <${ArrowRightIcon} /></span>
                  ${saved > 0 && html`<span className="saved-note"><${HeartIcon} filled size=${12} /> ${saved} saved</span>`}
                </div>
              </button>`;
          })}
        </div>
      </div>
    </section>`;
}

/* ===== Hero card carousel ===== */
function HeroCarousel({ slides }) {
  const n = slides.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || n < 2) return;
    const t = setInterval(() => setActive(a => (a + 1) % n), 3500);
    return () => clearInterval(t);
  }, [paused, n]);
  if (!n) return null;
  const go = d => setActive(a => (a + d + n) % n);
  return html`
    <div className="carousel" onMouseEnter=${() => setPaused(true)} onMouseLeave=${() => setPaused(false)}>
      <span className="carousel-glow"></span>
      <div className="carousel-stage">
        ${slides.map((src, i) => {
          let d = ((i - active) % n + n) % n; if (d > n / 2) d -= n;
          const ad = Math.abs(d);
          return html`
            <div key=${i} className=${'c-card ' + (d === 0 ? 'is-active' : '')} style=${{ '--d': d, '--ad': ad, zIndex: 10 - ad, opacity: ad > 1 ? 0 : 1, pointerEvents: ad > 1 ? 'none' : 'auto' }}
              onClick=${() => setActive(i)} aria-label=${'Show hero ' + (i + 1)}>
              ${src ? html`<img src=${src} alt="" draggable="false" onError=${e => (e.target.style.display = 'none')} />` : null}
              <${FilmIcon} />
            </div>`;
        })}
      </div>
      ${n > 1 && html`
        <div className="carousel-controls">
          <button className="icon-btn" onClick=${() => go(-1)} aria-label="Previous"><${ArrowLeftIcon} /></button>
          <div className="dots">${slides.map((_, i) => html`<button key=${i} className=${i === active ? 'on' : ''} onClick=${() => setActive(i)} aria-label=${'Go to slide ' + (i + 1)}></button>`)}</div>
          <button className="icon-btn" onClick=${() => go(1)} aria-label="Next"><${ArrowRightIcon} /></button>
        </div>`}
    </div>`;
}

/* ===== Gallery (home + browse) ===== */
function Gallery({ onAdminClick }) {
  const [clips, setClips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbOnline, setDbOnline] = useState(true);
  const [search, setSearch] = useState('');
  const [hero, setHero] = useState('All');
  const [sort, setSort] = useState('newest');
  const [openFolder, setOpenFolder] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [toast, setToast] = useState(null);
  const [showSaved, setShowSaved] = useState(false);
  const [favorites, setFavorites] = useState(loadFavorites);
  const searchRef = useRef(null);

  useEffect(() => {
    (async () => {
      const { data, error } = await sb.from('clips').select('*').order('created_at', { ascending: false });
      if (error) { console.error(error); setDbOnline(false); } else { setClips(data || []); setDbOnline(true); }
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    const onKey = e => {
      if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && searchRef.current) { e.preventDefault(); searchRef.current.focus(); }
    };
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
  }, []);

  const toggleFavorite = id => {
    const s = String(id), removing = favorites.includes(s);
    const next = removing ? favorites.filter(x => x !== s) : [...favorites, s];
    setFavorites(next); saveFavorites(next);
    setToast(removing ? 'Removed from saved' : 'Saved to favorites');
  };

  const resetView = () => { setHero('All'); setSearch(''); setSort('newest'); };
  const openFolderKey = key => { setOpenFolder(key); setShowSaved(false); resetView(); window.scrollTo({ top: 0 }); };
  const back = () => { setOpenFolder(null); setShowSaved(false); resetView(); window.scrollTo({ top: 0 }); };
  const openSaved = () => { setOpenFolder(null); setShowSaved(true); resetView(); window.scrollTo({ top: 0 }); };

  const folderClips = openFolder ? clips.filter(openFolder === 'Entrance Animation' ? isEntrance : isRegular) : clips;
  const q = search.toLowerCase();
  const filtered = folderClips
    .filter(c => (!showSaved || favorites.includes(String(c.id))) && (hero === 'All' || c.hero === hero)
      && (!q || [c.title, c.hero, c.ign, c.description].some(v => (v || '').toLowerCase().includes(q))))
    .sort((a, b) => sort === 'az' ? (a.title || '').localeCompare(b.title || '')
      : sort === 'hero' ? (a.hero || '').localeCompare(b.hero || '')
      : sort === 'oldest' ? new Date(a.created_at) - new Date(b.created_at) : 0);
  const heroesUsed = ['All', ...[...new Set(folderClips.map(c => c.hero).filter(Boolean))].sort()];

  const selIndex = filtered.findIndex(c => c.id === selectedId);
  const selected = selIndex >= 0 ? filtered[selIndex] : null;
  const prev = selIndex > 0 ? () => setSelectedId(filtered[selIndex - 1].id) : null;
  const next = selIndex >= 0 && selIndex < filtered.length - 1 ? () => setSelectedId(filtered[selIndex + 1].id) : null;
  const surprise = () => { if (filtered.length) setSelectedId(filtered[Math.floor(Math.random() * filtered.length)].id); };

  const download = clip => {
    if (clip.url) { window.open(clip.url, '_blank'); setToast('Opening download link…'); }
    else setToast('No file attached yet');
  };

  const entranceCount = clips.filter(isEntrance).length;
  const regularCount = clips.filter(isRegular).length;
  const heroCount = new Set(clips.map(c => c.hero).filter(Boolean)).size;
  const folderLabel = openFolder === 'Entrance Animation' ? 'Entrance Animations' : 'Gameplay Clips';
  const atHome = !openFolder && !showSaved;

  const nav = html`
    <header className="nav">
      <div className="container nav-inner">
        <button className="brand" onClick=${back} aria-label="Home"><img src="ainezta.webp" alt="" /><span>Ainezta Clips</span></button>
        <nav className="nav-links">
          <button className=${'nav-link ' + (atHome ? 'active' : '')} onClick=${back}>Home</button>
          <button className=${'nav-link ' + (openFolder === 'Entrance Animation' ? 'active' : '')} onClick=${() => openFolderKey('Entrance Animation')}>Entrances</button>
          <button className=${'nav-link ' + (openFolder === 'Clip' ? 'active' : '')} onClick=${() => openFolderKey('Clip')}>Clips</button>
        </nav>
        <div className="nav-right">
          <button className=${'btn btn-ghost ' + (showSaved ? 'is-active' : '')} onClick=${() => (showSaved ? back() : openSaved())} title="Saved clips">
            <${HeartIcon} filled=${showSaved || favorites.length > 0} size=${15} /> <span className="hide-sm">Saved</span>
            ${favorites.length > 0 && html`<span key=${favorites.length} className="count-badge">${favorites.length}</span>`}
          </button>
          <button className="btn btn-secondary" onClick=${onAdminClick}><${LockIcon} size=${15} /> <span className="hide-sm">Admin</span></button>
        </div>
      </div>
    </header>`;

  const offline = !dbOnline && html`
    <div className="container"><div className="banner"><${AlertIcon} /> Can't reach the clip database right now. Please try again in a moment.</div></div>`;
  const toastEl = toast && html`<${Toast} message=${toast} onDone=${() => setToast(null)} />`;

  /* ---------- Home ---------- */
  if (atHome) {
    const latest = clips.slice(0, 8);
    const mosaic = clips.filter(c => c.thumb).slice(0, 4);
    return html`
      <${React.Fragment}>
        ${nav}${offline}
        <section className="hero">
          <div className="container hero-inner">
            <div className="hero-copy">
              <span className="eyebrow"><i></i> Free clip library for MLBB editors</span>
              <h1>High-quality MLBB clips, <span className="grad">ready to edit.</span></h1>
              <p>Browse, preview and download Mobile Legends gameplay clips and entrance animations, organized by hero. Built for GMV editors.</p>
              <div className="row wrap">
                <button className="btn btn-primary btn-lg" onClick=${() => openFolderKey('Clip')}>Browse clips <${ArrowRightIcon} /></button>
                <button className="btn btn-secondary btn-lg" onClick=${() => openFolderKey('Entrance Animation')}>Entrance animations</button>
              </div>
              <div className="stats">
                <div><strong>${loading ? '–' : clips.length}</strong><span>Total files</span></div>
                <div><strong>${loading ? '–' : entranceCount}</strong><span>Entrances</span></div>
                <div><strong>${loading ? '–' : regularCount}</strong><span>Clips</span></div>
                <div><strong>${loading ? '–' : heroCount}</strong><span>Heroes</span></div>
              </div>
            </div>
            <${HeroCarousel} slides=${HERO_ARTS.length ? HERO_ARTS : mosaic.map(c => c.thumb)} />
          </div>
        </section>

        <${FolderLanding} clips=${clips} loading=${loading} onOpenFolder=${openFolderKey} favorites=${favorites} />

        <section className="section tight">
          <div className="container">
            <div className="section-head">
              <div><h2>Latest additions</h2><p>Freshly uploaded to the library.</p></div>
              ${clips.length > 8 && html`<button className="btn btn-ghost" onClick=${() => openFolderKey('Clip')}>View all <${ArrowRightIcon} /></button>`}
            </div>
            ${loading ? html`<${SkeletonGrid} n=${4} />`
              : latest.length === 0 ? html`<div className="empty"><h3>No clips yet</h3><p>Check back soon — new clips are added regularly.</p></div>`
              : html`<div className="grid">${latest.map(c => html`<${ClipCard} key=${c.id} clip=${c} onPlay=${cl => setSelectedId(cl.id)} onDownload=${download} favorites=${favorites} onToggleFavorite=${toggleFavorite} />`)}</div>`}
          </div>
        </section>

        ${selected && html`<${VideoModal} clip=${selected} index=${selIndex} total=${filtered.length} onClose=${() => setSelectedId(null)} onPrev=${prev} onNext=${next} favorites=${favorites} onToggleFavorite=${toggleFavorite} />`}
        <${Footer} clips=${clips} onOpenFolder=${openFolderKey} />
        ${toastEl}
      <//>`;
  }

  /* ---------- Browse ---------- */
  const savedInView = favorites.filter(id => folderClips.some(c => String(c.id) === id)).length;
  const title = showSaved ? 'Saved clips' : hero !== 'All' ? `${hero} · ${folderLabel}` : folderLabel;
  const filtersOn = hero !== 'All' || search;

  return html`
    <${React.Fragment}>
      ${nav}${offline}
      <div className="container page-head">
        <button className="btn btn-ghost" onClick=${back}><${ArrowLeftIcon} /> Home</button>
        <div className="crumbs">${showSaved ? 'Saved' : 'Library'} <span>/</span> <strong>${showSaved ? 'Your favorites' : folderLabel}</strong></div>
      </div>

      <div className="container toolbar">
        <div className="search">
          <${SearchIcon} />
          <input ref=${searchRef} placeholder="Search by skin, hero or owner" value=${search} onChange=${e => setSearch(e.target.value)} aria-label="Search clips" />
          ${search ? html`<button className="search-clear" onClick=${() => setSearch('')} aria-label="Clear search"><${XIcon} /></button>` : html`<span className="kbd">/</span>`}
        </div>
        <select className="select" value=${sort} onChange=${e => setSort(e.target.value)} aria-label="Sort">
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
          <option value="az">Skin A–Z</option><option value="hero">Hero A–Z</option>
        </select>
        <button className="btn btn-secondary" onClick=${surprise}><${ShuffleIcon} /> Surprise me</button>
      </div>

      <div className="chips-wrap"><div className="container chips">
        ${heroesUsed.map(h => html`<button key=${h} className=${'chip ' + (hero === h ? 'active' : '')} onClick=${() => setHero(h)}>${h}</button>`)}
      </div></div>

      ${showSaved && html`
        <div className="container"><div className="banner neutral">
          <${HeartIcon} filled size=${15} />
          <span>${savedInView} saved clip${savedInView !== 1 ? 's' : ''} in this view</span>
          <button className="text-btn" onClick=${() => { if (window.confirm('Clear all saved clips?')) { setFavorites([]); saveFavorites([]); setToast('Cleared all saved clips'); } }}>Clear all</button>
        </div></div>`}

      <div className="container results">
        <div className="results-head">
          <h2>${title}</h2>
          <span className="muted">${filtered.length} ${filtered.length === 1 ? 'result' : 'results'}</span>
        </div>
        ${loading ? html`<${SkeletonGrid} />`
          : filtered.length === 0 ? html`
            <div className="empty">
              <h3>${showSaved ? 'No saved clips here' : 'No clips found'}</h3>
              <p>${showSaved ? 'Tap the heart on any clip to save it for later.' : 'Try a different search term or hero filter.'}</p>
              ${filtersOn && html`<button className="btn btn-secondary" onClick=${resetView}>Reset filters</button>`}
            </div>`
          : html`<div className="grid">${filtered.map(c => html`<${ClipCard} key=${c.id} clip=${c} onPlay=${cl => setSelectedId(cl.id)} onDownload=${download} favorites=${favorites} onToggleFavorite=${toggleFavorite} />`)}</div>`}
      </div>

      ${selected && html`<${VideoModal} clip=${selected} index=${selIndex} total=${filtered.length} onClose=${() => setSelectedId(null)} onPrev=${prev} onNext=${next} favorites=${favorites} onToggleFavorite=${toggleFavorite} />`}
      <${Footer} clips=${clips} onOpenFolder=${openFolderKey} />
      ${toastEl}
    <//>`;
}