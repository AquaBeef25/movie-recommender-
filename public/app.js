const $ = (sel) => document.querySelector(sel);

async function search() {
  const q = $("#q").value.trim();
  const type = $("#type").value;
  if (!q) return alert("Enter a search term");

  const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&type=${type}`);
  const data = await res.json();
  renderResults(data.results || []);
}

function renderResults(items) {
  const el = $("#results");
  el.innerHTML = "";
  if (!items.length) {
    el.innerHTML = "<li>No results</li>";
    return;
  }

  for (const it of items) {
    const li = document.createElement("li");
    li.className = "card";
    li.innerHTML = `
      <strong>${escapeHtml(it.title || it.name)}</strong>
      <div class="meta">${(it.release_date || it.first_air_date || "").slice(0,4)} • ⭐ ${it.vote_average || "-"}</div>
      <div class="actions">
        <button data-tmdb="${it.id}" data-title="${escapeAttr(it.title||it.name)}" data-type="${it.media_type||'movie'}">Add to Watchlist</button>
      </div>
    `;
    li.querySelector("button").addEventListener("click", addToWatchlist);
    el.appendChild(li);
  }
}

function escapeHtml(s){ return String(s||"").replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c])); }
function escapeAttr(s){ return (s||"").replace(/"/g,'\"'); }

async function addToWatchlist(e){
  const btn = e.currentTarget;
  const body = {
    tmdbId: String(btn.dataset.tmdb),
    title: btn.dataset.title,
    type: btn.dataset.type,
  };

  const res = await fetch(`/api/watchlist`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (res.status === 201) {
    loadWatchlist();
  } else {
    const err = await res.json();
    alert(err.error || 'Could not add');
  }
}

async function loadWatchlist(){
  const res = await fetch(`/api/watchlist`);
  const data = await res.json();
  const el = $("#watchlist");
  el.innerHTML = "";
  for (const it of data.results || []){
    const li = document.createElement('li');
    li.className = 'card';
    li.innerHTML = `
      <strong>${escapeHtml(it.title)}</strong>
      <div class="meta">${it.type} • ${it.addedAt ? new Date(it.addedAt).toLocaleDateString() : ''}</div>
      <div class="actions">
        <button data-id="${it.id}" class="remove">Remove</button>
        <button data-id="${it.id}" class="toggle">${it.watched? 'Unwatch' : 'Mark Watched'}</button>
      </div>
    `;
    li.querySelector('.remove').addEventListener('click', async (ev)=>{
      await fetch(`/api/watchlist/${ev.currentTarget.dataset.id}`, { method: 'DELETE' });
      loadWatchlist();
    });
    li.querySelector('.toggle').addEventListener('click', async (ev)=>{
      const id = ev.currentTarget.dataset.id;
      await fetch(`/api/watchlist/${id}`, { method: 'PATCH', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ watched: !it.watched }) });
      loadWatchlist();
    });
    el.appendChild(li);
  }
}

document.getElementById('searchBtn').addEventListener('click', search);
document.getElementById('q').addEventListener('keypress', (e)=>{ if(e.key==='Enter') search(); });

loadWatchlist();
