/* ===== Shared UI components ===== */
const Icon = ({ d, size = 18 }) => html`
  <svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    ${(Array.isArray(d) ? d : [d]).map((p, i) => html`<path key=${i} d=${p} />`)}
  </svg>`;

const P = {
  search: 'M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z',
  download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
  x: 'M18 6L6 18M6 6l12 12',
  film: ['M3 5h18v14H3z', 'M7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4'],
  trash: ['M3 6h18', 'M8 6V4h8v2', 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6'],
  edit: ['M12 20h9', 'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'],
  check: 'M20 6L9 17l-5-5',
  arrowLeft: 'M19 12H5M12 5l-7 7 7 7',
  arrowRight: 'M5 12h14M12 5l7 7-7 7',
  grid: ['M3 3h7v7H3z', 'M14 3h7v7h-7z', 'M14 14h7v7h-7z', 'M3 14h7v7H3z'],
  upload: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M17 8l-5-5-5 5', 'M12 3v12'],
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z',
  shuffle: ['M16 3h5v5', 'M4 20L21 3', 'M21 16v5h-5', 'M15 15l6 6', 'M4 4l5 5'],
  logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9'],
  lock: ['M5 11h14v10H5z', 'M8 11V7a4 4 0 0 1 8 0v4'],
  link: ['M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7', 'M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7'],
  eye: ['M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  plus: 'M12 5v14M5 12h14',
  alert: ['M12 9v4', 'M12 17h.01', 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],
};
P.home = 'M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z';
P.spark = 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z';
P.play = 'M6 4l14 8-14 8z';
P.users = ['M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2', 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M23 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'];
const mk = (d, size) => () => html`<${Icon} d=${d} size=${size} />`;
const SearchIcon = mk(P.search), DownloadIcon = mk(P.download, 16), XIcon = mk(P.x, 18), FilmIcon = mk(P.film, 28);
const TrashIcon = mk(P.trash, 15), EditIcon = mk(P.edit, 15), CheckIcon = mk(P.check, 16), ArrowLeftIcon = mk(P.arrowLeft, 16);
const ArrowRightIcon = mk(P.arrowRight, 16), GridIcon = mk(P.grid), UploadIcon = mk(P.upload), ListIcon = mk(P.list);
const FolderIcon = mk(P.folder, 20), ShuffleIcon = mk(P.shuffle, 16), LogoutIcon = mk(P.logout, 16), LockIcon = mk(P.lock, 20);
const HomeIcon = mk(P.home, 22), SparkIcon = mk(P.spark, 22), PlayIcon = mk(P.play, 20), UsersIcon = mk(P.users), LinkIcon = mk(P.link, 16), EyeIcon = mk(P.eye, 16), PlusIcon = mk(P.plus, 16), AlertIcon = mk(P.alert, 16);

const HeartIcon = ({ filled, size = 16 }) => html`
  <svg width=${size} height=${size} viewBox="0 0 24 24" fill=${filled ? '#ef4444' : 'none'} stroke=${filled ? '#ef4444' : 'currentColor'} stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </svg>`;

const typeLabel = c => (isEntrance(c) ? 'Entrance' : 'Gameplay');

function Toast({ message, onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 2400); return () => clearTimeout(t); }, [message]);
  return html`<div className="toast" role="status"><${CheckIcon} /> ${message}</div>`;
}

function TypeBadge({ type }) {
  if (!type) return null;
  return html`<span className=${'badge ' + getTypeKey(type)}>${isEntrance({ clip_type: type }) ? 'Entrance' : 'Gameplay'}</span>`;
}

function GDriveConverter({ value, onChange }) {
  const [copied, setCopied] = useState(false);
  const id = extractGDriveId(value);
  const convert = val => {
    const v = val.trim(), gid = extractGDriveId(v);
    onChange(gid && v.includes('drive.google') ? `https://drive.google.com/uc?export=download&id=${gid}` : v);
  };
  const copy = () => { navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  return html`
    <div className="form-group">
      <label className="form-label">Video URL</label>
      <div className="input-affix">
        <${LinkIcon} />
        <input type="text" className="form-input" placeholder="Paste a Google Drive share link or direct .mp4 URL" value=${value} onChange=${e => convert(e.target.value)} />
      </div>
      <div className="form-hint">
        ${id ? html`<span className="ok"><${CheckIcon} /> Google Drive link detected and converted to a download URL.</span>`
          : value ? html`<span>Direct URL will be used as-is.</span>`
          : html`<span>Google Drive share links are converted automatically.</span>`}
        ${value && html`<button type="button" className="text-btn" onClick=${copy}>${copied ? 'Copied' : 'Copy URL'}</button>`}
      </div>
      <details className="help"><summary>How do I get the link from Google Drive?</summary>
        <ol><li>Open the video in Google Drive.</li><li>Right-click it, choose Share, and set General access to "Anyone with the link".</li><li>Click Copy link, then paste it in the box above.</li></ol>
      </details>
    </div>`;
}

function VideoModal({ clip, index, total, onClose, onPrev, onNext, favorites, onToggleFavorite, memberMap, onOpenProfile }) {
  const isSaved = favorites.includes(String(clip.id));
  const noVideo = !clip.url;

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && onPrev) onPrev();
      if (e.key === 'ArrowRight' && onNext) onNext();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose, onPrev, onNext]);

  return html`
    <div className="modal-backdrop" onClick=${e => e.target === e.currentTarget && onClose()} role="dialog" aria-modal="true">
      <button className="modal-nav prev" disabled=${!onPrev} onClick=${() => onPrev && onPrev()} aria-label="Previous clip"><${ArrowLeftIcon} /></button>
      <button className="modal-nav next" disabled=${!onNext} onClick=${() => onNext && onNext()} aria-label="Next clip"><${ArrowRightIcon} /></button>
      <div className="modal">
        <div className="modal-video">
          ${noVideo ? html`<div className="modal-empty"><${FilmIcon} /><span>No video attached to this clip</span></div>`
          : isGDriveLink(clip.url) ? html`<iframe src=${getGDriveEmbedUrl(clip.url)} allow="autoplay" allowFullScreen></iframe>`
          : html`<video key=${clip.url} controls autoPlay><source src=${clip.url} /></video>`}
        </div>
        <div className="modal-body">
          <div className="modal-head">
            <div>
              <div className="modal-meta"><${TypeBadge} type=${clip.clip_type || 'Clip'} /><span>${heroLabel(clip)}</span></div>
              <h3 className="modal-title">${clip.title}</h3>
            </div>
            <div className="row">
              <button className=${'btn btn-secondary btn-sm ' + (isSaved ? 'is-saved' : '')} onClick=${() => onToggleFavorite(clip.id)} title=${isSaved ? 'Remove from saved' : 'Save for later'}><${HeartIcon} filled=${isSaved} size=${15} /> ${isSaved ? 'Saved' : 'Save'}</button>
              <button className="icon-btn" onClick=${onClose} aria-label="Close"><${XIcon} /></button>
            </div>
          </div>
          ${cleanItems(clip.items).length > 0 && html`<div className="modal-desc"><div className="modal-desc-label">In this video</div><div className="item-chips">${cleanItems(clip.items).map((i, k) => html`<span key=${k} className="item-chip"><strong>${i.hero}</strong>${i.skin && html`<span>${i.skin}</span>`}</span>`)}</div></div>`}
          ${clip.description && clip.description.trim() && html`<div className="modal-desc"><div className="modal-desc-label">About this clip</div><p>${clip.description}</p></div>`}
          <div className="modal-foot">
            <div className="modal-info">
              ${ownerNames(clip).length > 0 && html`<span className="owner-line">Owner ${ownerNames(clip).map(n => (memberMap && memberMap[n.toLowerCase()])
                ? html`<button key=${n} className="owner-chip" onClick=${() => onOpenProfile && onOpenProfile(memberMap[n.toLowerCase()].name)}><${Avatar} member=${memberMap[n.toLowerCase()]} size=${20} />${n}</button>`
                : html`<strong key=${n}>${n}</strong>`)}</span>`}
              ${clip.duration && html`<span>Duration <strong>${clip.duration}</strong></span>`}
              <span>${index + 1} of ${total}</span>
            </div>
            ${noVideo ? html`<span className="btn btn-secondary disabled"><${DownloadIcon} /> No file</span>`
              : html`<a href=${clip.url} download=${clip.title} className="btn btn-primary" target="_blank" rel="noreferrer"><${DownloadIcon} /> Download clip</a>`}
          </div>
        </div>
      </div>
    </div>`;
}

