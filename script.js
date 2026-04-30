// ─────────────────────────────────────────
//  CONFIG
// ─────────────────────────────────────────
const quickTopics = [
  "Harga BBM naik",
  "Aplikasi baru viral",
  "Macet parah Jakarta",
  "AI gantiin kerjaan",
  "Ojol mogok",
  "Cuaca ekstrem",
  "Drama artis",
  "UMR naik dikit",
  "Startup bangkrut",
  "Liburan mahal",
];

const fmtMap = {
  auto: "format paling cocok (pilih sendiri)",
  hot_take: "Hot take",
  relatable: "Relatable moment",
  satir: "Satir sosial",
  storytime: "Storytime lucu",
  poll: "Pertanyaan/poll",
  roast: "Self-roast",
  review: "Review produk jujur",
  before_after: "Before & After / transformasi",
  problem_solution: "Problem → Solusi (produk jawaban)",
  testimoni: "Testimoni style",
  listicle_tips: "List tips + rekomendasi produk",
};

const toneMap = {
  receh: "receh & absurd",
  satir: "satir halus",
  sarkastik: "sarkastik",
  relatable: "relatable banget",
  dagelan: "dagelan jadul",
  persuasif: "persuasif & soft sell",
  edukatif: "edukatif + CTA natural",
  urgensi: "urgensi & FOMO",
  storytelling_produk: "storytelling yang berujung ke produk",
};

// ─────────────────────────────────────────
//  STATE
// ─────────────────────────────────────────
const topics = [];
const savedIdeas = [];
let apiKey = localStorage.getItem("tcg_api_key") || "";

// ─────────────────────────────────────────
//  INIT
// ─────────────────────────────────────────
function init() {
  if (apiKey) {
    document.getElementById("apiKey").value = apiKey;
    document.getElementById("apiStatus").textContent = "API key tersimpan.";
  }
  const wrap = document.getElementById("quickWrap");
  quickTopics.forEach((t) => {
    const btn = document.createElement("button");
    btn.className = "quick-chip";
    btn.textContent = t;
    btn.onclick = () => {
      document.getElementById("topicInput").value = t;
      addTopic();
    };
    wrap.appendChild(btn);
  });
}

// ─────────────────────────────────────────
//  API KEY
// ─────────────────────────────────────────
function saveKey() {
  const val = document.getElementById("apiKey").value.trim();
  const st = document.getElementById("apiStatus");
  if (!val || !val.startsWith("gsk_")) {
    st.textContent = "Format key tidak valid. Harus dimulai dengan gsk_...";
    st.className = "api-status error";
    return;
  }
  apiKey = val;
  localStorage.setItem("tcg_api_key", val);
  st.textContent = "Groq API key berhasil disimpan!";
  st.className = "api-status";
}

// ─────────────────────────────────────────
//  TOPICS
// ─────────────────────────────────────────
function addTopic() {
  const inp = document.getElementById("topicInput");
  const val = inp.value.trim();
  if (!val || topics.includes(val)) {
    inp.value = "";
    return;
  }
  topics.push(val);
  renderTags();
  inp.value = "";
}

function removeTopic(i) {
  topics.splice(i, 1);
  renderTags();
}

function renderTags() {
  const el = document.getElementById("topicTags");
  if (!topics.length) {
    el.innerHTML =
      '<span class="tag-placeholder">Topik yang kamu tambahkan muncul di sini...</span>';
    return;
  }
  el.innerHTML = topics
    .map(
      (t, i) =>
        `<span class="tag">${t}<button class="tag-x" onclick="removeTopic(${i})">×</button></span>`,
    )
    .join("");
}

