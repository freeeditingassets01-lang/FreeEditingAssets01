/* ══════════════════════════════════════════════════════════════
   LUMA CRAFT STUDIO — script.js
   Firebase Backend: Firestore (DB) + Storage (files)
   ══════════════════════════════════════════════════════════════

   🔧 SETUP INSTRUCTIONS:
   1. Go to https://console.firebase.google.com
   2. Create a new project → "Luma Craft Studio"
   3. Add a Web App → copy firebaseConfig below
   4. Enable Firestore Database (test mode to start)
   5. Enable Storage (test mode to start)
   6. Replace the firebaseConfig object below with YOUR config

   ══════════════════════════════════════════════════════════════ */

// ─────────────────────────────────────────────────────────────
// 🔥 FIREBASE CONFIG — Replace with YOUR project config!
// ─────────────────────────────────────────────────────────────
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "YOUR_SENDER_ID",
    appId: "YOUR_APP_ID"
};

// Admin credentials (change these!)
const ADMIN_USER = "luffy";
const ADMIN_PASS = "luffy.exe";

// ─────────────────────────────────────────────────────────────
// FIREBASE INIT
// ─────────────────────────────────────────────────────────────
let db, storage, isFirebaseReady = false;

try {
    firebase.initializeApp(firebaseConfig);
    db = firebase.firestore();
    storage = firebase.storage();
    isFirebaseReady = true;
} catch (e) {
    console.warn("Firebase not configured yet. Running in demo mode.");
}

// ─────────────────────────────────────────────────────────────
// DEMO DATA (shown when Firebase not set up yet)
// ─────────────────────────────────────────────────────────────
const demoAssets = [
    { id: "demo1", name: "Subscribe Overlay", type: "video", cat: "GreenScreen", url: "video/Kishan.mp4" },
    { id: "demo2", name: "Butterfly Effect", type: "video", cat: "GreenScreen", url: "video/pinterest_1774698447137.mp4" },
    { id: "demo3", name: "Emoji Pack", type: "video", cat: "GreenScreen", url: "video/Shadow.mp4" },
    { id: "demo4", name: "GTA Overlay", type: "video", cat: "GreenScreen", url: "video/Shadow(1).mp4" },
    { id: "demo5", name: "Rain & Thunder", type: "sound", cat: "Nature", url: "audio/mixkit-rain-and-thunder-storm-2390.wav" },
    { id: "demo6", name: "Footsteps Grass", type: "sound", cat: "Nature", url: "audio/mixkit-footsteps-on-tall-grass-532.wav" },
    { id: "demo7", name: "Keyboard Typing", type: "sound", cat: "Trending", url: "audio/mixkit-keyboard-typing-1386.wav" },
    { id: "demo8", name: "Rocket Whoosh", type: "sound", cat: "Trending", url: "audio/mixkit-fast-rocket-whoosh-1714.wav" },
    { id: "demo9", name: "Classic Alarm", type: "sound", cat: "Trending", url: "audio/mixkit-classic-alarm-995.wav" },
    { id: "demo10", name: "Cinematic Hit", type: "sound", cat: "Transition", url: "audio/mixkit-epic-orchestra-transition-2290.wav" },
    { id: "demo11", name: "Funny Hen", type: "sound", cat: "Funny", url: "audio/hen.mp3" },
];

// ─────────────────────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────────────────────
let currentType = "video";
let currentCat  = "All";
let isAdmin     = false;
let allAssets   = [];

// Categories per type
const VIDEO_CATS = ["GreenScreen", "Cinematic", "VFX", "Transition"];
const AUDIO_CATS = ["Nature", "Funny", "Trending", "Transition", "Horror", "Action"];

// ─────────────────────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────────────────────
window.addEventListener("DOMContentLoaded", () => {
    setupDragDrop();
});

// ─────────────────────────────────────────────────────────────
// HOME → STUDIO
// ─────────────────────────────────────────────────────────────
function enterStudio() {
    const home = document.getElementById("home-page");
    const main = document.getElementById("main-page");

    home.style.transition = "opacity 0.45s ease";
    home.style.opacity = "0";

    setTimeout(() => {
        home.classList.remove("active");
        home.style.opacity = "";
        home.style.transition = "";

        main.style.opacity = "0";
        main.style.transition = "opacity 0.45s ease";
        main.classList.add("active");

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                main.style.opacity = "1";
            });
        });
    }, 420);

    setType("video");
    loadAssets();
}

