const $ = (sel) => document.querySelector(sel);

let genreMap = {}; // Cache for genre id -> name mapping

// Initialize: load genres on page load
async function initGenres() {
  try {
    const movieRes = await fetch(`/api/genres?type=movie`);
    const movieData = await movieRes.json();
    const tvRes = await fetch(`/api/genres?type=tv`);
    const tvData = await tvRes.json();
    
    // Build a map of genre id -> name (movies and TV share the map for simplicity)
    if (movieData.genres) {
      movieData.genres.forEach(g => { genreMap[g.id] = g.name; });
    }
    if (tvData.genres) {
      tvData.genres.forEach(g => { genreMap[g.id] = g.name; });
    }
  } catch (err) {
    console.warn("Could not load genres:", err);
  }
}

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
    el.innerHTML = "<li class='empty'>No results</li>";
    return;
  }

  for (const it of items) {
    const li = document.createElement("li");
    li.className = "card";
    const title = it.title || it.name;
    const year = (it.release_date || it.first_air_date || "").slice(0, 4);
    const rating = (it.vote_average || 0).toFixed(1);
    const poster = it.poster_path ? `https://image.tmdb.org/t/p/w342${it.poster_path}` : "/placeholder.png";
    const overview = it.overview || "No description available";
    
    // Extract genre IDs if available
    const genreIds = it.genre_ids || [];
    const genreTags = genreIds.slice(0, 3).map(id => genreMap[id] || "").filter(Boolean).join(", ");
    
    li.innerHTML = `
      <div class="card-image">
        <img src="${poster}" alt="${escapeAttr(title)}" />
        <div class="rating-badge">⭐ ${rating}</div>
      </div>
      <div class="card-content">
        <strong class="title">${escapeHtml(title)}</strong>
        <div class="meta">${year}${genreTags ? ' • ' + escapeHtml(genreTags) : ''}</div>
        <p class="overview">${escapeHtml(overview.slice(0, 100))}...</p>
        <div class="actions">
          <button class="add-btn" data-tmdb="${it.id}" data-title="${escapeAttr(title)}" data-type="${it.media_type||'movie'}" data-poster="${escapeAttr(it.poster_path || '')}" data-overview="${escapeAttr(overview)}" data-genres="${genreIds.join(',')}" data-rating="${rating}">Add to Watchlist</button>
        </div>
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
  
  // Extract enriched data from button attributes
  const genreIds = (btn.dataset.genres || "").split(",").filter(Boolean).map(Number);
  const genreNames = genreIds.slice(0, 3).map(id => genreMap[id] || "").filter(Boolean);
  
  const body = {
    tmdbId: String(btn.dataset.tmdb),
    title: btn.dataset.title,
    type: btn.dataset.type,
    posterPath: btn.dataset.poster || null,
    overview: btn.dataset.overview || null,
    genres: genreNames,
    rating: parseFloat(btn.dataset.rating) || null,
  };

  try {
    const res = await fetch(`/api/watchlist`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (res.status === 201) {
      alert("Added to watchlist!");
      loadWatchlist();
    } else {
      const err = await res.json();
      alert(err.error || 'Could not add');
    }
  } catch (err) {
    alert("Error adding to watchlist: " + err.message);
  }
}

async function loadWatchlist(){
  try {
    const res = await fetch(`/api/watchlist`);
    const data = await res.json();
    const el = $("#watchlist");
    el.innerHTML = "";
    
    const items = data.results || [];
    if (!items.length) {
      el.innerHTML = "<li class='empty'>No items in your watchlist yet. Add some from search results!</li>";
      return;
    }

    for (const it of items){
      const li = document.createElement('li');
      li.className = 'card';
      
      const poster = it.posterPath ? `https://image.tmdb.org/t/p/w342${it.posterPath}` : "/placeholder.png";
      const genres = (it.genres || []).slice(0, 3).join(", ");
      const rating = (it.rating || "-");
      
      li.innerHTML = `
        <div class="card-image">
          <img src="${poster}" alt="${escapeAttr(it.title)}" />
          ${it.watched ? '<div class="watched-badge">✓ Watched</div>' : ''}
        </div>
        <div class="card-content">
          <strong class="title">${escapeHtml(it.title)}</strong>
          <div class="meta">${it.type}${genres ? ' • ' + escapeHtml(genres) : ''}</div>
          <p class="rating">⭐ ${rating}</p>
          ${it.overview ? `<p class="overview">${escapeHtml(it.overview.slice(0, 80))}...</p>` : ''}
          <div class="actions">
            <button class="toggle-btn" data-id="${it.id}">${it.watched? 'Unwatch' : 'Mark Watched'}</button>
            <button class="remove-btn" data-id="${it.id}">Remove</button>
          </div>
        </div>
      `;
      
      li.querySelector('.toggle-btn').addEventListener('click', async (ev)=>{
        const id = ev.currentTarget.dataset.id;
        try {
          await fetch(`/api/watchlist/${id}`, { 
            method: 'PATCH', 
            headers:{'Content-Type':'application/json'}, 
            body: JSON.stringify({ watched: !it.watched }) 
          });
          loadWatchlist();
        } catch (err) {
          alert("Error updating item: " + err.message);
        }
      });
      
      li.querySelector('.remove-btn').addEventListener('click', async (ev)=>{
        if (confirm("Remove from watchlist?")) {
          try {
            await fetch(`/api/watchlist/${ev.currentTarget.dataset.id}`, { method: 'DELETE' });
            loadWatchlist();
          } catch (err) {
            alert("Error removing item: " + err.message);
          }
        }
      });
      
      el.appendChild(li);
    }
  } catch (err) {
    console.error("Error loading watchlist:", err);
  }
}