// ─────────────────────────────────────────
//  GENERATE
// ─────────────────────────────────────────
async function generate() {
  if (!apiKey) {
    showToast("Masukkan API key dulu ya!");
    return;
  }
  if (!topics.length) {
    showToast("Tambah minimal 1 topik dulu!");
    return;
  }

  const format = document.getElementById("format").value;
  const tone = document.getElementById("tone").value;
  const count = parseInt(document.getElementById("count").value);
  const btn = document.getElementById("genBtn");
  const wrap = document.getElementById("resultsWrap");

  btn.disabled = true;
  btn.classList.add("loading");
  wrap.innerHTML = `<div class="state-box"><div class="state-icon">◌</div><p>AI sedang memproses ${topics.length} topik kamu...</p></div>`;

  // ── PROMPT UTAMA ──
  // Edit bagian ini untuk mengubah gaya konten yang dihasilkan
  const prompt = `Kamu adalah content creator Threads Indonesia dengan 2 juta followers. Konten kamu selalu viral karena RELATABLE, bukan karena gimmick atau absurd berlebihan.

Gaya humor kamu:
- Observasi kehidupan sehari-hari orang Indonesia yang bikin orang "IYA BANGET SIH"
- Twist di akhir yang unexpected tapi masuk akal
- Bahasa natural anak Jakarta/Gen Z — santai, singkat, mengalir
- Referensi yang dekat: kerjaan, keluarga, tongkrongan, warung, macet, quarter life crisis
- BUKAN: absurd random, bahasa lebay, jokes yang dipaksain



Topik dari user:
${topics.map((t, i) => `${i + 1}. ${t}`).join("\n")}

Buat ${count} ide konten Threads dengan format: ${fmtMap[format]}, tone: ${toneMap[tone]}
${
  [
    "review",
    "before_after",
    "problem_solution",
    "testimoni",
    "listicle_tips",
  ].includes(format)
    ? `
KONTEKS AFFILIATE: Konten ini untuk promosi produk/jasa.
- Selalu ada CTA soft sell di akhir hook (contoh: "link di bio", "DM gw", "cek di bawah")
- Fokus pada manfaat nyata, bukan fitur
- Hindari kesan hard sell / iklan, harus terasa organik
- Boleh pakai social proof ("temen gw", "gue udah coba", dll)
`
    : ""
}

Tiap ide wajib ada:
- title: judul singkat (max 8 kata)
- topic_used: topik yang dipakai
- format: format yang dipilih
- hook: opening post yang langsung nyambung ke pembaca (1-2 kalimat, max 30 kata, ada "twist" atau "pain point" yang bikin orang lanjut baca)
- angle: sudut pandang unik yang bikin beda (max 10 kata)
- why_viral: alasan potensial viral (max 12 kata)

PENTING: Balas HANYA JSON array valid. Tidak ada teks lain. Mulai dengan [ akhiri dengan ].`;

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        max_tokens: 1500,
        temperature: 0.9,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `HTTP ${res.status}`);
    }

    const data = await res.json();
    const raw = data.choices?.[0]?.message?.content || "";
    const clean = raw
      .replace(/^```json\s*/, "")
      .replace(/^```\s*/, "")
      .replace(/\s*```$/, "")
      .trim();
    const ideas = JSON.parse(clean);
    renderResults(ideas, count);
  } catch (e) {
    wrap.innerHTML = `<div class="state-box error"><div class="state-icon">!</div><p>Error: ${e.message}</p></div>`;
  }

  btn.disabled = false;
  btn.classList.remove("loading");
}

// ─────────────────────────────────────────
//  RENDER RESULTS
// ─────────────────────────────────────────
function renderResults(ideas) {
  const wrap = document.getElementById("resultsWrap");
  const header = `<div class="results-header"><span class="results-count"><span>${ideas.length}</span> ide konten generated</span></div>`;
  const cards = ideas
    .map(
      (idea, i) => `
    <div class="idea-card">
      <div class="card-meta">
        <div class="card-badges">
          <span class="badge b-green">${idea.topic_used}</span>
          <span class="badge b-purple">${idea.format}</span>
          <span class="badge b-orange">${idea.angle}</span>
        </div>
        <span class="card-num">#${i + 1}</span>
      </div>
      <div class="card-title">${idea.title}</div>
      <div class="card-hook">${idea.hook}</div>
      <div class="card-viral">${idea.why_viral}</div>
      <div class="card-actions">
        <button class="btn-action btn-copy"      onclick="copyHook(this, \`${idea.hook.replace(/`/g, "\\`")}\`)">Salin hook</button>
        <button class="btn-action btn-expand"    onclick="expandPost(\`${idea.title.replace(/`/g, "\\`")}\`, \`${idea.hook.replace(/`/g, "\\`")}\`, \`${idea.topic_used.replace(/`/g, "\\`")}\`)">Kembangkan jadi post →</button>
        <button class="btn-action btn-save-idea" onclick="saveIdea(this, \`${idea.title.replace(/`/g, "\\`")}\`)">Simpan</button>
      </div>
    </div>
  `,
    )
    .join("");
  wrap.innerHTML = header + '<div class="cards">' + cards + "</div>";
}

