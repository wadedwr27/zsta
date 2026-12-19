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
          <button className="footer-link" onClick=${() => onOpenFolder(null)}>All clips</button>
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
        <div className="section-head center">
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
                  <span className="link-arrow">View clips <${ArrowRightIcon} /></span>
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
  const swipe = useRef(null);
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
      <div className="carousel-stage" onPointerDown=${e => { swipe.current = e.clientX; }} onPointerUp=${e => { if (swipe.current === null) return; const dx = e.clientX - swipe.current; swipe.current = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); }} onPointerCancel=${() => { swipe.current = null; }}>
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
  const [members, setMembers] = useState([]);
  const [profileName, setProfileName] = useState(null);
  const [browsing, setBrowsing] = useState(false);
  const [heroQuery, setHeroQuery] = useState('');
  const searchRef = useRef(null);

  useEffect(() => {
    (async () => {
      const { data, error } = await sb.from('clips').select('*').order('created_at', { ascending: false });
      if (error) { console.error(error); setDbOnline(false); } else { setClips(data || []); setDbOnline(true); }
      setLoading(false);
      const m = await sb.from('members').select('*').order('name');
      if (!m.error) setMembers(m.data || []);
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
  const openProfile = name => { setSelectedId(null); setBrowsing(false); setProfileName(name); setOpenFolder(null); setShowSaved(false); resetView(); window.scrollTo({ top: 0 }); };
  const openBrowse = (key = null, q = '', h = 'All') => { setProfileName(null); setOpenFolder(key); setShowSaved(false); setBrowsing(true); setHero(h); setSearch(q); setSort('newest'); window.scrollTo({ top: 0 }); };
  const openFolderKey = key => openBrowse(key);
  const setCat = key => { setOpenFolder(key); setHero('All'); };
  const goTeam = () => { back(); setTimeout(() => { const el = document.getElementById('team'); el && el.scrollIntoView({ behavior: 'smooth' }); }, 80); };
  const back = () => { setBrowsing(false); setProfileName(null); setOpenFolder(null); setShowSaved(false); resetView(); window.scrollTo({ top: 0 }); };
  const openSaved = () => { setBrowsing(false); setProfileName(null); setOpenFolder(null); setShowSaved(true); resetView(); window.scrollTo({ top: 0 }); };

  const folderClips = openFolder ? clips.filter(openFolder === 'Entrance Animation' ? isEntrance : isRegular) : clips;
  const q = search.toLowerCase();
  const filtered = folderClips
    .filter(c => (!showSaved || favorites.includes(String(c.id))) && (hero === 'All' || c.hero === hero)
      && (!q || [c.title, c.hero, c.ign, c.description].some(v => (v || '').toLowerCase().includes(q))))
    .sort((a, b) => sort === 'az' ? (a.title || '').localeCompare(b.title || '')
      : sort === 'hero' ? (a.hero || '').localeCompare(b.hero || '')
      : sort === 'oldest' ? new Date(a.created_at) - new Date(b.created_at) : 0);
  const heroesUsed = ['All', ...[...new Set(folderClips.map(c => c.hero).filter(Boolean))].sort()];

  const memberMap = Object.fromEntries(members.map(m => [m.name.toLowerCase(), m]));
  const pkey = profileName ? profileName.toLowerCase() : null;
  const profileClips = pkey ? clips.filter(c => ownerNames(c).some(n => n.toLowerCase() === pkey)) : null;
  const list = profileClips || filtered;

  const selIndex = list.findIndex(c => c.id === selectedId);
  const selected = selIndex >= 0 ? list[selIndex] : null;
  const prev = selIndex > 0 ? () => setSelectedId(list[selIndex - 1].id) : null;
  const next = selIndex >= 0 && selIndex < list.length - 1 ? () => setSelectedId(list[selIndex + 1].id) : null;
  const surprise = () => { if (filtered.length) setSelectedId(filtered[Math.floor(Math.random() * filtered.length)].id); };

  const download = clip => {
    if (clip.url) { window.open(clip.url, '_blank'); setToast('Opening download link…'); }
    else setToast('No file attached yet');
  };

  const entranceCount = clips.filter(isEntrance).length;
  const regularCount = clips.filter(isRegular).length;
  const heroCount = new Set(clips.map(c => c.hero).filter(Boolean)).size;
  const folderLabel = openFolder === 'Entrance Animation' ? 'Entrance animations' : openFolder === 'Clip' ? 'Gameplay clips' : 'All clips';
  const atHome = !browsing && !showSaved && !profileName;
  const popularHeroes = Object.entries(clips.reduce((m, c) => { if (c.hero) m[c.hero] = (m[c.hero] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 6).map(e => e[0]);

  const nav = html`
    <header className="nav">
      <div className="container nav-inner">
        <button className="brand" onClick=${back} aria-label="Home"><img src="ainezta.webp" alt="" /><span>Ainezta Clips</span></button>
        <nav className="nav-links">
          <button className=${'nav-link ' + (atHome ? 'active' : '')} onClick=${back}>Home</button>
          <button className=${'nav-link ' + (browsing ? 'active' : '')} onClick=${() => openBrowse()}>Browse clips</button>
          ${members.length > 0 && html`<button className="nav-link" onClick=${goTeam}>Team</button>`}
        </nav>
        <div className="nav-right">
          <button className=${'btn btn-ghost nav-saved ' + (showSaved ? 'is-active' : '')} onClick=${() => (showSaved ? back() : openSaved())} title="Saved clips">
            <${HeartIcon} filled=${showSaved || favorites.length > 0} size=${15} /> <span className="hide-sm">Saved</span>
            ${favorites.length > 0 && html`<span key=${favorites.length} className="count-badge">${favorites.length}</span>`}
          </button>
          <button className="btn btn-secondary" onClick=${onAdminClick}><${LockIcon} size=${15} /> <span className="hide-sm">Admin</span></button>
        </div>
      </div>
    </header>`;

  const tabbar = html`
    <nav className="tabbar" aria-label="Main">
      <button className=${'tab ' + (atHome ? 'active' : '')} onClick=${back}><${HomeIcon} /><span>Home</span></button>
      <button className=${'tab ' + (browsing ? 'active' : '')} onClick=${() => openBrowse()}><${PlayIcon} /><span>Browse</span></button>
      ${members.length > 0 && html`<button className="tab" onClick=${goTeam}><${UsersIcon} /><span>Team</span></button>`}
      <button className=${'tab ' + (showSaved ? 'active' : '')} onClick=${() => (showSaved ? back() : openSaved())}>
        <${HeartIcon} filled=${showSaved} size=${21} /><span>Saved</span>${favorites.length > 0 && !showSaved && html`<i className="tab-dot"></i>`}</button>
    </nav>`;
  const offline = !dbOnline && html`
    <div className="container"><div className="banner"><${AlertIcon} /> Can't reach the clip database right now. Please try again in a moment.</div></div>`;
  const toastEl = toast && html`<${Toast} message=${toast} onDone=${() => setToast(null)} />`;

  /* ---------- Profile ---------- */
  if (profileName) {
    const m = memberMap[pkey] || null;
    const shown = m ? m.name : profileName;
    return html`
      <${React.Fragment}>
        ${nav}${offline}
        <div className="container page-head"><button className="btn btn-ghost" onClick=${back}><${ArrowLeftIcon} /> Home</button><div className="crumbs">Team <span>/</span> <strong>${shown}</strong></div></div>
        <div className="container">
          <div className="profile-head">
            <${Avatar} member=${m} name=${shown} size=${104} />
            <div className="profile-info">
              <h1>${shown}</h1>
              <div className="profile-count">${loading ? '…' : profileClips.length} ${profileClips.length === 1 ? 'clip' : 'clips'} in the library</div>
              ${m && m.bio && html`<p className="profile-bio">${m.bio}</p>`}
              ${m && html`<${SocialLinks} links=${m.links} />`}
            </div>
          </div>
        </div>
        <div className="container results">
          <div className="results-head"><h2>Clips by ${shown}</h2><span className="muted">${profileClips.length} ${profileClips.length === 1 ? 'result' : 'results'}</span></div>
          ${loading ? html`<${SkeletonGrid} n=${4} />`
            : profileClips.length === 0 ? html`<div className="empty"><h3>No clips yet</h3><p>Clips credited to ${shown} will show up here.</p></div>`
            : html`<div className="grid">${profileClips.map(c => html`<${ClipCard} memberMap=${memberMap} key=${c.id} clip=${c} onPlay=${cl => setSelectedId(cl.id)} onDownload=${download} favorites=${favorites} onToggleFavorite=${toggleFavorite} />`)}</div>`}
        </div>
        ${selected && html`<${VideoModal} memberMap=${memberMap} onOpenProfile=${openProfile} clip=${selected} index=${selIndex} total=${list.length} onClose=${() => setSelectedId(null)} onPrev=${prev} onNext=${next} favorites=${favorites} onToggleFavorite=${toggleFavorite} />`}
        <${Footer} clips=${clips} onOpenFolder=${openFolderKey} />
        ${tabbar}${toastEl}
      <//>`;
  }

  /* ---------- Home ---------- */
  if (atHome) {
    const latest = clips.slice(0, 8);
    const mosaic = clips.filter(c => c.thumb).slice(0, 4);
    const sampleHeroes = [...new Set(clips.map(c => c.hero).filter(Boolean))].slice(0, 3);
    const slides = HERO_ARTS.length ? HERO_ARTS : mosaic.map(c => c.thumb);
    const stat = n => (loading ? '–' : n);
    return html`
      <${React.Fragment}>
        <div className="announce">
          <b>New</b><span>${loading ? 'Fresh' : clips.length} clips and counting. New uploads every week.</span>
          <button onClick=${() => openFolderKey('Clip')}>Browse the library <${ArrowRightIcon} /></button>
        </div>
        ${nav}${offline}
        <section className="hero">
          <div className="container hero-copy">
            <h1>Free MLBB clips <span className="dim">for your GMV edits.</span></h1>
            <p>Search a hero, preview the clip, and download it. No account needed.</p>
            <form className="hero-search" onSubmit=${e => { e.preventDefault(); openBrowse(null, heroQuery.trim()); }}>
              <${SearchIcon} />
              <input value=${heroQuery} onChange=${e => setHeroQuery(e.target.value)} placeholder="Search a hero or skin, e.g. ${popularHeroes[0] || 'Chou'}" aria-label="Search clips" />
              <button type="submit" className="btn btn-primary">Search</button>
            </form>
            ${popularHeroes.length > 0 && html`
              <div className="popular"><span>Popular:</span>${popularHeroes.map(h => html`<button key=${h} className="chip" onClick=${() => openBrowse(null, '', h)}>${h}</button>`)}</div>`}
          </div>
          ${slides.length > 0 && html`<div className="container hero-stage"><${HeroCarousel} slides=${slides} /></div>`}
        </section>

        <div className="container"><div className="stats-strip">
          <div><strong>${stat(clips.length)}</strong><span>Total files</span></div>
          <div><strong>${stat(entranceCount)}</strong><span>Entrance animations</span></div>
          <div><strong>${stat(regularCount)}</strong><span>Gameplay clips</span></div>
          <div><strong>${stat(heroCount)}</strong><span>Heroes covered</span></div>
        </div></div>

        <section className="section">
          <div className="container">
            <div className="section-head center"><h2>How it works</h2><p>Three simple steps from search to your timeline.</p></div>
            <div className="features">
              <div className="feature">
                <div className="feature-mock" aria-hidden="true">
                  <div className="mock-chips"><span className="chip active">All</span>${(sampleHeroes.length ? sampleHeroes : ['Chou', 'Fanny', 'Gusion']).map(h => html`<span key=${h} className="chip">${h}</span>`)}</div>
                  <div className="mock-card"><${SearchIcon} /><span className="muted">Search by skin, hero or owner</span></div>
                </div>
                <div className="feature-body"><span className="step-num">1</span><h3>Find a clip</h3><p>Search for a hero or skin, or pick a hero from the filter chips.</p></div>
              </div>
              <div className="feature">
                <div className="feature-mock" aria-hidden="true">
                  <div className="mock-card"><span className="mock-play"><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M6 4l14 8-14 8z" /></svg></span><div className="mock-bar"><i></i></div><span className="tag">0:15</span></div>
                </div>
                <div className="feature-body"><span className="step-num">2</span><h3>Preview it</h3><p>Tap any clip to watch it in the player and check it fits your edit.</p></div>
              </div>
              <div className="feature">
                <div className="feature-mock" aria-hidden="true">
                  <div className="mock-card"><div className="mock-row" style=${{ width: '100%' }}><span className="tag ok">Ready to edit</span><span className="btn btn-primary btn-sm"><${DownloadIcon} /> Download</span></div></div>
                </div>
                <div className="feature-body"><span className="step-num">3</span><h3>Download</h3><p>Press Download clip and the file is yours to drop into your timeline.</p></div>
              </div>
            </div>
          </div>
        </section>

        <${FolderLanding} clips=${clips} loading=${loading} onOpenFolder=${openFolderKey} favorites=${favorites} />

        <section className="section tight">
          <div className="container">
            <div className="section-head">
              <div><h2>Latest additions</h2><p>Freshly uploaded to the library.</p></div>
              ${clips.length > 8 && html`<button className="btn btn-secondary" onClick=${() => openBrowse()}>View all <${ArrowRightIcon} /></button>`}
            </div>
            ${loading ? html`<${SkeletonGrid} n=${4} />`
              : latest.length === 0 ? html`<div className="empty"><h3>No clips yet</h3><p>Check back soon. New clips are added regularly.</p></div>`
              : html`<div className="grid">${latest.map(c => html`<${ClipCard} memberMap=${memberMap} key=${c.id} clip=${c} onPlay=${cl => setSelectedId(cl.id)} onDownload=${download} favorites=${favorites} onToggleFavorite=${toggleFavorite} />`)}</div>`}
          </div>
        </section>

        <${TeamSection} members=${members} clips=${clips} onOpen=${openProfile} />

        <section className="section tight">
          <div className="container narrow">
            <div className="section-head center"><h2>Quick guide</h2><p>Answers to the most common questions.</p></div>
            <div className="faq">
              ${[
                ['What is the difference between Entrance animations and Gameplay clips?', 'Entrance animations are the cutscene that plays when a hero enters the battle with a skin. Gameplay clips are in-match highlights such as kills, combos and skill showcases.'],
                ['How do I download a clip?', 'Tap any clip to open the preview, then press Download clip. You can also press Download directly on the clip card.'],
                ['How do I find clips of one hero?', 'Use the search box on the home page, or open Browse clips and pick the hero from the filter chips.'],
                ['How do I save clips for later?', 'Tap the heart on a clip. Saved clips are kept on this device and appear under Saved.'],
                ['Who made the clips?', 'Each clip shows its owner. If the owner has a profile, tap their name to see all of their clips.'],
              ].map(([q, a]) => html`<details key=${q} className="faq-item"><summary>${q}</summary><p>${a}</p></details>`)}
            </div>
          </div>
        </section>

        <div className="container" style=${{ paddingBottom: 24 }}>
          <div className="cta">
            <h2>Make your next GMV faster.</h2>
            <p>Skip the recording. Start with clips that are already organized by hero.</p>
            <button className="btn btn-primary btn-lg" onClick=${() => openBrowse()}>Browse all clips</button>
          </div>
        </div>

        ${selected && html`<${VideoModal} memberMap=${memberMap} onOpenProfile=${openProfile} clip=${selected} index=${selIndex} total=${list.length} onClose=${() => setSelectedId(null)} onPrev=${prev} onNext=${next} favorites=${favorites} onToggleFavorite=${toggleFavorite} />`}
        <${Footer} clips=${clips} onOpenFolder=${openFolderKey} />
        ${tabbar}${toastEl}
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
        <div className="crumbs">${showSaved ? 'Saved' : 'Browse'} <span>/</span> <strong>${showSaved ? 'Your favorites' : folderLabel}</strong></div>
      </div>

      <div className="container">
        <div className="cat-tabs" role="tablist">
          ${[[null, 'All', clips.length], ['Entrance Animation', 'Entrance animations', entranceCount], ['Clip', 'Gameplay clips', regularCount]].map(([k, l, n]) => html`
            <button key=${l} role="tab" aria-selected=${openFolder === k} className=${openFolder === k ? 'on' : ''} onClick=${() => setCat(k)}>${l} <em>${n}</em></button>`)}
        </div>
      </div>

      <div className="container toolbar">
        <div className="search">
          <${SearchIcon} />
          <input ref=${searchRef} placeholder="Search by skin, hero or owner" value=${search} onChange=${e => setSearch(e.target.value)} aria-label="Search clips" />
          ${search ? html`<button className="search-clear" onClick=${() => setSearch('')} aria-label="Clear search"><${XIcon} /></button>` : html`<span className="kbd">/</span>`}
        </div>
        <select className="select" value=${sort} onChange=${e => setSort(e.target.value)} aria-label="Sort">
          <option value="newest">Sort: Newest</option><option value="oldest">Oldest first</option>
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
          : html`<div className="grid">${filtered.map(c => html`<${ClipCard} memberMap=${memberMap} key=${c.id} clip=${c} onPlay=${cl => setSelectedId(cl.id)} onDownload=${download} favorites=${favorites} onToggleFavorite=${toggleFavorite} />`)}</div>`}
      </div>

      ${selected && html`<${VideoModal} memberMap=${memberMap} onOpenProfile=${openProfile} clip=${selected} index=${selIndex} total=${list.length} onClose=${() => setSelectedId(null)} onPrev=${prev} onNext=${next} favorites=${favorites} onToggleFavorite=${toggleFavorite} />`}
      <${Footer} clips=${clips} onOpenFolder=${openFolderKey} />
      ${tabbar}${toastEl}
    <//>`;
}