document.getElementById('searchBtn').addEventListener('click', search);
document.getElementById('q').addEventListener('keypress', (e)=>{ if(e.key==='Enter') search(); });

// Tab switching
const tabSearch = document.getElementById('tabSearch');
const tabDiscover = document.getElementById('tabDiscover');
const searchSection = document.getElementById('search');
const filtersSection = document.getElementById('filters');
const resultsPanel = document.querySelector('.grid .panel:first-child');

tabSearch.addEventListener('click', () => {
  tabSearch.classList.add('active');
  tabDiscover.classList.remove('active');
  searchSection.style.display = 'grid';
  filtersSection.style.display = 'none';
  resultsPanel.querySelector('.panel-header h2').textContent = 'Search Results';
  resultsPanel.querySelector('.panel-header p').textContent = 'Browse and add titles to your watchlist.';
});

tabDiscover.addEventListener('click', () => {
  tabDiscover.classList.add('active');
  tabSearch.classList.remove('active');
  searchSection.style.display = 'none';
  filtersSection.style.display = 'grid';
  resultsPanel.querySelector('.panel-header h2').textContent = 'Discover';
  resultsPanel.querySelector('.panel-header p').textContent = 'Browse movies and shows by genre and rating.';
  // Clear previous results
  document.getElementById('results').innerHTML = '';
});

// Filter panel
const filterRating = document.getElementById('filterRating');
filterRating.addEventListener('input', (e) => {
  document.getElementById('ratingValue').textContent = e.target.value;
});

async function applyDiscoverFilters() {
  const type = document.getElementById('type').value;
  const genre = document.getElementById('filterGenre').value;
  const year = document.getElementById('filterYear').value;
  const rating = document.getElementById('filterRating').value;
  const sortBy = document.getElementById('filterSort').value;

  try {
    const params = new URLSearchParams({
      type: type,
      ...(genre && { genre: genre }),
      ...(year && { year: year }),
      ...(rating && rating !== '0' && { minRating: rating }),
      ...(sortBy && { sortBy: sortBy }),
    });

    const res = await fetch(`/api/discover?${params.toString()}`);
    const data = await res.json();
    renderResults(data.results || []);
  } catch (err) {
    console.error('Error fetching discover results:', err);
    alert('Error loading discover results: ' + err.message);
  }
}

document.getElementById('applyFiltersBtn').addEventListener('click', applyDiscoverFilters);
document.getElementById('showSearchBtn').addEventListener('click', () => {
  tabSearch.click();
});

// Populate genres dropdown
async function populateGenreFilter() {
  const type = document.getElementById('type').value;
  const filterGenreSelect = document.getElementById('filterGenre');
  
  try {
    const res = await fetch(`/api/genres?type=${type}`);
    const data = await res.json();
    
    filterGenreSelect.innerHTML = '<option value="">All Genres</option>';
    if (data.genres) {
      data.genres.forEach(genre => {
        const option = document.createElement('option');
        option.value = genre.id;
        option.textContent = genre.name;
        filterGenreSelect.appendChild(option);
      });
    }
  } catch (err) {
    console.warn('Could not load genres for filter:', err);
  }
}

// Populate year filter
function populateYearFilter() {
  const filterYearSelect = document.getElementById('filterYear');
  const currentYear = new Date().getFullYear();
  
  filterYearSelect.innerHTML = '<option value="">Any Year</option>';
  for (let year = currentYear; year >= 1990; year--) {
    const option = document.createElement('option');
    option.value = year;
    option.textContent = year;
    filterYearSelect.appendChild(option);
  }
}

// Update genre filter when type changes
document.getElementById('type').addEventListener('change', populateGenreFilter);

// Initialize on page load
(async () => {
  await initGenres();
  populateGenreFilter();
  populateYearFilter();
  loadWatchlist();
})();
