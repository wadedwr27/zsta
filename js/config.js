/* ===== Config, constants, helpers ===== */
const { useState, useEffect, useRef, useMemo } = React;
const html = htm.bind(React.createElement);

const SUPABASE_URL = 'https://xfknfriidrpaoyxyfehq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inhma25mcmlpZHJwYW95eHlmZWhxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk0NTA1ODAsImV4cCI6MjA5NTAyNjU4MH0.mYZS6W1t8ICVWTFtB88gNKPvRD3qZMMtlXwCDBrN7Tw';
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/* Admin password is no longer stored in plain text.
   This is the SHA-256 of "ainezta:" + password. To change it, run in the browser console:
   sha256('ainezta:YourNewPassword').then(console.log)  -> paste the result below. */
const ADMIN_PASSWORD_HASH = '811d85fdac6b9d5c4e59abd4b3c57f52fdd385dd27b055de840f1735a9273f84';
/* Homepage hero collage: up to 4 hero images placed in the site folder. Empty slots (or missing files)
   fall back to the latest clip thumbnails. Set to [] to always use clip thumbnails. */
const HERO_ARTS = ['hero1.png', 'hero2.png', 'hero3.png', 'hero4.png'];
const SESSION_KEY = 'ainezta_admin_session';
const FAVORITES_KEY = 'ainezta_favorites';

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

const loadFavorites = () => { try { return JSON.parse(localStorage.getItem(FAVORITES_KEY)) || []; } catch { return []; } };
const saveFavorites = ids => { try { localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids)); } catch {} };

const SwalBW = Swal.mixin({
  background: '#111114', color: '#fafafa',
  confirmButtonColor: '#fafafa', cancelButtonColor: '#26262c',
  customClass: { confirmButton: 'swal-confirm-bw', cancelButton: 'swal-cancel-bw', popup: 'swal-popup-bw' },
});

function extractGDriveId(input) {
  if (!input) return null;
  for (const p of [/drive\.google\.com\/file\/d\/([\w-]+)/, /drive\.google\.com\/open\?id=([\w-]+)/, /[?&]id=([\w-]+)/]) {
    const m = input.match(p); if (m) return m[1];
  }
  return null;
}
const isGDriveLink = url => !!url && url.includes('drive.google.com');
const getGDriveEmbedUrl = url => { const id = extractGDriveId(url); return id ? `https://drive.google.com/file/d/${id}/preview` : null; };

const getTypeKey = type => (type === 'Entrance Animation' ? 'entrance' : 'clip');
const isEntrance = c => c.clip_type === 'Entrance Animation';
const isRegular = c => !c.clip_type || c.clip_type === 'Clip';

const HEROES = ("Aamon,Akai,Aldous,Alice,Alpha,Alucard,Angela,Argus,Arlott,Atlas,Aurora,Aulus,Badang,Balmond,Bane,Barats,Baxia,Beatrix,Belerick,Benedetta,Brody,Bruno,Carmilla,Cecilion,Chang'e,Chip,Chou,Cici,Claude,Clint,Collie,Cyclops,Diggie,Dyrroth,Edith,Esmeralda,Estes,Eudora,Fanny,Faramis,Floryn,Franco,Fredrinn,Freya,Gatotkaca,Gloo,Gord,Granger,Grock,Guinevere,Gusion,Hanabi,Hanzo,Harith,Harley,Hayabusa,Helcurt,Hirara,Hilda,Hylos,Irithel,Ixia,Jawhead,Johnson,Joy,Julian,Kadita,Kagura,Kaja,Kalea,Karina,Karrie,Khaleed,Khufra,Kimmy,Lancelot,Lapu-Lapu,Layla,Leomord,Lesley,Ling,Lolita,Lukas,Lunox,Luo Yi,Lylia,Marcel,Martis,Masha,Mathilda,Melissa,Minsitthar,Minotaur,Miya,Moskov,Nana,Natalia,Natan,Nolan,Novaria,Obsidia,Odette,Paquito,Pharsa,Phoveus,Popol and Kupa,Rafaela,Roger,Ruby,Saber,Selena,Silvanna,Sora,Sun,Suyou,Terizla,Thamuz,Tigreal,Uranus,Vale,Valentina,Valir,Vexana,Wanwan,X.Borg,Xavier,Yi Sun-shin,Yin,Yu Zhong,Yve,Zhask,Zhuxin,Zetian,Zilong").split(',');

/* ---------- Member profiles ---------- */
const SOCIALS = [['facebook', 'Facebook'], ['youtube', 'YouTube'], ['tiktok', 'TikTok'], ['instagram', 'Instagram'], ['discord', 'Discord']];
const ownerNames = c => (c.ign || '').split(',').map(t => t.trim()).filter(Boolean);
const MEMBERS_SQL = `create table if not exists members (
  id bigint generated always as identity primary key,
  name text not null unique,
  bio text,
  avatar text,
  links jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);
alter table members enable row level security;
drop policy if exists "members public read" on members;
drop policy if exists "members anon write" on members;
create policy "members public read" on members for select using (true);
create policy "members anon write" on members for all using (true) with check (true);`;

const STORAGE_SQL = `insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do update set public = true;
drop policy if exists "avatars public read" on storage.objects;
drop policy if exists "avatars anon upload" on storage.objects;
drop policy if exists "avatars anon update" on storage.objects;
drop policy if exists "avatars anon delete" on storage.objects;
create policy "avatars public read" on storage.objects for select using (bucket_id = 'avatars');
create policy "avatars anon upload" on storage.objects for insert with check (bucket_id = 'avatars');
create policy "avatars anon update" on storage.objects for update using (bucket_id = 'avatars');
create policy "avatars anon delete" on storage.objects for delete using (bucket_id = 'avatars');`;

/* ---------- Heroes inside a clip (an entrance video can contain many heroes and skins) ---------- */
const cleanItems = items => (Array.isArray(items) ? items : []).map(i => ({ hero: (i.hero || '').trim(), skin: (i.skin || '').trim() })).filter(i => i.hero);
const clipHeroes = c => { const h = cleanItems(c.items).map(i => i.hero); return h.length ? [...new Set(h)] : (c.hero ? [c.hero] : []); };
const heroLabel = c => { const h = clipHeroes(c); return h.length > 1 ? 'Mixed · ' + h.length + ' heroes' : (h[0] || ''); };
const countHeroes = list => new Set(list.flatMap(clipHeroes).filter(h => h !== 'Mixed')).size;
const tallyHeroes = list => Object.entries(list.flatMap(clipHeroes).filter(h => h !== 'Mixed').reduce((m, h) => { m[h] = (m[h] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]);
const itemsSearchText = c => cleanItems(c.items).flatMap(i => [i.hero, i.skin]);
const ITEMS_SQL = 'alter table clips add column if not exists items jsonb;';
