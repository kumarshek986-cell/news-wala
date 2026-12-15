const GNEWS_API_KEY = '0face98beb75307ff92091fe930db493';
const YOUTUBE_API_KEY = 'YAHAN_APNI_YOUTUBE_KEY_DAALEIN'; // Optional

const newsGrid = document.getElementById('news-grid');
const statusMsg = document.getElementById('status-msg');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const langSelect = document.getElementById('lang-select');

let currentQuery = '';
let currentLang = 'hi';

document.getElementById('current-date').innerText = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
});

async function fetchNews(query = '', lang = 'hi') {
    statusMsg.innerText = 'Taza khabrein load ho rahi hain...';
    
    // 1. GNews API + AllOrigins Proxy (Array join se URL kabhi nahi katega)
    const gnewsBase = ['https:/', '/gnews.io', '/api/v4/'].join('');
    const gnewsPath = query.trim() !== ''
        ? `search?q=${encodeURIComponent(query)}&lang=${lang}&max=9&apikey=${GNEWS_API_KEY}`
        : `top-headlines?category=general&lang=${lang}&country=in&max=9&apikey=${GNEWS_API_KEY}`;
    
    const gnewsFullUrl = gnewsBase + gnewsPath;
    const proxyBase = ['https:/', '/api.allorigins.win', '/raw?url='].join('');
    const proxyUrl = proxyBase + encodeURIComponent(gnewsFullUrl);

    try {
        const response = await fetch(proxyUrl);
        if (response.ok) {
            const data = await response.json();
            if (data.articles && data.articles.length > 0) {
                renderNews(data.articles);
                updateTimestamp();
                return;
            }
        }
    } catch (err) {
        console.log('Switching to backup open news feed...');
    }

    // 2. Backup Free Open News API (Saurav Tech - 100% Working on GitHub & APK)
    try {
        const backupUrl = ['https:/', '/saurav.tech', '/NewsAPI/top-headlines/category/general/in.json'].join('');
        const res = await fetch(backupUrl);
        const backupData = await res.json();

        if (backupData.articles && backupData.articles.length > 0) {
            let articles = backupData.articles;
            if (query.trim() !== '') {
                const q = query.toLowerCase();
                articles = articles.filter(a => 
                    (a.title && a.title.toLowerCase().includes(q)) || 
                    (a.description && a.description.toLowerCase().includes(q))
                );
            }
            const formatted = articles.slice(0, 12).map(a => ({
                title: a.title,
                description: a.description,
                url: a.url,
                image: a.urlToImage,
                source: { name: a.source.name }
            }));

            if (formatted.length > 0) {
                renderNews(formatted);
                updateTimestamp();
            } else {
                statusMsg.innerText = 'Is topic par koi khabar nahi mili.';
                newsGrid.innerHTML = '';
            }
        }
    } catch (e) {
        statusMsg.innerText = 'Khabrein load nahi ho sakin. Internet check karein.';
    }
}

function updateTimestamp() {
    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    statusMsg.innerText = `Live Updated: ${timeNow} (Har 15 minute mein apne aap update hoga)`;
}

function renderNews(articles) {
    newsGrid.innerHTML = '';
    const fallbackImg = ['https:/', '/placehold.co', '/600x400?text=News+Image'].join('');

    articles.forEach((article, index) => {
        const card = document.createElement('article');
        card.className = 'news-card';

        const imageUrl = article.image || fallbackImg;
        const mediaId = `media-${index}`;

        card.innerHTML = `
            <div class="media-wrapper" id="${mediaId}">
                <img src="${imageUrl}" alt="News Photo" onerror="this.src='${fallbackImg}'">
                <button class="video-toggle-btn" onclick="loadRelatedVideo('${mediaId}', '${escapeQuotes(article.title)}', '${imageUrl}')">
                    ▶ Watch Related Video
                </button>
            </div>
            <div class="card-content">
                <span class="source-tag">${article.source.name}</span>
                <h2 class="news-title">${article.title}</h2>
                <p class="news-desc">${article.description || ''}</p>
                <a href="${article.url}" target="_blank" class="read-more">Poori Khabar Padhein →</a>
            </div>
        `;
        newsGrid.appendChild(card);
    });
}

async function loadRelatedVideo(containerId, title, fallbackImg) {
    const container = document.getElementById(containerId);
    if (!YOUTUBE_API_KEY || YOUTUBE_API_KEY === 'YAHAN_APNI_YOUTUBE_KEY_DAALEIN') {
        alert('Video chalane ke liye script.js mein apni YouTube API Key daalein!');
        return;
    }

    container.innerHTML = '<p style="color:white; text-align:center; padding-top:90px;">Video khoja ja raha hai...</p>';

    try {
        const ytBase = ['https:/', '/https://googleapis.com', '/youtube/v3/search'].join('');
        const ytUrl = `${ytBase}?part=snippet&maxResults=1&q=${encodeURIComponent(title + ' news')}&type=video&key=${YOUTUBE_API_KEY}`;
        const res = await fetch(ytUrl);
        const ytData = await res.json();

        if (ytData.items && ytData.items.length > 0) {
            const videoId = ytData.items[0].id.videoId;
            const embedBase = ['https:/', '/https://youtube.com', '/embed/'].join('');
            container.innerHTML = `
                <iframe src="${embedBase}${videoId}?autoplay=1" allow="autoplay; encrypted-media" allowfullscreen></iframe>
                <button class="video-toggle-btn" onclick="restorePhoto('${containerId}', '${escapeQuotes(title)}', '${fallbackImg}')">
                    🖼 Show Photo
                </button>
            `;
        } else {
            alert('Is khabar se juda video nahi mila.');
            restorePhoto(containerId, title, fallbackImg);
        }
    } catch (err) {
        restorePhoto(containerId, title, fallbackImg);
    }
}

function restorePhoto(containerId, title, imgUrl) {
    const container = document.getElementById(containerId);
    container.innerHTML = `
        <img src="${imgUrl}" alt="News Photo">
        <button class="video-toggle-btn" onclick="loadRelatedVideo('${containerId}', '${escapeQuotes(title)}', '${imgUrl}')">
            ▶ Watch Related Video
        </button>
    `;
}

function escapeQuotes(str) {
    return str.replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

searchBtn.addEventListener('click', () => {
    currentQuery = searchInput.value;
    fetchNews(currentQuery, currentLang);
});

searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        currentQuery = searchInput.value;
        fetchNews(currentQuery, currentLang);
    }
});

langSelect.addEventListener('change', (e) => {
    currentLang = e.target.value;
    fetchNews(currentQuery, currentLang);
});

fetchNews(currentQuery, currentLang);

setInterval(() => {
    fetchNews(currentQuery, currentLang);
}, 900000);