// ─────────────────────────────────────────
//  COPY HOOK
// ─────────────────────────────────────────
function copyHook(btn, text) {
  navigator.clipboard.writeText(text).then(() => {
    btn.textContent = "Tersalin!";
    btn.classList.add("copied");
    setTimeout(() => {
      btn.textContent = "Salin hook";
      btn.classList.remove("copied");
    }, 2000);
  });
}

// ─────────────────────────────────────────
//  SAVE IDEA
// ─────────────────────────────────────────
function saveIdea(btn, title) {
  if (savedIdeas.includes(title)) return;
  savedIdeas.push(title);
  btn.textContent = "Tersimpan";
  btn.classList.add("saved");
  const sec = document.getElementById("savedSection");
  const chips = document.getElementById("savedChips");
  sec.style.display = "block";
  chips.innerHTML = savedIdeas
    .map((t) => `<span class="saved-chip">${t}</span>`)
    .join("");
  showToast("Ide disimpan!");
}

// ─────────────────────────────────────────
//  EXPAND POST
// ─────────────────────────────────────────
async function expandPost(title, hook, topic) {
  if (!apiKey) {
    showToast("API key belum diisi!");
    return;
  }

  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalBody").innerHTML =
    '<div class="modal-loading"><div class="spinner" style="margin:0 auto 12px;border-color:rgba(255,255,255,0.15);border-top-color:var(--muted);"></div>Generating full post...</div>';
  document.getElementById("modalBackdrop").classList.add("open");

  // ── PROMPT EXPAND ──
  // Edit bagian ini untuk mengubah gaya full post yang dikembangkan
  const prompt = `Kamu adalah content writer Threads Indonesia. Gaya kamu: singkat, relatable, ada punch di akhir. Bukan lebay, bukan sok puitis.

Kembangkan ide ini jadi 3 variasi full post Threads siap publish:

Topik: ${topic}
Judul: ${title}
Hook: ${hook}

Aturan tiap variasi:
- Tulis seperti orang ngetik di HP, natural dan mengalir
- Boleh pakai line break pendek-pendek biar enak dibaca
- Ada momen "nah ini gue banget" atau twist yang bikin senyum
- CTA yang gak maksa — bisa pertanyaan, bisa ajakan relate
- Max 280 karakter

Balas HANYA JSON array dengan format:
[{"label":"Variasi 1 - [deskripsi singkat tone]","post":"..."},{"label":"Variasi 2 - [deskripsi singkat tone]","post":"..."},{"label":"Variasi 3 - [deskripsi singkat tone]","post":"..."}]

Tidak ada teks lain, langsung JSON.`;

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        max_tokens: 1000,
        temperature: 0.9,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    const data = await res.json();
    const raw = (data.choices?.[0]?.message?.content || "")
      .trim()
      .replace(/^```json\s*/, "")
      .replace(/\s*```$/, "")
      .trim();
    const variants = JSON.parse(raw);
    renderModal(variants);
  } catch (e) {
    document.getElementById("modalBody").innerHTML =
      `<div class="state-box error"><p>Error: ${e.message}</p></div>`;
  }
}

// ─────────────────────────────────────────
//  MODAL
// ─────────────────────────────────────────
function renderModal(variants) {
  const html = variants
    .map(
      (v) => `
    <div class="post-variant">
      <div class="post-variant-label">${v.label}</div>
      <div class="post-text">${v.post}</div>
      <button class="post-copy-btn" onclick="copyPost(this, \`${v.post.replace(/`/g, "\\`")}\`)">Salin teks</button>
    </div>
  `,
    )
    .join("");
  document.getElementById("modalBody").innerHTML =
    '<div class="modal-content">' + html + "</div>";
}

function copyPost(btn, text) {
  navigator.clipboard.writeText(text).then(() => {
    btn.textContent = "Tersalin!";
    setTimeout(() => (btn.textContent = "Salin teks"), 2000);
  });
}

function closeModal(e) {
  if (e.target === document.getElementById("modalBackdrop")) closeModalDirect();
}
function closeModalDirect() {
  document.getElementById("modalBackdrop").classList.remove("open");
}

// ─────────────────────────────────────────
//  TOAST
// ─────────────────────────────────────────
function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2200);
}

// ─────────────────────────────────────────
//  START
// ─────────────────────────────────────────
init();