function ClipCard({ clip, onPlay, onDownload, favorites, onToggleFavorite, memberMap }) {
  const isSaved = favorites.includes(String(clip.id));
  const owner = clip.ign ? clip.ign.split(',').filter(Boolean)[0] : '';
  return html`
    <article className=${'card ' + (isSaved ? 'is-saved' : '')} onClick=${() => onPlay(clip)} tabIndex="0" onKeyDown=${e => e.key === 'Enter' && onPlay(clip)}>
      <div className="card-thumb">
        ${clip.thumb
          ? html`<img src=${clip.thumb} alt=${clip.title} loading="lazy" onError=${e => (e.target.style.display = 'none')} />`
          : null}
        <div className="card-placeholder"><${FilmIcon} /></div>
        <${TypeBadge} type=${clip.clip_type || 'Clip'} />
        ${clip.duration && html`<span className="card-duration">${clip.duration}</span>`}
        <button className=${'heart ' + (isSaved ? 'saved' : '')} onClick=${e => { e.stopPropagation(); onToggleFavorite(clip.id); }} title=${isSaved ? 'Remove from saved' : 'Save clip'} aria-label="Save clip">
          <${HeartIcon} filled=${isSaved} size=${15} />
        </button>
        <div className="card-play"><span><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M6 4l14 8-14 8z" /></svg></span></div>
      </div>
      <div className="card-body">
        <div className="card-hero">${heroLabel(clip)}</div>
        <h3 className="card-title">${clip.title}</h3>
        <div className="card-foot">
          <span className="card-owner">${owner && memberMap && memberMap[owner.trim().toLowerCase()] ? html`<${Avatar} member=${memberMap[owner.trim().toLowerCase()]} size=${20} />` : null}${owner ? owner.trim() : 'Unknown owner'}</span>
          <button className="btn btn-secondary btn-sm" onClick=${e => { e.stopPropagation(); onDownload(clip); }} aria-label="Download"><${DownloadIcon} /> <span className="dl-label">Download</span></button>
        </div>
      </div>
    </article>`;
}

