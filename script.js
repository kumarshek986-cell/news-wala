// AAPKI GNEWS API KEY
const GNEWS_API_KEY = '0face98beb75307ff92091fe930db493';
const YOUTUBE_API_KEY = 'YAHAN_APNI_YOUTUBE_KEY_DAALEIN'; // Optional

const newsGrid = document.getElementById('news-grid');
const statusMsg = document.getElementById('status-msg');
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const langSelect = document.getElementById('lang-select');

let currentQuery = '';
let currentLang = 'hi';

// Aaj ki tareekh dikhane ke liye
document.getElementById('current-date').innerText = new Date().toLocaleDateString('en-IN', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
});

// News Fetch karne ka main function (Live Website + APK ke liye CORS Proxy ke saath)
async function fetchNews(query = '', lang = 'hi') {
    statusMsg.innerText = 'Taza khabrein update ho rahi hain...';
    
    const domain = 'https://' + 'gnews.io/api/v4/';
    let endpoint = `top-headlines?category=general&lang=${lang}&country=in&max=9&apikey=${GNEWS_API_KEY}`;
    
    if (query.trim() !== '') {
        endpoint = `search?q=${encodeURIComponent(query)}&lang=${lang}&max=9&apikey=${GNEWS_API_KEY}`;
    }

    const gnewsUrl = domain + endpoint;
    // Live site aur APK par block hatane ke liye proxy
    const proxyUrl = 'https://corsproxy.io?' + encodeURIComponent(gnewsUrl);

    try {
        const response = await fetch(proxyUrl);
        const data = await response.json();

        if (data.articles && data.articles.length > 0) {
            renderNews(data.articles);
            const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            statusMsg.innerText = `Last updated: ${timeNow} (Har 15 minute mein apne aap update hoga)`;
        } else if (data.errors) {
            statusMsg.innerText = `GNews API Error: ${data.errors[0]}`;
            newsGrid.innerHTML = '';
        } else {
            statusMsg.innerText = 'Is topic par koi khabar nahi mili.';
            newsGrid.innerHTML = '';
        }
    } catch (error) {
        console.error('Fetch Error:', error);
        statusMsg.innerText = 'News load karne mein samasya aayi. Internet connection check karein.';
    }
}

// News Cards screen par dikhane ke liye
function renderNews(articles) {
    newsGrid.innerHTML = '';

    articles.forEach((article, index) => {
        const card = document.createElement('article');
        card.className = 'news-card';

        const fallbackImg = 'https://placehold.co';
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

// News se juda YouTube Video fetch aur play karne ke liye
async function loadRelatedVideo(containerId, title, fallbackImg) {
    const container = document.getElementById(containerId);
    
    if (!YOUTUBE_API_KEY || YOUTUBE_API_KEY === 'YAHAN_APNI_YOUTUBE_KEY_DAALEIN') {
        alert('Video chalane ke liye script.js mein apni YouTube API Key daalein!');
        return;
    }

    container.innerHTML = '<p style="color:white; text-align:center; padding-top:90px;">Video khoja ja raha hai...</p>';

    try {
        const ytDomain = 'https://googleapis.com';
        const ytUrl = `${ytDomain}?part=snippet&maxResults=1&q=${encodeURIComponent(title + ' news')}&type=video&key=${YOUTUBE_API_KEY}`;
        const res = await fetch(ytUrl);
        const ytData = await res.json();

        if (ytData.items && ytData.items.length > 0) {
            const videoId = ytData.items[0].id.videoId;
            const embedUrl = `https://youtube.com{videoId}?autoplay=1`;
            container.innerHTML = `
                <iframe src="${embedUrl}" allow="autoplay; encrypted-media" allowfullscreen></iframe>
                <button class="video-toggle-btn" onclick="restorePhoto('${containerId}', '${escapeQuotes(title)}', '${fallbackImg}')">
                    🖼 Show Photo
                </button>
            `;
        } else {
            alert('Is khabar se juda video nahi mila.');
            restorePhoto(containerId, title, fallbackImg);
        }
    } catch (err) {
        console.error(err);
        restorePhoto(containerId, title, fallbackImg);
    }
}

// Video se wapas Photo par aane ke liye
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

// Search aur Language Change Events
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

// Page khulte hi news load karein
fetchNews(currentQuery, currentLang);

// Har 15 minute mein apne aap news update karein
setInterval(() => {
    fetchNews(currentQuery, currentLang);
}, 900000);