// ─────────────────────────────────────────────────────────────
// LOAD ASSETS FROM FIREBASE (or demo)
// ─────────────────────────────────────────────────────────────
async function loadAssets() {
    showLoading();
    if (!isFirebaseReady || firebaseConfig.apiKey === "YOUR_API_KEY") {
        allAssets = [...demoAssets];
    } else {
        try {
            const snap = await db.collection("assets").orderBy("createdAt", "desc").get();
            allAssets = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (e) {
            console.error(e);
            allAssets = [...demoAssets];
            showToast("⚠ Firebase error — showing demo data");
        }
    }
    render();
}

function showLoading() {
    document.getElementById("asset-grid").innerHTML = `
        <div class="empty-state">
            <div class="empty-icon">⏳</div>
            <p>Loading assets...</p>
        </div>`;
}

// ─────────────────────────────────────────────────────────────
// SIDEBAR
// ─────────────────────────────────────────────────────────────
function toggleSidebar() {
    document.getElementById("sidebar").classList.toggle("open");
    document.getElementById("overlay").classList.toggle("open");
}

function setType(type) {
    currentType = type;
    currentCat  = "All";

    document.querySelectorAll(".sidebar-section .nav-item[id^='tab']")
        .forEach(el => el.classList.remove("active"));
    const tab = document.getElementById("tab-" + type);
    if (tab) tab.classList.add("active");

    document.getElementById("content-title").textContent =
        type === "video" ? "Video FX" : "Audio FX";

    renderCats();
    render();
    if (window.innerWidth < 950) toggleSidebar();
}

function setCategory(cat) {
    currentCat = cat;
    renderCats();
    render();
    if (window.innerWidth < 950) toggleSidebar();
}

function renderCats() {
    const cats = currentType === "video" ? VIDEO_CATS : AUDIO_CATS;
    const el = document.getElementById("cat-links");

    const allActive = currentCat === "All" ? "active" : "";
    let html = `<div class="nav-item cat-item ${allActive}" onclick="setCategory('All')">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
            <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
        </svg>All Items</div>`;

    cats.forEach(c => {
        const active = currentCat === c ? "active" : "";
        html += `<div class="nav-item cat-item ${active}" onclick="setCategory('${c}')">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="9 18 15 12 9 6"/>
            </svg>${c}</div>`;
    });

    el.innerHTML = html;
}

// ─────────────────────────────────────────────────────────────
// RENDER CARDS
// ─────────────────────────────────────────────────────────────
function render() {
    const search = document.getElementById("search").value.toLowerCase().trim();
    const grid   = document.getElementById("asset-grid");
    const countEl = document.getElementById("content-count");

    const filtered = allAssets.filter(item =>
        item.type === currentType &&
        (currentCat === "All" || item.cat === currentCat) &&
        item.name.toLowerCase().includes(search)
    );

    countEl.textContent = `${filtered.length} asset${filtered.length !== 1 ? "s" : ""}`;

    if (filtered.length === 0) {
        grid.innerHTML = `<div class="empty-state">
            <div class="empty-icon">🔍</div>
            <p>No ${currentType === "video" ? "videos" : "audio"} found in "<strong>${currentCat}</strong>"</p>
        </div>`;
        return;
    }

    grid.innerHTML = filtered.map((item, i) => buildCard(item, i)).join("");
}

function buildCard(item, i) {
    const isVideo = item.type === "video";
    const delay   = Math.min(i * 60, 400);

    const thumb = isVideo
        ? `<div class="card-thumb">
               <video src="${item.url}" preload="metadata" muted loop></video>
               <div class="play-overlay"><div class="play-btn-circle">▶</div></div>
           </div>`
        : `<div class="card-thumb audio-thumb">
               <div class="audio-wave">
                   <span style="height:15px"></span><span></span><span></span>
                   <span></span><span></span><span></span><span></span>
               </div>
               <div class="play-overlay"><div class="play-btn-circle">▶</div></div>
           </div>`;

    return `
    <div class="asset-card" style="animation-delay:${delay}ms"
         onclick="openPreview('${item.id}', '${escHtml(item.name)}', '${escHtml(item.url)}', '${item.type}')">
        ${thumb}
        <div class="card-body">
            <div class="card-top">
                <span class="card-name">${escHtml(item.name)}</span>
                <span class="card-tag">${escHtml(item.cat)}</span>
            </div>
            <button class="download-btn" onclick="event.stopPropagation(); dlAsset('${escHtml(item.url)}','${escHtml(item.name)}')">
                ⬇ Download Free
            </button>
        </div>
    </div>`;
}

function escHtml(s) {
    return String(s).replace(/'/g, "\\'").replace(/"/g, "&quot;");
}

// ─────────────────────────────────────────────────────────────
// PREVIEW MODAL
// ─────────────────────────────────────────────────────────────
function openPreview(id, name, url, type) {
    document.getElementById("preview-title").textContent = name;
    const media = document.getElementById("preview-media");
    media.innerHTML = type === "video"
        ? `<video controls autoplay src="${url}"></video>`
        : `<audio controls autoplay src="${url}"></audio>`;

    const dlBtn = document.getElementById("preview-dl-btn");
    dlBtn.onclick = () => dlAsset(url, name);

    const mo = document.getElementById("preview-modal");
    mo.classList.add("open");
}

function closePreview() {
    document.getElementById("preview-modal").classList.remove("open");
    document.getElementById("preview-media").innerHTML = "";
}

// ─────────────────────────────────────────────────────────────
// DOWNLOAD
// ─────────────────────────────────────────────────────────────
function dlAsset(url, name) {
    showToast(`🚀 Downloading ${name}...`);
    const a = document.createElement("a");
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
}

// ─────────────────────────────────────────────────────────────
// ADMIN PANEL
// ─────────────────────────────────────────────────────────────
function openAdminPanel() {
    document.getElementById("admin-modal").classList.add("open");
    if (isAdmin) showDashboard();
    else showLoginBox();
}

function closeAdminPanel() {
    document.getElementById("admin-modal").classList.remove("open");
}

function showLoginBox() {
    document.getElementById("admin-login-box").style.display = "block";
    document.getElementById("admin-dashboard").style.display = "none";
}

function showDashboard() {
    document.getElementById("admin-login-box").style.display = "none";
    document.getElementById("admin-dashboard").style.display = "block";
    updateCatOptions();
    renderManageList();
}

function adminLogin() {
    const u = document.getElementById("admin-user").value.trim();
    const p = document.getElementById("admin-pass").value;
    const err = document.getElementById("login-error");
    if (u === ADMIN_USER && p === ADMIN_PASS) {
        isAdmin = true;
        err.textContent = "";
        showDashboard();
    } else {
        err.textContent = "❌ Incorrect username or password.";
    }
}

function adminLogout() {
    isAdmin = false;
    document.getElementById("admin-user").value = "";
    document.getElementById("admin-pass").value = "";
    showLoginBox();
}

// ─────────────────────────────────────────────────────────────
// CATEGORY OPTIONS IN UPLOAD FORM
// ─────────────────────────────────────────────────────────────
function updateCatOptions() {
    const type = document.getElementById("up-type").value;
    const cats = type === "video" ? VIDEO_CATS : AUDIO_CATS;
    document.getElementById("up-cat").innerHTML =
        cats.map(c => `<option value="${c}">${c}</option>`).join("");
}

// ─────────────────────────────────────────────────────────────
// FILE SELECTED FEEDBACK
// ─────────────────────────────────────────────────────────────
function fileSelected(input) {
    if (input.files[0]) {
        document.getElementById("drop-label").textContent = `✅ ${input.files[0].name}`;
    }
}

// ─────────────────────────────────────────────────────────────
// DRAG & DROP
// ─────────────────────────────────────────────────────────────
function setupDragDrop() {
    const zone = document.getElementById("drop-zone");
    if (!zone) return;

    zone.addEventListener("dragover", e => {
        e.preventDefault(); zone.classList.add("drag-over");
    });
    zone.addEventListener("dragleave", () => zone.classList.remove("drag-over"));
    zone.addEventListener("drop", e => {
        e.preventDefault(); zone.classList.remove("drag-over");
        const file = e.dataTransfer.files[0];
        if (file) {
            const dt = new DataTransfer();
            dt.items.add(file);
            document.getElementById("up-file").files = dt.files;
            document.getElementById("drop-label").textContent = `✅ ${file.name}`;
        }
    });
}

// ─────────────────────────────────────────────────────────────
// UPLOAD ASSET (Firebase Storage + Firestore)
// ─────────────────────────────────────────────────────────────
async function uploadAsset() {
    const name    = document.getElementById("up-name").value.trim();
    const type    = document.getElementById("up-type").value;
    const cat     = document.getElementById("up-cat").value;
    const fileEl  = document.getElementById("up-file");
    const errEl   = document.getElementById("upload-error");
    const progWrap = document.getElementById("upload-progress");
    const progFill = document.getElementById("progress-fill");
    const progLabel = document.getElementById("progress-label");
    const btn      = document.querySelector(".admin-dashboard .modal-btn");

    errEl.textContent = "";

    if (!name) { errEl.textContent = "⚠ Enter an asset name."; return; }
    if (!fileEl.files[0]) { errEl.textContent = "⚠ Select a file to upload."; return; }

    const file = fileEl.files[0];

    // Demo mode: just add locally without Firebase
    if (!isFirebaseReady || firebaseConfig.apiKey === "YOUR_API_KEY") {
        const localUrl = URL.createObjectURL(file);
        const newAsset = {
            id: "local_" + Date.now(),
            name, type, cat, url: localUrl,
            createdAt: new Date().toISOString()
        };
        allAssets.unshift(newAsset);
        render(); renderManageList();
        showToast(`✅ "${name}" added (demo mode)`);
        resetUploadForm();
        return;
    }

    // Firebase upload
    btn.disabled = true;
    progWrap.style.display = "block";
    progLabel.textContent  = "Uploading...";

    const ext      = file.name.split(".").pop();
    const path     = `assets/${type}/${Date.now()}_${name}.${ext}`;
    const ref      = storage.ref(path);
    const task     = ref.put(file);

    task.on("state_changed",
        snap => {
            const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
            progFill.style.width  = pct + "%";
            progLabel.textContent = `Uploading... ${pct}%`;
        },
        err => {
            errEl.textContent = "❌ Upload failed: " + err.message;
            btn.disabled      = false;
            progWrap.style.display = "none";
        },
        async () => {
            const url = await ref.getDownloadURL();
            await db.collection("assets").add({
                name, type, cat, url,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            showToast(`✅ "${name}" uploaded!`);
            btn.disabled = false; progWrap.style.display = "none";
            resetUploadForm();
            await loadAssets();
            renderManageList();
        }
    );
}

function resetUploadForm() {
    document.getElementById("up-name").value  = "";
    document.getElementById("up-file").value  = "";
    document.getElementById("drop-label").textContent = "Click or drag file here";
    document.getElementById("progress-fill").style.width = "0%";
}

// ─────────────────────────────────────────────────────────────
// MANAGE LIST (admin)
// ─────────────────────────────────────────────────────────────
function renderManageList() {
    const list = document.getElementById("manage-list");
    const typeFiltered = allAssets.filter(a => a.type === currentType);

    if (typeFiltered.length === 0) {
        list.innerHTML = `<p style="color:var(--muted); font-size:0.85rem; padding:10px;">No assets uploaded yet.</p>`;
        return;
    }

    list.innerHTML = allAssets.map(a =>
        `<div class="manage-item">
            <div>
                <strong>${a.name}</strong>
                <span style="color:var(--muted); font-size:0.75rem; margin-left:8px;">${a.cat} · ${a.type}</span>
            </div>
            <button class="del-btn" onclick="deleteAsset('${a.id}', '${escHtml(a.name)}')">Delete</button>
        </div>`
    ).join("");
}

async function deleteAsset(id, name) {
    if (!confirm(`Delete "${name}"?`)) return;

    if (!isFirebaseReady || firebaseConfig.apiKey === "YOUR_API_KEY") {
        allAssets = allAssets.filter(a => a.id !== id);
        render(); renderManageList();
        showToast(`🗑 "${name}" removed`);
        return;
    }

    try {
        await db.collection("assets").doc(id).delete();
        showToast(`🗑 "${name}" deleted`);
        await loadAssets();
        renderManageList();
    } catch (e) {
        showToast("❌ Delete failed: " + e.message);
    }
}

// ─────────────────────────────────────────────────────────────
// TOAST NOTIFICATION
// ─────────────────────────────────────────────────────────────
let toastTimer;
function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 3000);
}