const SkeletonGrid = ({ n = 8 }) => html`
  <div className="grid">${Array.from({ length: n }, (_, i) => html`<div key=${i} className="card skeleton"><div className="card-thumb"></div><div className="card-body"><div className="sk-line w40"></div><div className="sk-line w80"></div><div className="sk-line w60"></div></div></div>`)}</div>`;

function Avatar({ member, name, size = 40 }) {
  const [bad, setBad] = useState(false);
  const label = name || (member && member.name) || '?';
  return html`<span className="avatar" style=${{ width: size, height: size, fontSize: size * 0.4 }}>
    ${member && member.avatar && !bad ? html`<img src=${member.avatar} alt="" onError=${() => setBad(true)} />` : label.trim().charAt(0).toUpperCase()}</span>`;
}

function SocialIcon({ k, size = 16 }) {
  const body = {
    facebook: html`<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />`,
    youtube: html`<${React.Fragment}><path d="M2.5 17a24.1 24.1 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.6 49.6 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.1 24.1 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.5 49.5 0 0 1-16.2 0A2 2 0 0 1 2.5 17z" /><path d="M10 15l5-3-5-3z" fill="currentColor" /><//>`,
    tiktok: html`<path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />`,
    instagram: html`<${React.Fragment}><rect x="2" y="2" width="20" height="20" rx="5" /><path d="M16 11.4A4 4 0 1 1 12.6 8 4 4 0 0 1 16 11.4z" /><path d="M17.5 6.5h.01" /><//>`,
    discord: html`<${React.Fragment}><path d="M7 5h10a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-3l-2 2.5L10 18H7a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3z" /><circle cx="9" cy="11.5" r="1" fill="currentColor" /><circle cx="15" cy="11.5" r="1" fill="currentColor" /><//>`,
  }[k];
  return html`<svg width=${size} height=${size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

function SocialLinks({ links }) {
  const l = links || {};
  const items = SOCIALS.filter(([k]) => l[k] && String(l[k]).trim());
  if (!items.length) return null;
  return html`<div className="socials">${items.map(([k, label]) => {
    const v = String(l[k]).trim();
    return /^https?:\/\//i.test(v)
      ? html`<a key=${k} className="social" href=${v} target="_blank" rel="noreferrer noopener"><${SocialIcon} k=${k} /> ${label}</a>`
      : html`<span key=${k} className="social"><${SocialIcon} k=${k} /> ${label}: ${v}</span>`;
  })}</div>`;
}

function TeamSection({ members, clips, onOpen }) {
  if (!members.length) return null;
  const count = m => clips.filter(c => ownerNames(c).some(n => n.toLowerCase() === m.name.toLowerCase())).length;
  return html`
    <section className="section tight" id="team">
      <div className="container">
        <div className="section-head center"><h2>Meet the team</h2><p>The people behind the clips.</p></div>
        <div className="team-grid">
          ${members.map(m => html`
            <button key=${m.id} className="team-card" onClick=${() => onOpen(m.name)}>
              <${Avatar} member=${m} size=${76} />
              <div className="team-name">${m.name}</div>
              <div className="team-count">${count(m)} ${count(m) === 1 ? 'clip' : 'clips'}</div>
            </button>`)}
        </div>
      </div>
    </section>`;
}
