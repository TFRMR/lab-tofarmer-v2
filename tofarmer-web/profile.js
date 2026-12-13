// ============================================================
// FUNGSI KOMPRESI GAMBAR OTOMATIS KE WEBP
// Taruh di bagian PALING ATAS profile.js (sebelum fungsi lain)
// ============================================================

/**
 * Kompres gambar ke format WebP sebelum upload
 * @param {File} file        - File gambar asli dari input
 * @param {number} maxWidth  - Lebar maksimal (default 1200px)
 * @param {number} kualitas  - Kualitas 0-1 (default 0.82 = 82%)
 * @returns {File} File baru hasil kompresi dalam format WebP
 */
async function kompresGambar(file, maxWidth = 1200, kualitas = 0.82) {
  return new Promise((resolve, reject) => {

    // Baca file asli sebagai URL gambar
    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onload = (e) => {
      const img = new Image();
      img.src = e.target.result;

      img.onload = () => {
        // Hitung ukuran baru (proportional, tidak distorsi)
        let lebar = img.width;
        let tinggi = img.height;

        if (lebar > maxWidth) {
          tinggi = Math.round((tinggi * maxWidth) / lebar);
          lebar = maxWidth;
        }

        // Gambar di canvas dengan ukuran baru
        const canvas = document.createElement("canvas");
        canvas.width = lebar;
        canvas.height = tinggi;

        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, lebar, tinggi);

        // Konversi canvas ke WebP
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              // Kalau browser tidak support WebP, fallback ke JPEG
              canvas.toBlob(
                (blobJpeg) => {
                  const fileJpeg = new File(
                    [blobJpeg],
                    file.name.replace(/\.[^.]+$/, ".jpg"),
                    { type: "image/jpeg" }
                  );
                  console.log(`📸 Kompresi JPEG: ${(file.size/1024).toFixed(0)}KB → ${(blobJpeg.size/1024).toFixed(0)}KB`);
                  resolve(fileJpeg);
                },
                "image/jpeg",
                kualitas
              );
              return;
            }

            // Buat File baru dari blob WebP
            const namaWebP = file.name.replace(/\.[^.]+$/, ".webp");
            const fileWebP = new File([blob], namaWebP, { type: "image/webp" });

            console.log(`✅ Kompresi WebP: ${(file.size/1024).toFixed(0)}KB → ${(fileWebP.size/1024).toFixed(0)}KB`);
            resolve(fileWebP);
          },
          "image/webp",
          kualitas
        );
      };

      img.onerror = () => reject(new Error("Gagal memuat gambar"));
    };

    reader.onerror = () => reject(new Error("Gagal membaca file"));
  });
}
async function downloadQRIS() {
  const url = "https://www.tofarmer.xyz/aset/qris-nabung-receh.jpeg";

  const res = await fetch(url);
  const blob = await res.blob();

  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "QRIS-Nabung.jpeg";
  a.click();

  URL.revokeObjectURL(a.href);
}
// ============================================================
// FUNGSI DETEKSI & EMBED VIDEO (YouTube, Vimeo, dll)
// ============================================================

/**
 * Extract video info dari URL (YouTube, Vimeo, Instagram Reels, TikTok, dll)
 */
function extractVideoInfo(text) {
  const videos = [];

  // YouTube (youtube.com/watch?v=, youtu.be/, youtube.com/shorts/)
  const youtubeRegex = /(?:youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})|youtu\.be\/([a-zA-Z0-9_-]{11})|youtube\.com\/shorts\/([a-zA-Z0-9_-]{11}))/gi;
  let match;
  while ((match = youtubeRegex.exec(text)) !== null) {
    const videoId = match[1] || match[2] || match[3];
    if (videoId && !videos.find(v => v.id === videoId && v.type === 'youtube')) {
      videos.push({ type: 'youtube', id: videoId, url: match[0] });
    }
  }

  // Vimeo (vimeo.com/)
  const vimeoRegex = /vimeo\.com\/(\d+)/gi;
  while ((match = vimeoRegex.exec(text)) !== null) {
    const videoId = match[1];
    if (videoId && !videos.find(v => v.id === videoId && v.type === 'vimeo')) {
      videos.push({ type: 'vimeo', id: videoId, url: match[0] });
    }
  }

  // TikTok (tiktok.com/@username/video/id atau vm.tiktok.com/)
  const tiktokRegex = /(?:tiktok\.com\/@[\w.-]+\/video\/(\d+)|vm\.tiktok\.com\/([a-zA-Z0-9]+)|vt\.tiktok\.com\/([a-zA-Z0-9]+))/gi;
  while ((match = tiktokRegex.exec(text)) !== null) {
    const videoId = match[1] || match[2] || match[3];
    if (videoId && !videos.find(v => v.id === videoId && v.type === 'tiktok')) {
      videos.push({ type: 'tiktok', id: videoId, url: match[0] });
    }
  }

  // Instagram (instagram.com/p/id atau instagram.com/reel/id)
  const instagramRegex = /instagram\.com\/(?:p|reel)\/([a-zA-Z0-9_-]+)/gi;
  while ((match = instagramRegex.exec(text)) !== null) {
    const postId = match[1];
    if (postId && !videos.find(v => v.id === postId && v.type === 'instagram')) {
      videos.push({ type: 'instagram', id: postId, url: match[0] });
    }
  }

  return videos;
}

/**
 * Generate HTML embed untuk setiap video platform
 */
function generateVideoEmbed(videoInfo) {
  const containerStyle = "width:100%;display:flex;justify-content:center;margin:12px 0;";
  const iframeStyle = "border-radius:12px;border:1px solid rgba(0,0,0,.08);box-shadow:0 4px 12px rgba(0,0,0,.08);";

  switch (videoInfo.type) {
    case 'youtube':
      return `
        <div style="${containerStyle}">
          <iframe 
            width="100%" 
            height="315" 
            style="max-width:560px;${iframeStyle}"
            src="https://www.youtube.com/embed/${videoInfo.id}" 
            title="YouTube video" 
            frameborder="0" 
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
            allowfullscreen>
          </iframe>
        </div>
      `;

    case 'vimeo':
      return `
        <div style="${containerStyle}">
          <iframe 
            width="100%" 
            height="315" 
            style="max-width:560px;${iframeStyle}"
            src="https://player.vimeo.com/video/${videoInfo.id}" 
            title="Vimeo video" 
            frameborder="0" 
            allow="autoplay; fullscreen; picture-in-picture" 
            allowfullscreen>
          </iframe>
        </div>
      `;

    case 'tiktok':
      return `
        <div style="${containerStyle}">
          <iframe 
            width="100%" 
            height="600" 
            style="max-width:400px;${iframeStyle}"
            src="https://www.tiktok.com/embed/v2/${videoInfo.id}" 
            title="TikTok video" 
            frameborder="0" 
            allow="autoplay; encrypted-media" 
            allowfullscreen>
          </iframe>
        </div>
      `;

    case 'instagram':
      return `
        <div style="${containerStyle}">
          <iframe 
            width="100%" 
            height="500" 
            style="max-width:540px;${iframeStyle}"
            src="https://www.instagram.com/p/${videoInfo.id}/embed/" 
            title="Instagram post" 
            frameborder="0" 
            allow="autoplay" 
            allowfullscreen>
          </iframe>
        </div>
      `;

    default:
      return '';
  }
}

/**
 * Generate semua video embeds dari text
 */
function generateAllVideoEmbeds(text) {
  const videos = extractVideoInfo(text);
  return videos.map(v => generateVideoEmbed(v)).join('');
}


const currentWallet = localStorage.getItem("tof_wallet")

// =====================
// TOF LIVE CONFIG
// =====================

const TOF_ASSET_ID = 3558306283
const ALGONODE_URL = "https://mainnet-api.algonode.cloud"

// =====================
// GET WALLET TOF BALANCE
// =====================

async function getWalletTofBalance(wallet) {
  try {
    if (!wallet) return 0

    const res = await fetch(
      `${ALGONODE_URL}/v2/accounts/${wallet}`
    )

    if (!res.ok) return 0

    const account = await res.json()

    const asset = account.assets?.find(
      a => Number(a["asset-id"]) === TOF_ASSET_ID
    )

    return asset
      ? Number(asset.amount) / 1000000
      : 0

  } catch (err) {
    console.log("Wallet fetch gagal:", wallet)
    return 0
  }
}

// =====================
// GET USERNAME FROM URL
// =====================

const urlParams = new URLSearchParams(window.location.search)
const profileUsername = urlParams.get("u") // <--- Menggunakan u=username di URL

// Menyiapkan variabel penampung ID wallet internal agar tidak bocor di URL
let targetProfileId = null

// =====================
// RANK SYSTEM
// =====================


function generateProfileContext(profileData, recentPosts = []) {
  const effectiveXp = hitungEffectiveXpRank(profileData.xp || 0, profileData.saldo_tof || 0);
  const rank = getRank(effectiveXp);
  const lvl = getTofLevel(effectiveXp);
  
  // Ambil maksimal 5 postingan terakhir, gabungkan jadi histori
  const riwayatTeks = recentPosts.slice(0, 5).map((post, index) => {
    const tgl = new Date(post.created_at).toLocaleDateString("id-ID");
    return `[Karya ${index + 1} - ${tgl}]: "${post.deskripsi_proses}"`;
  }).join("\n");

  // Gabungkan menjadi satu paket ingatan untuk AI
  return `
KONTEKS PROFIL PETANI:
- Username: @${profileData.username}
- Level/Rank: Level ${lvl} (${rank})
- Total Asset: ${profileData.saldo_tof || 0} TOF / ${profileData.xp || 0} XP

REKAM JEJAK / KARYA TERAKHIR:
${riwayatTeks || "- Belum ada catatan karya sebelumnya di ladang."}
  `.trim();
}

// =====================
// LOAD PROFILE BALANCE
// =====================

async function refreshBalance(profileId) {
  const bal = await getWalletTofBalance(profileId)

  await supabaseClient
    .from("profiles")
    .update({
      saldo_tof: bal
    })
    .eq("id", profileId)

  return bal
}

// =====================
// LOAD PROFILE
// =====================

async function loadProfile() {

  let queryField = "username"
  let queryValue = profileUsername

  // 1. Ambil parameter id (alamat wallet) langsung dari URL browser jika ada
  const urlWalletId = urlParams.get("id")

  // 2. Jalankan logika penyaringan dinamis agar tautan lama (?id=) tetap terbuka mulus
  if (urlWalletId) {
    queryField = "id"
    queryValue = urlWalletId
  } 
  // 3. Jika parameter u maupun id kosong di URL, gunakan fallback ke dompet lokal yang sedang login
  else if (!profileUsername) {
    if (currentWallet) {
      queryField = "id"
      queryValue = currentWallet
    } else {
      if (urlParams.get("post")) {
        console.log("Membuka postingan spesifik dari beranda...");
        return; 
      }

      document.getElementById("profile").innerHTML = `
        <div class="card" style="text-align:center; color:#6f7f76;">
          🌿 Silakan sambungkan dompet Anda terlebih dahulu atau gunakan tautan profil petani yang valid.
        </div>
      `
      return
    }
  }

  // Cari data profil ke Supabase secara dinamis tanpa membocorkan data sensitif
  // Username dicari tanpa peka huruf besar/kecil (?u=budi tetap membuka @Budi); id/wallet tetap persis
  let profileQuery = supabaseClient.from("profiles").select("*")
  profileQuery = queryField === "username"
    ? profileQuery.ilike("username", String(queryValue).replace(/[\\%_]/g, '\\$&'))
    : profileQuery.eq(queryField, queryValue)

  const { data, error } = await profileQuery.limit(1).single()

  if (error || !data) {
    document.getElementById("profile").innerHTML = `
      <div class="card" style="text-align:center; color:#6f7f76;">
        Profil tidak ditemukan di ladang ToFarmer
      </div>
    `
    console.log(error)
    return
  }

  // Isi ID dompet internal ke memori RAM aplikasi (Aman, tersembunyi dari browser)
  targetProfileId = data.id

  // Jika pengunjung masuk lewat tautan lama (?id=J36...), langsung bersihkan URL-nya
  if (urlWalletId) {
    const cleanUrl = `${window.location.pathname}?u=${data.username}`
    window.history.replaceState({}, document.title, cleanUrl)
  }

  renderProfileData(data)
  document.title = `@${data.username} | Profil ToFarmer`
  renderWorkspace()
  loadUserPosts()

  setTimeout(() => {
    loadProfilIlmu();
  }, 800);
// --- TAMBAHKAN KODE INI SESUDAHNYA ---
// INISIALISASI KOMPONEN NOTIFIKASI & PESAN
setTimeout(() => {
  // Hanya jalankan jika profil yang dibuka adalah milik kita
  if (currentWallet && targetProfileId && currentWallet === targetProfileId) {
    inisialisasiKomponenNotif();
    inisialisasiKomponenPesan(); 
  }
}, 1000);
// ==========================================
 setTimeout(async () => {
    const responseBox = document.getElementById("ai-response");
    if (responseBox) {
      responseBox.innerText = "Teman Kebun sedang mengingat riwayat ladangmu...";
      
      // Ambil 5 data kontribusi terakhir dari Supabase untuk ingatan AI
      const { data: recentPosts } = await supabaseClient
        .from("contributions")
        .select("deskripsi_proses, created_at")
        .eq("user_id", targetProfileId)
        .eq("is_private", true)
        .order("created_at", { ascending: false })
        .limit(5);

      // Satukan data profil dan postingan terakhir menggunakan fungsi Langkah 1
      const konteksRAG = generateProfileContext(data, recentPosts);

      const sapaan = await panggilAiSaran("Evaluasi", { 
        teks: "User baru saja masuk ke halaman profil.", 
        trigger: `Kamu asisten petani jujur. Evaluasi progres berdasarkan data riwayat berikut:\n${konteksRAG}` 
      });
      
      typeWriterEffect(responseBox, `🤖 Teman Kebun: ${sapaan}`);
    }
  }, 1500); 
  try {
    const liveBalance = await getWalletTofBalance(targetProfileId)
    data.saldo_tof = liveBalance
    renderProfileData(data)

    await supabaseClient
      .from("profiles")
      .update({ saldo_tof: liveBalance })
      .eq("id", targetProfileId)

  } catch (err) {
    console.log("LIVE BALANCE ERROR:", err)
  }
checkUnreadNotifications();
}

loadProfile()

// =====================
// PROFILE RENDER
// =====================

function renderProfileData(data) {
  document.getElementById("profile").innerHTML = `
    <div class="card" style="text-align:center;">
      <img
        src="${data.avatar_url || 'https://www.tofarmer.xyz/aset/favicon.png'}"
        style="
          width:110px;
          height:110px;
          border-radius:50%;
          object-fit:cover;
          border:4px solid rgba(76,175,122,.18);
          box-shadow:0 8px 20px rgba(0,0,0,.08);
        "
      >

      <h2 style="margin-top:14px;color:#2f6f4e;">
        @${data.username}
      </h2>

      ${data.bio ? `<p style="margin:6px 0 0;font-size:13px;color:#4b5b52;line-height:1.5;">${escapeHtmlProfil(data.bio).replace(/\n/g, "<br>")}</p>` : ""}

      <div class="grid-stats">
        <div class="card" style="margin:0;padding:12px;">
          <div style="font-size:11px;color:#888;">XP</div>
          <div style="font-weight:700;">${data.xp || 0}</div>
        </div>
        <div class="card" style="margin:0;padding:12px;">
          <div style="font-size:11px;color:#888;">TOF</div>
          <div id="profileTof" style="color:#c9a227;font-weight:700;">
            ${data.saldo_tof || 0}
          </div>
        </div>
      </div>

      <div style="
        margin-top:14px;
        background:#eef7f1;
        border-radius:999px;
        padding:8px 14px;
        display:inline-block;
        color:#2f6f4e;
        font-size:12px;
        font-weight:600;
      ">
        ${getRank(hitungEffectiveXpRank(data.xp || 0, data.saldo_tof || 0))}
        • Level ${getTofLevel(hitungEffectiveXpRank(data.xp || 0, data.saldo_tof || 0))}
      </div>

      <div style="margin-top: 25px; text-align: left; border-top: 1px dashed #cbd5e1; padding-top: 15px;">
         <h3 style="font-size: 14px; color: #2f6f4e; margin-bottom: 10px;">🎓 Karya</h3>
         
         <div id="profil-ilmu-baku" style="margin-bottom: 15px;">
            <h4 style="font-size: 12px; color: #16a34a; margin-bottom: 5px;">📜 Ilmu Baku Sah</h4>
            <div class="area-baku-list">Memuat ilmu...</div>
         </div>

         <div id="profil-ilmu-pending">
            <h4 style="font-size: 12px; color: #f59e0b; margin-bottom: 5px;">⏳ Menunggu Persetujuan (Pending)</h4>
            <div class="area-pending-list">Memuat ilmu...</div>
         </div>
      </div>
    </div>
  `
}

// =====================
// WORKSPACE (UPDATED)
// =====================

function renderWorkspace() {
  const box = document.getElementById("profileWorkspace")

  if (currentWallet !== targetProfileId) {
    box.innerHTML = ""
    return
  }

  box.innerHTML = `
    <div class="card">
      <div class="workspace-actions">
        <button class="btn-glow" onclick="openQrisPopup()" style="padding:10px; font-size:11px; margin:0; background:linear-gradient(90deg, #4caf7a, #c9a227); border:none; border-radius:12px; color:white; cursor:pointer;">💰 Nabung Ladang</button>
        <a href="https://www.tofarmer.xyz/html/dashboard.html" class="btn-glow" style="text-decoration:none; padding:10px; font-size:11px; margin:0; background:linear-gradient(90deg, #4caf7a, #c9a227); border:none; border-radius:12px; color:white; text-align:center; display:flex; align-items:center; justify-content:center;">💡 Sumbang Ilmu</a>
      </div>

      <div style="font-weight:700;color:#2f6f4e;margin-bottom:5px;">🌿 Ruang Karya Saya</div>
      <textarea id="profilePostBox" placeholder="Apa ide, progres, atau eksperimen hari ini?" style="width:100%;min-height:100px;padding:14px;border-radius:16px;border:2px solid rgba(76,175,122,.12);resize:none;outline:none;"></textarea>
      <input type="file" id="profileImage" accept="image/*" style="width:100%; margin-top:10px; margin-bottom:10px; font-size:12px;" />
      <button class="btn-glow" onclick="sendProfilePost()">🌱 TANAM KARYA</button>
    </div>
  `
}

// ==========================================================================
// FUNGSI MEMUAT ILMU DAN VOTE KHUSUS HALAMAN PROFIL (FIXED NO LOADING)
// ==========================================================================

window.bukaDetailIlmuProfil = async function(idIlmu, tipeTabel) {
  try {
    const { data: item, error } = await supabaseClient
      .from(tipeTabel)
      .select("*")
      .eq("id", idIlmu)
      .single();

    if (error || !item) return alert("Gagal memuat detail ilmu.");

    const overlay = document.createElement('div');
    overlay.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.8); display:flex; align-items:center; justify-content:center; z-index:99999; padding: 20px;";
    
    const isPending = (tipeTabel === "ilmu_pending");

    overlay.innerHTML = `
        <div style="background:#1e293b; padding:2rem; border-radius:1rem; width:90%; max-width:500px; border:1px solid #374151; color:white; text-align:left; max-height: 90vh; display: flex; flex-direction: column;">
            <div style="text-align:center; font-size:0.7rem; color:#94a3b8; margin-bottom:0.5rem; text-transform:uppercase; letter-spacing:0.1em;">
                ToFarmer - ${isPending ? 'Menunggu Konsensus' : 'Ilmu Baku Sah'}
            </div>
            <h2 style="color:#16a34a; text-align:center; margin-bottom:1rem; font-size:18px;">${item.judul_aksi}</h2>
            <div style="flex: 1; overflow-y: auto; margin-bottom: 1rem; padding-right: 10px;">
                <p style="color:#cbd5e1; white-space:pre-line; line-height:1.6; font-size:13px;">${item.deskripsi_proses}</p>
            </div>
            <div style="text-align:center; display: flex; gap: 10px; justify-content: center;">
                ${isPending ? `<button id="profil-vote-btn" style="background:#f59e0b; border:none; padding:10px 20px; color:black; border-radius:8px; cursor:pointer; font-weight:bold; font-size:12px;">👍 Vote (${item.total_vote || 0})</button>` : ''}
                <button id="profil-close-popup" style="background:#374151; border:none; padding:10px 30px; color:white; border-radius:8px; cursor:pointer; font-size:12px;">Tutup</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(overlay);
    
    if (isPending) {
        document.getElementById('profil-vote-btn').onclick = () => aksiVoteDariProfil(item);
    }
    document.getElementById('profil-close-popup').onclick = () => document.body.removeChild(overlay);
  } catch(e) {
    console.error(e);
  }
}

async function loadProfilIlmu() {
  if (!targetProfileId) return;

  const wadahBaku = document.querySelector("#profil-ilmu-baku .area-baku-list");
  const wadahPending = document.querySelector("#profil-ilmu-pending .area-pending-list");

  const { data: dataBaku } = await supabaseClient
    .from("ilmu_baku")
    .select("*")
    .eq("user_id", targetProfileId);

  if (wadahBaku) {
    if (dataBaku && dataBaku.length > 0) {
      wadahBaku.innerHTML = dataBaku.map(item => `
        <button onclick="window.bukaDetailIlmuProfil('${item.id}', 'ilmu_baku')" style="width:100%; margin:4px 0; padding:10px; background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #16a34a; color:#334155; border-radius:8px; cursor:pointer; text-align:left; font-size:12px;">
          <strong>📜 ${item.judul_aksi}</strong>
        </button>
      `).join("");
    } else {
      wadahBaku.innerHTML = `<p style="font-size:11px; color:#94a3b8; font-style:italic; margin:0;">Belum ada ilmu yang disahkan.</p>`;
    }
  }

  const { data: dataPending } = await supabaseClient
    .from("ilmu_pending")
    .select("*")
    .eq("user_id", targetProfileId);

  if (wadahPending) {
    if (dataPending && dataPending.length > 0) {
      wadahPending.innerHTML = dataPending.map(item => `
        <button onclick="window.bukaDetailIlmuProfil('${item.id}', 'ilmu_pending')" style="width:100%; margin:4px 0; padding:10px; background:#f8fafc; border:1px solid #e2e8f0; border-left:4px solid #f59e0b; color:#334155; border-radius:8px; cursor:pointer; text-align:left; font-size:12px;">
          <strong>⏳ ${item.judul_aksi}</strong><br>
          <span style="font-size:10px; color:#f59e0b;">👍 ${item.total_vote || 0} Dukungan</span>
        </button>
      `).join("");
    } else {
      wadahPending.innerHTML = `<p style="font-size:11px; color:#94a3b8; font-style:italic; margin:0;">Tidak ada ilmu dalam antrean.</p>`;
    }
  }
}

async function aksiVoteDariProfil(item) {
    if (!currentWallet) {
        alert("Waduh, login/sambungkan dompet dulu ya untuk bisa memberikan dukungan!");
        return;
    }

    const { data: existingVote, error: voteError } = await supabaseClient
        .from('votes')
        .insert([{ ilmu_id: item.id, user_id: currentWallet }])
        .select();

    if (voteError) {
        alert("Wah, Kang sudah pernah memberikan dukungan untuk ilmu ini!");
        return;
    }

    const newVoteCount = (item.total_vote || 0) + 1;

    const { error: updateError } = await supabaseClient
        .from('ilmu_pending')
        .update({ total_vote: newVoteCount })
        .eq('id', item.id);

    if (updateError) {
        alert("Gagal mengupdate jumlah vote.");
        return;
    }

    if (newVoteCount >= 7) {
        const { error: insertError } = await supabaseClient
            .from('ilmu_baku')
            .insert([{
                user_id: item.user_id,
                judul_aksi: item.judul_aksi,
                deskripsi_proses: item.deskripsi_proses,
                total_vote: newVoteCount
            }]);

        if (!insertError) {
            await supabaseClient.from('ilmu_pending').delete().eq('id', item.id);
            alert("Mantap! Ilmu ini sudah lulus konsensus dan masuk Ilmu Baku!");
            location.reload();
        }
    } else {
        alert(`Dukungan berhasil! (Total: ${newVoteCount}/7)`);
        location.reload();
    }
}

// =========================================================================
// 🌿 FUNGSI UTAMA: SEND PROFILE POST (INTEGRASI DATABASE & AI TEMAN KEBUN)
// =========================================================================
// =========================================================================
// 🌿 FUNGSI UTAMA: SEND PROFILE POST (INTEGRASI DATABASE, AI & LOADING)
// =========================================================================
async function sendProfilePost() {
  let imageUrl = null;
  const input = document.getElementById("profilePostBox");
  const imageInput = document.getElementById("profileImage");
  const btnTanam = document.querySelector("button[onclick='sendProfilePost()']");

  if (!input) return;

  const text = input.value.trim();
  if (!text) {
    alert("Deskripsi karya tidak boleh kosong, Kang! ☕");
    return;
  }

  // [ANTI-DOBEL] Gembok global: tombol bisa saja tergambar ulang (render ulang halaman) sehingga
  // "disabled" saja tidak cukup. Klik ulang selagi proses menanam masih berjalan diabaikan.
  if (window.sedangMenanamKarya) return;
  window.sedangMenanamKarya = true;

  let teksTombolAsli = "🌱 TANAM KARYA";
  if (btnTanam) {
    teksTombolAsli = btnTanam.innerHTML;
    btnTanam.disabled = true;
    btnTanam.style.opacity = "0.7";
    btnTanam.innerHTML = "⏳ Sedang Menanam Karya ke Ladang...";
  }

  try {
    let pilarAksiFinal = 1;
    try {
      if (typeof classifyPilar === "function") {
        const pilar = await classifyPilar(text);
        if (pilar && typeof PILAR_MAP !== "undefined" && PILAR_MAP[pilar]) {
          pilarAksiFinal = PILAR_MAP[pilar];
        }
      }
    } catch (errPilar) {
      console.log("Fungsi pencarian pilar dilewati:", errPilar.message);
    }

    const file = imageInput?.files?.[0] || null;

    if (file instanceof File) {
  if (btnTanam) btnTanam.innerHTML = "📸 Mengompres gambar ke WebP...";

  // ✅ Kompres dulu sebelum upload
  // maxWidth: 800px, kualitas: 65%
  // Ganti angkanya kalau mau lebih kecil/besar
  const fileKompres = await kompresGambar(file, 800, 0.65);

  if (btnTanam) btnTanam.innerHTML = "☁️ Mengunggah ke server...";

  // Nama file pakai .webp agar konsisten
  const fileName = `${currentWallet}-${Date.now()}-${fileKompres.name}`;

  const { error: uploadError } = await supabaseClient.storage
    .from("post-images")
    .upload(fileName, fileKompres, { cacheControl: "86400", upsert: false });
  //                                          ↑ cache 24 jam karena WebP lebih stabil

  if (uploadError) throw uploadError;

  const { data } = supabaseClient.storage.from("post-images").getPublicUrl(fileName);
  if (!data?.publicUrl) throw new Error("Gagal mengambil public URL gambar.");
  imageUrl = data.publicUrl;
}

    if (btnTanam) btnTanam.innerHTML = "📝 Mencatat di Buku Ladang Supabase...";

    const xpBonus = 20;

    const { data: dataBaru, error } = await supabaseClient
      .from("contributions")
      .insert([{
        user_id: currentWallet,
        pilar_aksi: pilarAksiFinal,
        judul_aksi: imageUrl ? "Berbagi Karya Foto" : "Feed Post",
        deskripsi_proses: text,
        image_url: imageUrl,
        status_validasi: "PENDING",
        xp_reward: xpBonus,
        is_self_post: true,
        is_private: false
      }])
      .select();

    if (error) throw error;

    alert("Karya berhasil ditanam di ladang! 🌱🎨");

    try {
      const { data: dbProfile } = await supabaseClient
        .from("profiles").select("xp").eq("id", currentWallet).single();
      const currentXp = dbProfile?.xp || 0;
      await supabaseClient.from("profiles")
        .update({ xp: currentXp + xpBonus }).eq("id", currentWallet);
    } catch (xpErr) {
      console.log("Gagal sinkronisasi bonus XP:", xpErr);
    }

    try {
      const { data: semuaUser } = await supabaseClient.from("profiles").select("id");
      if (semuaUser && dataBaru?.[0]) {
        const daftarNotif = semuaUser
          .filter(u => u.id !== currentWallet)
          .map(u => ({
            user_id: u.id,
            sender_id: currentWallet,
            type: "mention",
            message: imageUrl
              ? "baru saja membagikan foto karya baru di profilnya! 🎨"
              : "baru saja membagikan catatan perkembangan baru di profilnya! 📝",
            related_id: dataBaru[0].id,
            is_read: false
          }));
        if (daftarNotif.length > 0) {
          await supabaseClient.from("notifications").insert(daftarNotif);
        }
      }
    } catch (errNotif) {
      console.log("Notifikasi massal dilewati:", errNotif.message);
    }

    input.value = "";
    if (imageInput) imageInput.value = "";
    await loadUserPosts();

    // --- AI TEMAN KEBUN (DENGAN MEMORI BARU) ---
    const responseBox = document.getElementById("ai-response");
    if (responseBox) {
      responseBox.innerText = "Teman Kebun sedang menganalisis karya barumu...";

      window.aiChatCounter = 0;
      window.lastAiContext = text;

      // Ambil profil terbaru
      const { data: latestProfile } = await supabaseClient
        .from("profiles").select("*").eq("id", currentWallet).single();

      // Ambil karya terakhir (kecuali yang baru saja ditanam)
      const { data: allPosts } = await supabaseClient
        .from("contributions")
        .select("deskripsi_proses, created_at")
        .eq("user_id", currentWallet)
        .order("created_at", { ascending: false });

      const riwayatLama = allPosts ? allPosts.slice(1) : [];

      // ✅ BARU: Bangun konteks lengkap (profil + karya + memori chat + knowledge base)
      const konteksLengkap = await window.AI_MEMORY.bangunKonteksLengkap(
        latestProfile,
        riwayatLama,
        text  // <-- dipakai untuk mencari knowledge base yang relevan
      );

      // ✅ BARU: Simpan pesan user ke Supabase
      await window.AI_MEMORY.simpan(currentWallet, "user", text);

      const komentarAI = await panggilAiSaran("Evaluasi", {
        teks: text,
        trigger: `Kamu asisten petani jujur, humoris, khas Indonesia. 
User baru saja menanam karya: "${text}".
Berikan evaluasi singkat dan solutif berdasarkan seluruh konteks berikut:

${konteksLengkap}`
      });

      // ✅ BARU: Simpan balasan AI ke Supabase
      await window.AI_MEMORY.simpan(currentWallet, "assistant", komentarAI);

      if (typeof typeWriterEffect === "function") {
        typeWriterEffect(responseBox, `🤖 Teman Kebun: ${komentarAI}`);
      } else {
        responseBox.innerText = `🤖 Teman Kebun: ${komentarAI}`;
      }

     
    }

  } catch (globalError) {
    console.error("Proses menanam gagal:", globalError);
    alert("Gagal menanam karya: " + globalError.message);
  } finally {
    window.sedangMenanamKarya = false; // [ANTI-DOBEL] lepas gembok
    if (btnTanam) {
      btnTanam.disabled = false;
      btnTanam.style.opacity = "1";
      btnTanam.innerHTML = teksTombolAsli;
    }
  }
}

// =====================
// USER POSTS — INFINITE SCROLL (5 PER BATCH)
// =====================
let userPostPage = 0;
const USER_POST_PAGE_SIZE = 5;
let userPostLoading = false;
let userPostAllLoaded = false;
// 🟢 SISIPAN: SAKLAR hitung angka sruput/cangkul.
// false = angka dinaikkan oleh kode ini (cara lama).
// true  = angka dinaikkan oleh trigger database 'trg_reactions_hitung' (ubah ke true SETELAH SQL trigger dijalankan).
const HITUNG_REAKSI_DI_DATABASE = true;

// 🟢 SISIPAN: SAKLAR jalur server untuk reaksi & edit postingan (lewat Edge Function tof-vault).
// false = langsung ke database dari browser (cara lama).
// true  = lewat tof-vault: pemilik postingan, batas 1 reaksi/akun, dan sesi login diperiksa di SERVER.
// Ubah ke true SETELAH tof-vault diperbarui (aksi post_react & post_edit) dan trigger reaksi aktif.
const PAKAI_SERVER_POSTING = true;

function ambilTokenSesiPost() {
  try {
    const s = JSON.parse(localStorage.getItem("tof_session") || "null");
    if (s && s.id === currentWallet && s.token && Number(s.exp) * 1000 > Date.now()) return s.token;
  } catch (e) {}
  return null;
}

function pesanPosting(res) {
  switch (res && res.error) {
    case "sesi_tidak_valid": return "Sesi login habis atau tidak sah. Keluar lalu login lagi ya 🌱";
    case "karya_sendiri": return "Tidak bisa reaction di karya sendiri 😄";
    case "sudah_bereaksi": return "Anda sudah memberikan apresiasi pada karya ini 🌱";
    case "bukan_pemilik": return "Postingan ini bukan milik Anda ❌";
    case "teks_tidak_valid": return "Teks kosong atau terlalu panjang (maks 5000 karakter) 🌱";
    case "not_found": return "Postingan tidak ditemukan 🌱";
    case "unknown_action": return "Server belum diperbarui (fungsi tof-vault perlu di-deploy ulang).";
    case "network": return "Koneksi bermasalah, coba lagi ya 🌱";
    default: return "Gagal: " + ((res && res.error) || "tidak diketahui");
  }
}

// 🟢 SISIPAN: simpan teks asli tiap postingan di memori, supaya tombol Edit tidak bergantung pada teks di dalam atribut HTML
const userPostTextMap = {};

function initUserPostScroll() {
  window.addEventListener("scroll", () => {
    if (userPostLoading || userPostAllLoaded) return;
    const nearBottom = window.innerHeight + window.scrollY >= document.body.offsetHeight - 200;
    if (nearBottom) loadMoreUserPosts();
  });
}

async function loadMoreUserPosts() {
  if (userPostLoading || userPostAllLoaded || !targetProfileId) return;
  userPostLoading = true;

  const box = document.getElementById("userPosts");
  let loadingEl = document.getElementById("userPostLoadingMore");
  if (loadingEl) loadingEl.style.display = "block";

  const from = userPostPage * USER_POST_PAGE_SIZE;
  const to = from + USER_POST_PAGE_SIZE - 1;

  const { data, error } = await supabaseClient
    .from("contributions")
    .select(`*, profiles(username)`)
    .eq("user_id", targetProfileId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (loadingEl) loadingEl.style.display = "none";

  if (error || !data || data.length === 0) {
    userPostAllLoaded = true;
    userPostLoading = false;
    if (box && userPostPage > 0) {
      const endMsg = document.createElement("div");
      endMsg.style.cssText = "text-align:center;padding:10px;font-size:11px;color:#aaa;";
      endMsg.innerText = "🌾 Semua karya sudah ditampilkan";
      box.appendChild(endMsg);
    } else if (box && userPostPage === 0) {
      box.innerHTML = `<div class="card" style="text-align:center;color:#888;">Belum ada karya 🌱</div>`;
    }
    return;
  }

  if (data.length < USER_POST_PAGE_SIZE) userPostAllLoaded = true;
  userPostPage++;

  // Meta tag sync hanya untuk batch pertama
  if (userPostPage === 1) {
    try {
      const postIdParam = urlParams.get("post");
      if (postIdParam) {
        const matchedPost = data.find(p => String(p.id) === String(postIdParam));
        if (matchedPost) {
          const petikTeks = matchedPost.deskripsi_proses ? matchedPost.deskripsi_proses.substring(0, 100) + "..." : "Intip progres kebun karya di ToFarmer.";
          const namaPetani = matchedPost.profiles?.username || "Petani";
          document.title = `Karya @${namaPetani} | ToFarmer`;
          const metaDesc = document.getElementById("postDesc");
          const ogTitle = document.getElementById("ogTitle");
          const ogDesc = document.getElementById("ogDesc");
          const ogImage = document.getElementById("ogImage");
          if (metaDesc) metaDesc.setAttribute("content", petikTeks);
          if (ogTitle) ogTitle.setAttribute("content", `🌿 Catatan Karya @${namaPetani}`);
          if (ogDesc) ogDesc.setAttribute("content", petikTeks);
          if (matchedPost.image_url && ogImage) ogImage.setAttribute("content", matchedPost.image_url);
        }
      }
    } catch (metaErr) { console.log("Gagal memperbarui Meta Tag di Profil:", metaErr); }
  }

  renderUserPostsBatch(data, box);
  userPostLoading = false;

  // Auto-scroll ke post target (hanya batch pertama)
  if (userPostPage === 1) {
    setTimeout(async () => {
      const postIdParam = urlParams.get("post");
      if (postIdParam) {
        const targetCard = document.getElementById(`post-card-${postIdParam}`);
        if (targetCard) {
          await toggleCommentBox(postIdParam);
          targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
          targetCard.style.transition = "all 0.5s ease";
          targetCard.style.boxShadow = "0 0 15px rgba(47, 111, 78, 0.35)";
          targetCard.style.borderColor = "#2f6f4e";
        }
      }
    }, 300);
  }
}

async function loadUserPosts() {
  const box = document.getElementById("userPosts");
  if (!targetProfileId || !box) return;

  box.innerHTML = "";
  userPostPage = 0;
  userPostLoading = false;
  userPostAllLoaded = false;

  const loadingMore = document.createElement("div");
  loadingMore.id = "userPostLoadingMore";
  loadingMore.style.cssText = "text-align:center;padding:10px;font-size:11px;color:#aaa;display:none;";
  loadingMore.innerText = "⏳ Memuat karya berikutnya...";
  box.appendChild(loadingMore);

  await loadMoreUserPosts();
  initUserPostScroll();
}

function initUserPostScroll() {
  window.addEventListener("scroll", () => {
    if (userPostLoading || userPostAllLoaded) return;
    const nearBottom = window.innerHeight + window.scrollY >= document.body.offsetHeight - 200;
    if (nearBottom) loadMoreUserPosts();
  });
}

async function loadMoreUserPosts() {
  if (userPostLoading || userPostAllLoaded || !targetProfileId) return;
  userPostLoading = true;

  const box = document.getElementById("userPosts");
  let loadingEl = document.getElementById("userPostLoadingMore");
  if (loadingEl) loadingEl.style.display = "block";

  const from = userPostPage * USER_POST_PAGE_SIZE;
  const to = from + USER_POST_PAGE_SIZE - 1;

  const { data, error } = await supabaseClient
    .from("contributions")
    .select(`*, profiles(username)`)
    .eq("user_id", targetProfileId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (loadingEl) loadingEl.style.display = "none";

  if (error || !data || data.length === 0) {
    userPostAllLoaded = true;
    userPostLoading = false;
    if (box && userPostPage > 0) {
      const endMsg = document.createElement("div");
      endMsg.style.cssText = "text-align:center;padding:10px;font-size:11px;color:#aaa;";
      endMsg.innerText = "🌾 Semua karya sudah ditampilkan";
      box.appendChild(endMsg);
    } else if (box && userPostPage === 0) {
      box.innerHTML = `<div class="card" style="text-align:center;color:#888;">Belum ada karya 🌱</div>`;
    }
    return;
  }

  if (data.length < USER_POST_PAGE_SIZE) userPostAllLoaded = true;
  userPostPage++;

  // Meta tag sync hanya untuk batch pertama
  if (userPostPage === 1) {
    try {
      const postIdParam = urlParams.get("post");
      if (postIdParam) {
        const matchedPost = data.find(p => String(p.id) === String(postIdParam));
        if (matchedPost) {
          const petikTeks = matchedPost.deskripsi_proses ? matchedPost.deskripsi_proses.substring(0, 100) + "..." : "Intip progres kebun karya di ToFarmer.";
          const namaPetani = matchedPost.profiles?.username || "Petani";
          document.title = `Karya @${namaPetani} | ToFarmer`;
          const metaDesc = document.getElementById("postDesc");
          const ogTitle = document.getElementById("ogTitle");
          const ogDesc = document.getElementById("ogDesc");
          const ogImage = document.getElementById("ogImage");
          if (metaDesc) metaDesc.setAttribute("content", petikTeks);
          if (ogTitle) ogTitle.setAttribute("content", `🌿 Catatan Karya @${namaPetani}`);
          if (ogDesc) ogDesc.setAttribute("content", petikTeks);
          if (matchedPost.image_url && ogImage) ogImage.setAttribute("content", matchedPost.image_url);
        }
      }
    } catch (metaErr) { console.log("Gagal memperbarui Meta Tag di Profil:", metaErr); }
  }

  renderUserPostsBatch(data, box);
  userPostLoading = false;

  // Auto-scroll ke post target (hanya batch pertama)
  if (userPostPage === 1) {
    setTimeout(async () => {
      const postIdParam = urlParams.get("post");
      if (postIdParam) {
        const targetCard = document.getElementById(`post-card-${postIdParam}`);
        if (targetCard) {
          await toggleCommentBox(postIdParam);
          targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
          targetCard.style.transition = "all 0.5s ease";
          targetCard.style.boxShadow = "0 0 15px rgba(47, 111, 78, 0.35)";
          targetCard.style.borderColor = "#2f6f4e";
        }
      }
    }, 300);
  }
}

async function loadUserPosts() {
  const box = document.getElementById("userPosts");
  if (!targetProfileId || !box) return;

  box.innerHTML = "";
  userPostPage = 0;
  userPostLoading = false;
  userPostAllLoaded = false;

  const loadingMore = document.createElement("div");
  loadingMore.id = "userPostLoadingMore";
  loadingMore.style.cssText = "text-align:center;padding:10px;font-size:11px;color:#aaa;display:none;";
  loadingMore.innerText = "⏳ Memuat karya berikutnya...";
  box.appendChild(loadingMore);

  await loadMoreUserPosts();
  initUserPostScroll();
}

function renderUserPostsBatch(data, box) {
  const loadingMore = document.getElementById("userPostLoadingMore");

  data.forEach(post => {
    const date = new Date(post.created_at).toLocaleString("id-ID", {
      day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
    });
    const safeText = (post.deskripsi_proses || "").replace(/`/g, "\\`").replace(/\$/g, "\\$");
    const currentUsername = profileUsername || "Petani";
    const isMyPost = currentWallet === targetProfileId;
    const videoEmbeds = generateAllVideoEmbeds(post.deskripsi_proses || "");
    userPostTextMap[post.id] = post.deskripsi_proses || ""; // 🟢 SISIPAN

    const div = document.createElement("div");
    div.id = `post-card-${post.id}`;
    div.className = "card";
    div.style.marginBottom = "14px";
    div.dataset.userId = post.user_id;

    div.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; width:100%; margin-bottom:6px;">
        <div style="font-size:11px;color:#6f7f76;">🌿 ${date}</div>
        ${isMyPost ? `
        <div class="post-menu-container" style="position: relative; display: inline-block;">
          <button class="btn-dot-menu" onclick="toggleDotMenu('${post.id}')" style="background:none; border:none; color:#65676b; font-size:16px; cursor:pointer; padding:2px 6px;">•••</button>
          <div class="dot-dropdown" id="dropdown-${post.id}" style="display:none; position:absolute; right:0; top:20px; background:white; box-shadow:0 2px 12px rgba(0,0,0,0.15); border-radius:8px; z-index:100; min-width:160px; border:1px solid #e4e6eb; padding:4px 0;">
            <button onclick="aksiEditPostingan('${post.id}', userPostTextMap['${post.id}'])" style="width:100%; text-align:left; background:none; border:none; padding:8px 12px; font-size:12px; color:#050505; cursor:pointer;">✏️ Edit Postingan</button>
            <button onclick="aksiKembalikanKeBeranda('${post.id}')" style="width:100%; text-align:left; background:none; border:none; padding:8px 12px; font-size:12px; color:#050505; cursor:pointer;">🌍 Tampilkan di Beranda</button>
          </div>
        </div>
        ` : ''}
      </div>
      <div style="font-size:13px;line-height:1.7;margin-bottom:10px;">${convertMentions(post.deskripsi_proses || "")}</div>
      ${videoEmbeds ? `<div style="margin:12px 0;">${videoEmbeds}</div>` : ""}
      ${post.image_url ? `
        <div style="width:100%;display:flex;justify-content:center;margin-bottom:12px;">
          <img src="${post.image_url}" style="max-width:100%;max-height:420px;width:auto;height:auto;object-fit:contain;border-radius:16px;border:1px solid rgba(0,0,0,.06);box-shadow:0 4px 12px rgba(0,0,0,.08);" />
        </div>
      ` : ""}
      <div style="display:flex;gap:14px;font-size:12px;color:#666;margin-bottom:10px;">
        <span onclick="reactPost('${post.id}','sruput')" style="cursor:pointer;">☕ ${post.sruput_count || 0} Sruput</span>
        <span onclick="reactPost('${post.id}','cangkul')" style="cursor:pointer;">⛏️ ${post.cangkul_count || 0} Cangkul</span>
        <span onclick="sharePost('${post.id}', '${currentUsername}', '${encodeURIComponent(safeText)}')" style="cursor:pointer;">📢 Bagikan</span>
      </div>
      <div style="margin-top:10px;margin-bottom:10px;font-size:12px;">
        <span id="comment-count-${post.id}" onclick="toggleCommentBox('${post.id}')" style="cursor:pointer;color:#2f6f4e;font-weight:600;user-select:none;">💬 Memuat jumlah komentar...</span>
      </div>
      <div id="commentWrapper-${post.id}" style="display:none;border-top:1px dashed #ddd;padding-top:10px;margin-top:5px;">
        <div id="commentBox-${post.id}" style="font-size:12px;color:#444;margin-bottom:12px;display:flex;flex-direction:column;gap:8px;"></div>
        <div style="display:flex;gap:6px;">
          <input id="cmt-${post.id}" placeholder="Tulis komentar..." style="flex:1;padding:8px;border-radius:10px;border:1px solid #ddd;font-size:12px;box-sizing:border-box;" />
          <button type="button" class="btn-glow" onclick="sendComment('${post.id}')" style="margin:0;padding:8px 14px;font-size:12px;width:auto;">Kirim</button>
        </div>
      </div>
    `;

    if (loadingMore && loadingMore.parentNode === box) {
      box.insertBefore(div, loadingMore);
    } else {
      box.appendChild(div);
    }

    updateCommentCount(post.id);
  });
}

// =====================
// REACTION
// =====================

let reacting = false; 

async function reactPost(postId, type) {
  if (!currentWallet) {
    alert("🌿 Sambungkan dompet dulu untuk apresiasi karya ini!");
    return;
  }

  if (reacting) return;
  reacting = true; 

  try {
    // 🟢 SISIPAN: jalur server (tof-vault) — pemilik karya & duplikat reaksi diperiksa di server
    if (PAKAI_SERVER_POSTING) {
      const resSrv = await panggilVaultProfil("post_react", { profile_id: currentWallet, token: ambilTokenSesiPost(), post_id: postId, type });
      if (!resSrv.ok) { alert(pesanPosting(resSrv)); return; }
      const kartuSrv = document.getElementById(`post-card-${postId}`);
      const ySrv = kartuSrv ? kartuSrv.getBoundingClientRect().top + window.scrollY : 0;
      await loadUserPosts();
      if (ySrv) window.scrollTo({ top: ySrv - 40, behavior: "auto" });
      return; // finally tetap membuka gembok
    }
    // 🟢 AKHIR SISIPAN

    const { data: post, error: fetchErr } = await supabaseClient
      .from("contributions")
      .select("*")
      .eq("id", postId)
      .single();

    if (fetchErr || !post) return;

    if (post.user_id === currentWallet) {
      alert("Tidak bisa reaction di karya sendiri 😄");
      reacting = false;
      return;
    }

    const { data: existing } = await supabaseClient
      .from("reactions")
      .select("*")
      .eq("post_id", postId)
      .eq("user_id", currentWallet)
      .limit(1); // 🟢 PERBAIKAN: maybeSingle() error kalau sudah ada >1 baris, sehingga dianggap "belum pernah"

    if (existing && existing.length > 0) {
      alert("Anda sudah memberikan apresiasi pada karya ini 🌱");
      reacting = false;
      return;
    }

    const { error: insertErr } = await supabaseClient
      .from("reactions")
      .insert([{ post_id: postId, user_id: currentWallet, type }]);

    if (insertErr) {
      console.log("Gagal, data sudah ada di database.");
      reacting = false;
      return;
    }

    if (!HITUNG_REAKSI_DI_DATABASE) // 🟢 SISIPAN: dilewati bila trigger database yang menghitung
    await supabaseClient
      .from("contributions")
      .update({
        [type === "sruput" ? "sruput_count" : "cangkul_count"]:
          (post[type === "sruput" ? "sruput_count" : "cangkul_count"] || 0) + 1
      })
      .eq("id", postId);

    const targetCard = document.getElementById(`post-card-${postId}`);
    const koordinatY = targetCard ? targetCard.getBoundingClientRect().top + window.scrollY : 0;

    await loadUserPosts();

    if (koordinatY) {
      window.scrollTo({
        top: koordinatY - 40, 
        behavior: "auto"      
      });
    }

  } catch (err) {
    console.error("Terjadi kesalahan:", err);
  } finally {
    reacting = false;
  }
}

// =====================
// COMMENTS
// =====================

async function sendCommentAsli(postId) {
  const input = document.getElementById("cmt-" + postId)
  const text = input.value.trim()

  if (!currentWallet) {
    alert("🌿 Sambungkan dompet dulu untuk ikut berdiskusi!");
    return
  }

  if (!text) return

  await supabaseClient.from("comments").insert([{
    post_id: postId,
    user_id: currentWallet,
    comment: text
  }])

  const targetCard = document.getElementById(`post-card-${postId}`);
  const koordinatY = targetCard ? targetCard.getBoundingClientRect().top + window.scrollY : 0;

  input.value = ""
  
  await loadComments(postId)
  await updateCommentCount(postId)

  if (koordinatY) {
    window.scrollTo({
      top: koordinatY - 40,
      behavior: "auto"
    });
  }
}

// [ANTI-DOBEL] Gembok kirim komentar per postingan (fungsi asli: sendCommentAsli di atas).
const komentarSedangDikirim = new Set();

async function sendComment(postId) {
  if (komentarSedangDikirim.has(postId)) return;
  komentarSedangDikirim.add(postId);

  const tombol = document.querySelector(`button[onclick="sendComment('${postId}')"]`);
  if (tombol) tombol.disabled = true;

  try {
    await sendCommentAsli(postId);
  } finally {
    komentarSedangDikirim.delete(postId);
    if (tombol) tombol.disabled = false;
  }
}

async function loadComments(postId) {
  const { data: comments, error } = await supabaseClient
    .from("comments")
    .select("*")
    .eq("post_id", Number(postId))
    .order("created_at", { ascending: false });

  const box = document.getElementById("commentBox-" + postId);

  if (!box || error) {
    console.error("Gagal memuat komentar:", error);
    return;
  }

  if (!comments || comments.length === 0) {
    box.innerHTML = "<p style='font-size:11px; color:#999; font-style:italic;'>Belum ada komentar</p>";
    return;
  }

  const userIds = [...new Set(comments.map(c => c.user_id))];

  const { data: profiles } = await supabaseClient
    .from("profiles")
    .select("id, username, avatar_url")
    .in("id", userIds);

  const profileMap = Object.fromEntries(
    (profiles || []).map(p => [p.id, p])
  );

  const merged = comments.map(c => ({
    ...c,
    profiles: profileMap[c.user_id] || null
  }));

  box.innerHTML = merged.map(c => {
    const user = c.profiles?.username || "Pengunjung";
    const avatar = c.profiles?.avatar_url || "https://www.tofarmer.xyz/images/logo-tofarmer.png";

    const time = new Date(c.created_at).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    });

    // Perubahan ada di bagian onclick di bawah ini, Kang!
    return `
      <div style="display: flex; gap: 10px; padding: 10px 0; border-bottom: 1px solid #eee;">
        <img 
          src="${avatar}" 
          onclick="window.location.href='?u=${user}'"
          style="width: 38px; height: 38px; border-radius: 50%; object-fit: cover; flex-shrink: 0; cursor: pointer;" 
        />
        <div style="flex: 1;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 3px;">
            <div 
              onclick="window.location.href='?u=${user}'"
              style="font-weight: 700; font-size: 13px; color: #2f6f4e; cursor: pointer;"
              onmouseover="this.style.textDecoration='underline'"
              onmouseout="this.style.textDecoration='none'"
            >
              @${user}
            </div>
            <div style="font-size: 11px; color: #999;">${time}</div>
          </div>
          <div style="font-size: 13px; color: #222; line-height: 1.4;">
            ${convertMentions(c.comment || "")}
          </div>
        </div>
      </div>
    `;
  }).join("");
}

async function updateCommentCount(postId) {
  const { count, error } = await supabaseClient
    .from("comments")
    .select("*", { count: "exact", head: true })
    .eq("post_id", postId)

  const countEl = document.getElementById(`comment-count-${postId}`)
  if (countEl && !error) {
    countEl.innerText = `💬 ${count || 0} Komentar`;
  }
}

async function toggleCommentBox(postId) {
  const wrapper = document.getElementById(`commentWrapper-${postId}`)
  if (!wrapper) return

  if (wrapper.style.display === "none") {
    await loadComments(postId)
    wrapper.style.display = "block"
  } else {
    wrapper.style.display = "none"
  }
}

// =====================
// REALTIME SYNC
// =====================

setInterval(async () => {
  if (!targetProfileId) return
  const liveBalance = await getWalletTofBalance(targetProfileId)
  const tofEl = document.querySelector("#profileTof")
  if (tofEl) tofEl.innerText = liveBalance
}, 10000)

// =====================
// QRIS POPUP (FIXED IMG TAG ONLY)
// =====================

function openQrisPopup() {
  // Nabung kini lewat Dompet (QRIS dikelola pengurus, tagihan dengan kode unik, TOF dikirim otomatis).
  // Kode popup lama di bawah dibiarkan utuh namun tidak lagi dijalankan.
  window.location.href = "html/dompet.html?nabung=1"
  return

  const modal = document.createElement("div")
  modal.innerHTML = `
  <div style="position:fixed;inset:0;background:rgba(0,0,0,.6);display:flex;justify-content:center;align-items:center;z-index:99999;">
    <div style="background:white;padding:20px;border-radius:16px;width:300px;text-align:center;">
      <div style="font-size:20px;font-weight:700;">💰 QRIS Nabung</div>

      <img id="qrisImage" 
      src="https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEj1GZ5Yj2ap3EK89tCn3WARaMg3tpFimb5PJBCgba4tiyldTScOozTShs-C0w-lTrtYu-RfsyP7Ci2736t02jVayLvmTclX-KfBy0RTmeCaulJtc3wVQTzfz8l62Fnv8ORGW3lUQB_Gc82V_2syjt7eIb4Q7Cg5yvCxYwDL9Or0_FDKr7ixRyDP8pkeriU/s320/WhatsApp%20Image%202026-05-23%20at%2002.36.28.jpeg"
      style="width:250px;margin:15px 0;border-radius:10px;" />

      <p style="font-size:12px;color:#666;">
      Transfer manual lalu klik konfirmasi
      </p>

      <button class="btn-glow" onclick="downloadQRIS()">
📥 Download QRIS
</button>

<button class="btn-glow" onclick="submitQrisPayment()">
✅ Saya Sudah Transfer
</button>

      <button class="btn-glow" onclick="this.parentElement.parentElement.remove()">
      ❌ Tutup
      </button>

    </div>
  </div>
  `
  document.body.appendChild(modal)
}

// =====================
// PAYMENT
// =====================

async function submitQrisPayment() {
  const xpReward = 50

  await supabaseClient.from("payments").insert([{
    user_id: currentWallet,
    amount: 0,
    method: "qris",
    status: "pending",
    xp_reward: xpReward
  }])

  alert("🌿 Konfirmasi admin lewat WA ya...")
}

async function approvePayment(paymentId, userId, xp) {
  await supabaseClient.from("payments").update({ status: "confirmed" }).eq("id", paymentId)

  const { data: profile } = await supabaseClient
    .from("profiles")
    .select("xp")
    .eq("id", userId)
    .single()

  await supabaseClient.from("profiles").update({
    xp: (profile.xp || 0) + xp
  }).eq("id", userId)
}

let typewriterTimeout = null; 

function typeWriterEffect(element, text, speed = 20) {
    if (typewriterTimeout) clearTimeout(typewriterTimeout);
    
    element.innerHTML = ""; 
    let i = 0;
    
    function type() {
        if (i < text.length) {
            element.innerHTML += text.charAt(i);
            i++;
            typewriterTimeout = setTimeout(type, speed);
        }
    }
    type();
}

function sharePost(postId, username, text) {
  const shareUrl = `${window.location.origin}${window.location.pathname}?u=${username}&post=${postId}`;

  navigator.clipboard.writeText(shareUrl).then(() => {
    alert(`📢 Tautan karya @${username} berhasil disalin! Siap dibagikan ke komunitas 🌱\n\nLink: ${shareUrl}`);
  }).catch((err) => {
    console.error("Gagal menyalin tautan:", err);
    alert(`Salin tautan ini secara manual:\n${shareUrl}`);
  });
}

setTimeout(async () => {
  const postIdParam = urlParams.get("post");
  if (postIdParam) {
    const targetCard = document.getElementById(`post-card-${postIdParam}`);
    if (targetCard) {
      if (typeof toggleKomentarBox === "function") {
        await toggleKomentarBox(postIdParam);
      }
      
      targetCard.scrollIntoView({ behavior: "smooth", block: "center" });
      
      targetCard.style.transition = "all 0.5s ease";
      targetCard.style.boxShadow = "0 0 15px rgba(47, 111, 78, 0.35)";
      targetCard.style.borderColor = "#2f6f4e";
    }
  }
}, 500); 

function toggleDotMenu(postId) {
  const dropdown = document.getElementById(`dropdown-${postId}`);
  if (!dropdown) return;
  
  document.querySelectorAll('.dot-dropdown').forEach(el => {
    if (el.id !== `dropdown-${postId}`) el.style.display = 'none';
  });

  dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
}

window.addEventListener('click', function(e) {
  if (!e.target.matches('.btn-dot-menu')) {
    document.querySelectorAll('.dot-dropdown').forEach(el => el.style.display = 'none');
  }
});

// 🟢 SISIPAN: KOTAK EDIT MULTI-BARIS (pengganti prompt() satu baris)
// Mengembalikan teks baru, atau null jika dibatalkan.
function bukaEditorPostingan(teksLama, judul) {
  return new Promise((resolve) => {
    const lama = document.getElementById("tof-edit-modal");
    if (lama) lama.remove();

    const overlay = document.createElement("div");
    overlay.id = "tof-edit-modal";
    overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;";

    overlay.innerHTML = `
      <div style="background:#fff;border-radius:16px;width:100%;max-width:520px;max-height:90vh;display:flex;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.25);overflow:hidden;">
        <div style="padding:14px 16px;border-bottom:1px solid #e4e6eb;font-weight:700;font-size:14px;color:#2f6f4e;">${judul || "✏️ Edit Postingan"}</div>
        <div style="padding:14px 16px;flex:1;overflow:auto;">
          <textarea id="tof-edit-textarea" rows="10" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #ddd;border-radius:10px;font-size:13px;line-height:1.6;font-family:inherit;resize:vertical;min-height:160px;max-height:55vh;"></textarea>
          <div style="font-size:11px;color:#9aa5a0;margin-top:6px;">Enter = baris baru · Ctrl+Enter = simpan · Esc = batal</div>
        </div>
        <div style="padding:12px 16px;border-top:1px solid #e4e6eb;display:flex;gap:8px;justify-content:flex-end;">
          <button type="button" id="tof-edit-batal" style="padding:8px 16px;border-radius:10px;border:1px solid #ddd;background:#fff;color:#444;font-size:13px;cursor:pointer;">Batal</button>
          <button type="button" id="tof-edit-simpan" style="padding:8px 18px;border-radius:10px;border:none;background:#2f6f4e;color:#fff;font-size:13px;font-weight:600;cursor:pointer;">Simpan</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);

    const ta = overlay.querySelector("#tof-edit-textarea");
    ta.value = teksLama || ""; // lewat .value agar tanda kutip/HTML di teks aman
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);

    let selesai = false;
    const tutup = (hasil) => {
      if (selesai) return;
      selesai = true;
      document.removeEventListener("keydown", onKey, true);
      overlay.remove();
      resolve(hasil);
    };
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); tutup(null); }
      else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); tutup(ta.value); }
    };
    document.addEventListener("keydown", onKey, true);

    overlay.querySelector("#tof-edit-batal").onclick = () => tutup(null);
    overlay.querySelector("#tof-edit-simpan").onclick = () => tutup(ta.value);
    // klik area gelap sengaja TIDAK menutup, agar teks yang sedang diketik tidak hilang tak sengaja
  });
}
// 🟢 AKHIR SISIPAN

async function aksiEditPostingan(postId, teksLama) {
  // const teksBaru = prompt("Edit catatan karya Anda:", teksLama); // (lama, satu baris)
  const teksBaru = await bukaEditorPostingan(teksLama, "✏️ Edit catatan karya Anda"); // 🟢 SISIPAN: multi-baris
  if (teksBaru === null) return; 
  if (!teksBaru.trim()) return alert("Catatan tidak boleh kosong 🌱");

  // 🟢 SISIPAN: jalur server (tof-vault) — kepemilikan postingan diperiksa di server
  if (PAKAI_SERVER_POSTING) {
    const resSrv = await panggilVaultProfil("post_edit", { profile_id: currentWallet, token: ambilTokenSesiPost(), post_id: postId, teks: teksBaru });
    if (!resSrv.ok) return alert(pesanPosting(resSrv));
    alert("Postingan berhasil diperbarui! 🌿");
    if (typeof loadUserPosts === "function") loadUserPosts();
    return;
  }
  // 🟢 AKHIR SISIPAN

  const { data: hasilEdit, error } = await supabaseClient
    .from("contributions")
    .update({ deskripsi_proses: teksBaru.trim() })
    .eq("id", postId)
    .eq("user_id", currentWallet)
    .select(); // 🟢 SISIPAN: minta baris hasil update supaya bisa dicek benar-benar berubah

  if (error) {
    alert("Gagal memperbarui postingan: " + error.message);
  } else if (!hasilEdit || hasilEdit.length === 0) {
    // 🟢 SISIPAN: update "sukses" tapi 0 baris berubah (biasanya diblokir kebijakan RLS Supabase)
    alert("Postingan tidak berubah. Periksa izin UPDATE (RLS) tabel contributions di Supabase 🌱");
  } else {
    alert("Postingan berhasil diperbarui! 🌿");
    if (typeof loadUserPosts === "function") loadUserPosts(); 
  }
}

async function aksiKembalikanKeBeranda(postId) {
  const yakin = confirm("Tampilkan kembali postingan ini ke lini masa Beranda Umum? 🌍");
  if (!yakin) return;

  const { error } = await supabaseClient
    .from("contributions")
    .update({ is_private: false }) 
    .eq("id", postId);

  if (error) {
    alert("Gagal memproses: " + error.message);
  } else {
    alert("Postingan dipublikasikan kembali ke Beranda Umum! 🚀");
    if (typeof loadUserPosts === "function") loadUserPosts(); 
  }
}

function convertMentions(text) {
  if (!text) return "";

  // 1. Pola Regex cerdas untuk menangkap segala jenis bentuk link (http, https, www, maupun ekstensi langsung)
  const linkPattern = /(\b(https?|ftp|file):\/\/[-A-Z0-9+&@#\/%?=~_|!:,.;]*[-A-Z0-9+&@#\/%=~_|])|(\bwww\.[-A-Z0-9+&@#\/%=~_|!:,.;]*[-A-Z0-9+&@#\/%=~_|])|(\b[A-Z0-9._%+-]+\.(com|org|id|net|xyz|app|online|tech)\b([-A-Z0-9+&@#\/%?=~_|!:,.;]*[-A-Z0-9+&@#\/%=~_|])?)/ig;

  let result = text.replace(linkPattern, function(url) {
    let href = url;
    
    // Skenario antisipasi tanda baca di akhir kalimat agar tidak ikut kecatut ke dalam link
    let akhirTandaBaca = "";
    if (/[.,;:!?]$/.test(url)) {
      akhirTandaBaca = url.slice(-1);
      url = url.slice(0, -1);
      href = url;
    }

    // Jika user menulis tanpa http/https (misal cuma www.xxx atau langsung xxx.com), 
    // kita wajib tambahkan 'https://' di href-nya agar browser tidak mengira itu link internal halaman web ToFarmer
    if (!/^https?:\/\//i.test(href)) {
      href = "https://" + href;
    }

    return `<a href="${href}" target="_blank" style="color: #2f6f4e; font-weight: 600; text-decoration: none; border-bottom: 1px dashed #4caf7a;" onmouseover="this.style.color='#b5942b'" onmouseout="this.style.color='#2f6f4e'">${url}</a>${akhirTandaBaca}`;
  });

  // 2. Pertahankan fitur deteksi @mention bawaan Anda
  result = result.replace(/@([a-zA-Z0-9_]+)/g, `<span class="tof-mention" onclick="goToUsername('$1')" style="color:#6ea84f;font-weight:700;cursor:pointer;">@$1</span>`);

  // 3. Pertahankan fitur ganti baris enter bawaan Anda
  result = result.replace(/\n/g, "<br>");

  return result;
}

// ==========================================
// 🔔 SISTEM NOTIFIKASI OTOMATIS (FRONTEND TOF)
// ==========================================

function inisialisasiKomponenNotif() {
  if (!currentWallet) return; 
if (currentWallet !== targetProfileId) return;

  const wrapperLama = document.getElementById("tof-notif-wrapper");
  if (wrapperLama) wrapperLama.remove();
 

  const styleNotif = document.createElement("style");
  styleNotif.id = "tof-notif-style";
  styleNotif.innerHTML = `
    #tof-notif-wrapper {
      position: absolute !important;
      top: 15px !important;
      left: 60px !important;
      z-index: 999999999 !important;
      font-family: sans-serif !important;
      display: block !important;
      visibility: visible !important;
    }
    #box-notif-tof {
      display: none;
      position: absolute !important;
      top: 55px !important;
      width: 300px !important;
      max-height: 380px !important;
      background: white !important;
      border: 2px solid #2f6f4e !important;
      border-radius: 8px !important;
      box-shadow: 0 10px 25px rgba(0,0,0,0.3) !important;
      overflow-y: auto !important;
    }
    @media (max-width: 768px) {
      #tof-notif-wrapper {
        position: absolute !important;
        top: 85px !important;    
        right: 60% !important;   
        transform: translateX(50%) !important; 
      }
      #box-notif-tof {
        right: auto !important;
        left: 50% !important;    
        transform: translateX(-50%) !important;
        width: 280px !important;
        max-height: 320px !important;
      }
    }
  `;
  
  const styleLama = document.getElementById("tof-notif-style");
  if (styleLama) styleLama.remove();
  document.head.appendChild(styleNotif);

  const notifWrapper = document.createElement("div");
  notifWrapper.id = "tof-notif-wrapper";

  notifWrapper.innerHTML = `
    <button id="btn-lonceng-tof" style="background: #2f6f4e; color: white; border: 2px solid white; width: 46px; height: 46px; border-radius: 50%; cursor: pointer; box-shadow: 0 4px 15px rgba(0,0,0,0.4); position: relative; display: flex; align-items: center; justify-content: center; font-size: 20px; outline: none; -webkit-tap-highlight-color: transparent;">
      🔔
      <span id="badge-notif-tof" style="display: none; position: absolute; top: -4px; right: -4px; background: #dc2626; color: white; font-size: 10px; font-weight: bold; padding: 2px 5px; border-radius: 10px; border: 1px solid white;">0</span>
    </button>

    <div id="box-notif-tof">
      <div style="padding: 10px; background: #f4fbf7; border-bottom: 1px solid #e2ece7; font-weight: bold; color: #2f6f4e; display: flex; justify-content: space-between; align-items: center;">
        <span style="font-size:12px;">Pemberitahuan Ladang</span>
        <button id="btn-tandai-baca" style="background:none; border:none; color:#6ea84f; font-size:11px; cursor:pointer; font-weight:600;">Tandai Dibaca</button>
      </div>
      <div id="list-notif-tof" style="font-size: 13px; background: white;">
        <div style="padding: 20px; text-align: center; color: #999;">Memuat pemberitahuan...</div>
      </div>
    </div>
  `;

  if (document.body.firstChild) {
    document.body.insertBefore(notifWrapper, document.body.firstChild);
  } else {
    document.body.appendChild(notifWrapper);
  }

  const btnLonceng = document.getElementById("btn-lonceng-tof");
  const boxNotif = document.getElementById("box-notif-tof");
  
  btnLonceng.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (boxNotif.style.display === "none" || boxNotif.style.display === "") {
      boxNotif.style.display = "block";
      loadNotifikasiUser(); 
    } else {
      boxNotif.style.display = "none";
    }
  });

  document.addEventListener("click", (e) => {
    if (!notifWrapper.contains(e.target)) {
      boxNotif.style.display = "none";
    }
  });

  document.getElementById("btn-tandai-baca").addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    tandaiSemuaNotifDibaca();
  });
}

// =========================================================================
// 🔔 FUNGSI: TANDAI SATU NOTIFIKASI DIBACA (Auto saat diklik)
// =========================================================================
async function markNotificationAsRead(notifId) {
  if (!currentWallet || !notifId) return;

  try {
    await supabaseClient
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notifId);
    
    // Update badge count
    await checkUnreadNotifications();
    
    console.log(`✅ Notifikasi ${notifId} ditandai dibaca`);
  } catch (err) {
    console.error("Error mark notification as read:", err);
  }
}

// =========================================================================
// 🔔 FUNGSI: TANDAI SEMUA NOTIFIKASI DIBACA
// =========================================================================
async function tandaiSemuaNotifDibaca() {
  if (!currentWallet) {
    alert("Login dulu untuk tandai notifikasi! 🌱");
    return;
  }

  try {
    // Update semua notifikasi user menjadi is_read = true
    const { error } = await supabaseClient
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", currentWallet)
      .eq("is_read", false);

    if (error) {
      console.error("Error tandai dibaca:", error);
      alert("Gagal tandai notifikasi sebagai dibaca");
      return;
    }

    // Reload notifikasi untuk update UI
    await loadNotifikasiUser();
    
    // Update badge
    await checkUnreadNotifications();
    
    console.log("✅ Semua notifikasi sudah ditandai dibaca");
  } catch (err) {
    console.error("Error tandai semua notifikasi:", err);
    alert("Terjadi error saat tandai notifikasi");
  }
}

// =========================================================================
// 🔔 FUNGSI: MEMUAT NOTIFIKASI USER & FIX BUG LINK ALTERNATIF
// =========================================================================

async function loadNotifikasiUser() {
  if (!currentWallet) return;

  try {
    // -----------------------------------------------------------------
    // AUTO MARK AS READ: Notifikasi yang sudah lebih dari 3 hari otomatis ditandai dibaca
    // -----------------------------------------------------------------
    const tigaHariLalu = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    await supabaseClient
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", currentWallet)
      .eq("is_read", false)
      .lt("created_at", tigaHariLalu);
    // -----------------------------------------------------------------

    // -----------------------------------------------------------------
    // 1. PANGGIL TABEL UTAMA (NOTIFICATIONS) - FORMAT ASLI AKANG
    // -----------------------------------------------------------------
    const { data: notifications, error } = await supabaseClient
      .from("notifications")
      .select("*")
      .eq("user_id", currentWallet)
      .order("created_at", { ascending: false })
      .limit(5);

    if (error) throw error;

    const listContainer =
      document.getElementById("list-notif-tof") ||
      document.getElementById("notification-list");

    // -----------------------------------------------------------------
    // 2. AMBIL DATA DARI TABEL-TABEL INTERAKSI & KONTEN LAINNYA
    // -----------------------------------------------------------------
    
    // A. Ambil data dari tabel COMMENTS
    const { data: rawComments, error: errorComments } = await supabaseClient
      .from("comments")
      .select("id, post_id, user_id, comment, created_at")
      .neq("user_id", currentWallet) // Abaikan komentar kita sendiri
      .order("created_at", { ascending: false })
      .limit(5);

    if (errorComments) console.log("Gagal memuat data tabel comments:", errorComments.message);

    // B. Ambil data dari tabel CONTRIBUTIONS (Karya/Catatan Baru)
    const { data: rawContributions, error: errorContributions } = await supabaseClient
      .from("contributions")
      .select("id, user_id, judul_aksi, created_at")
      .neq("user_id", currentWallet) // Abaikan karya sendiri
      .order("created_at", { ascending: false })
      .limit(5);

    if (errorContributions) console.log("Gagal memuat data tabel contributions:", errorContributions.message);

    // C. Ambil data dari tabel ILMU_BAKU (Ilmu Terverifikasi)
    const { data: rawIlmuBaku, error: errorIlmuBaku } = await supabaseClient
      .from("ilmu_baku")
      .select("id, user_id, judul_aksi, approved_at")
      .neq("user_id", currentWallet)
      .order("approved_at", { ascending: false })
      .limit(5);

    if (errorIlmuBaku) console.log("Gagal memuat data tabel ilmu_baku:", errorIlmuBaku.message);

    // D. Ambil data dari tabel ILMU_PENDING (Usulan Ilmu Baru)
    const { data: rawIlmuPending, error: errorIlmuPending } = await supabaseClient
      .from("ilmu_pending")
      .select("id, user_id, judul_aksi, created_at")
      .neq("user_id", currentWallet)
      .order("created_at", { ascending: false })
      .limit(5);

    if (errorIlmuPending) console.log("Gagal memuat data tabel ilmu_pending:", errorIlmuPending.message);

    // E. Ambil data dari tabel REACTIONS (Sruput & Cangkul)
    const { data: rawReactions, error: errorReactions } = await supabaseClient
      .from("reactions")
      .select("id, post_id, user_id, type, created_at")
      .neq("user_id", currentWallet) // Abaikan reaksi dari diri kita sendiri
      .order("created_at", { ascending: false })
      .limit(5);

    if (errorReactions) console.log("Gagal memuat data tabel reactions:", errorReactions.message);

    // -----------------------------------------------------------------
    // 3. PROSES PENGGABUNGAN MANUAL DAN STANDARDISASI FORMAT DATA
    // -----------------------------------------------------------------
    let semuaNotifGabungan = [];

    // [Tabel 1] Masukkan data dari tabel notifications (Format Asli)
    if (notifications && notifications.length > 0) {
      notifications.forEach(n => {
        semuaNotifGabungan.push({
          id: `notif-${n.id}`,
          sender_id: n.sender_id,
          type: n.type,
          message: n.message,
          related_id: n.related_id,
          is_read: n.is_read || false,
          created_at: n.created_at
        });
      });
    }

    // [Tabel 2] Masukkan data dari tabel comments
    if (rawComments && rawComments.length > 0) {
      rawComments.forEach(c => {
        semuaNotifGabungan.push({
          id: `comment-${c.id}`,
          sender_id: c.user_id,
          type: "comment", // Memicu pengkondisian link komentar di bawah
          message: `mengomentari catatan karya anda: "${c.comment ? c.comment.substring(0, 30) : ''}..."`,
          related_id: c.post_id,
          is_read: false,
          created_at: c.created_at
        });
      });
    }

    // [Tabel 3] Masukkan data dari tabel contributions (Karya Baru)
    if (rawContributions && rawContributions.length > 0) {
      rawContributions.forEach(post => {
        semuaNotifGabungan.push({
          id: `post-${post.id}`,
          sender_id: post.user_id,
          type: "karya_baru", 
          message: `baru saja membagikan karya baru: "${post.judul_aksi}"`,
          related_id: post.id,
          is_read: false,
          created_at: post.created_at
        });
      });
    }

    // [Tabel 4] Masukkan data dari tabel ilmu_baku (Ilmu Sah)
    if (rawIlmuBaku && rawIlmuBaku.length > 0) {
      rawIlmuBaku.forEach(ib => {
        semuaNotifGabungan.push({
          id: `ilmubaku-${ib.id}`,
          sender_id: ib.user_id,
          type: "ilmu_baru",
          message: `menambahkan ilmu baku baru ke lumbung: "${ib.judul_aksi}"`,
          related_id: ib.id,
          is_read: false,
          created_at: ib.approved_at
        });
      });
    }

    // [Tabel 5] Masukkan data dari tabel ilmu_pending (Usulan Ilmu Masuk Sistem Moderasi)
    if (rawIlmuPending && rawIlmuPending.length > 0) {
      rawIlmuPending.forEach(ip => {
        semuaNotifGabungan.push({
          id: `ilmupending-${ip.id}`,
          sender_id: ip.user_id,
          type: "vote_needed", // Lari ke dashboard untuk rembugan warga
          message: `mengajukan usulan ilmu baru untuk di-vote bersama: "${ip.judul_aksi}"`,
          related_id: ip.id,
          is_read: false,
          created_at: ip.created_at
        });
      });
    }

    // [Tabel 6] Masukkan data dari tabel reactions (Sruput & Cangkul)
    if (rawReactions && rawReactions.length > 0) {
      rawReactions.forEach(r => {
        let jenisReaksiMessage = "";
        
        if (r.type === "sruput") {
          jenisReaksiMessage = "baru saja menyeruput kopi hangat di catatan karya anda ☕";
        } else if (r.type === "cangkul") {
          jenisReaksiMessage = "datang memberikan bantuan cangkul (sangat menyukai) di ladang karya anda 🌾";
        } else {
          jenisReaksiMessage = "memberikan apresiasi pada karya anda";
        }

        semuaNotifGabungan.push({
          id: `reaction-${r.id}`,
          sender_id: r.user_id,   // Alamat wallet warga yang ngasih reaksi
          type: r.type,           // Nilai asli: "sruput" atau "cangkul"
          message: jenisReaksiMessage,
          related_id: r.post_id,  // ID karya target
          is_read: false,
          created_at: r.created_at
        });
      });
    }

    // Jika seluruh semesta tabel kosong, cetak info kosong
    if (semuaNotifGabungan.length === 0) {
      if (listContainer) {
        listContainer.innerHTML =
          "<p style='padding:15px; color:#999; font-style:italic; font-size:13px; text-align:center;'>Belum ada pemberitahuan baru.</p>";
      }
      return;
    }

    // Urutkan segalanya secara kronologis murni (Terbaru berada di paling atas)
    semuaNotifGabungan.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    // Batasi total tayangan maksimal 5 baris teratas saja
    const finalNotifications = semuaNotifGabungan.slice(0, 5);

    // -----------------------------------------------------------------
    // 4. AMBIL DATA USERNAME (TABEL PROFILES) - FORMAT ASLI AKANG
    // -----------------------------------------------------------------
    const senderIds = [...new Set(finalNotifications.map(n => n.sender_id))];

    const { data: senderProfiles } = await supabaseClient
      .from("profiles")
      .select("id, username")
      .in("id", senderIds);

    const profileMap = Object.fromEntries(
      (senderProfiles || []).map(p => [p.id, p])
    );

    const urlParams = new URLSearchParams(window.location.search);
    const currentProfileUser = urlParams.get("u") || profileUsername;

    // -----------------------------------------------------------------
    // 5. RENDER HTML DAN KONFIGURASI LINK AKSI - FORMAT ASLI AKANG
    // -----------------------------------------------------------------
    const listHtml = finalNotifications.map(n => {
      const usernameAsliPengirim =
        profileMap[n.sender_id]?.username || "petani";

      let namaDisplay = `@${usernameAsliPengirim}`;
      if (n.sender_id === currentWallet) {
        namaDisplay = "Anda";
      }

      // ===============================
      // DEFAULT: ke profile user
      // ===============================
      let linkAksi =
        `window.location.assign('profile.html?u=${usernameAsliPengirim}');`;

      // =========================================================================
      // FIX: Arahkan ke post target (Mendukung pancingan interaksi sosial warga)
      // =========================================================================
      if (
        (n.type === "mention" ||
          n.type === "comment" ||
          n.type === "sruput" ||   
          n.type === "cangkul") && 
        n.related_id
      ) {
        // Jika interaksinya berupa komentar, kunci tetap di halaman profil pemilik karya saat ini
        const targetUser = (n.type === "comment") ? (currentProfileUser || usernameAsliPengirim) : usernameAsliPengirim;

        linkAksi =
          `window.location.assign('profile.html?u=${targetUser}&targetPost=${n.related_id}');`;
      } else if (n.type === "vote_needed") {
        // Otomatis lari ke halaman dashboard kelurahan untuk proses rembug/voting
        linkAksi =
          `window.location.assign('/html/dashboard.html');`;
      }
      // ==========================================
      // LINK AKSI UNTUK KARYA/ILMU BARU GLOBAL
      // ==========================================
      else if (
        (n.type === "new_post" || 
         n.type === "share" || 
         n.type === "karya_baru" || 
         n.type === "ilmu_baru") && 
        n.related_id
      ) {
        linkAksi = `window.location.assign('profile.html?u=${usernameAsliPengirim}&targetPost=${n.related_id}');`;
      }

      // [NOTIF DOMPET & PENGURUS] Jenis dompet_* (anggota) dan pengurus_* (pengurus): tanpa awalan nama pengirim,
      // dan tapnya langsung membuka dompet / halaman pengurus.
      let awalanNama = `<strong>${namaDisplay}</strong> `;
      if (typeof n.type === "string" && (n.type.indexOf("dompet_") === 0 || n.type.indexOf("pengurus_") === 0)) {
        awalanNama = "";
        linkAksi = n.type.indexOf("pengurus_") === 0
          ? "window.location.assign('/html/admin-topup.html');"
          : "window.location.assign('/html/dompet.html');";
      }

      const bgWarna = n.is_read ? "white" : "#f0fdf4";

      return `
        <div 
          onclick="markNotificationAsRead('${n.id}'); ${linkAksi}" 
          style="padding:12px; border-bottom:1px solid #eee; cursor:pointer; background:${bgWarna}; transition: background 0.2s;" 
          onmouseover="this.style.background='#f7faf8'" 
          onmouseout="this.style.background='${bgWarna}'"
        >
          ${awalanNama}${n.message}
          <span style="font-size: 10px; color: #999; display: block; margin-top: 4px;">
            ${new Date(n.created_at).toLocaleDateString('id-ID')}
          </span>
        </div>
      `;
    }).join("");

    if (listContainer) {
      listContainer.innerHTML = listHtml;
    }

  } catch (err) {
    console.log("Gagal memuat sistem notifikasi hybrid:", err.message);
  }
}

 // Cukup satu event listener ini saja untuk menghandle semuanya
document.addEventListener("DOMContentLoaded", () => {
    
    // 1. Inisialisasi Notifikasi
   
    setTimeout(loadNotifikasiUser, 2000); 

    // 2. Inisialisasi Sistem Pesan
    cekPesanMasuk();
    setInterval(cekPesanMasuk, 30000); 

    // 3. Inisialisasi Tombol Kirim Pesan
    const tombolKirim = document.getElementById("tombol-kirim-di-profil");
    if (tombolKirim) {
        tombolKirim.onclick = () => {
            const isi = prompt("Tulis pesan Anda untuk warga ini:");
            if(isi) kirimPesanPribadi(window.currentProfileWallet, isi);
        };
    }
});

// Fungsi-fungsi tetap ditaruh di bawahnya (di luar event listener)
async function panggilAiSaran(mode, payload) {
    try {
        const response = await fetch("https://tofarmer-api.tofarmer-api.workers.dev/ai-saran", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                mode: "Evaluasi", 
                teks: payload.teks,
                trigger: payload.trigger
            })
        });
        const data = await response.json();
        return data.saran;
    } catch (e) {
        console.error("AI sibuk:", e);
        return "Lagi sibuk nyangkul nih, coba nanti lagi ya!";
    }
}

// ==========================================
// 🤖 INTERAKSI LANJUTAN: BALAS CHAT TEMAN KEBUN
// ==========================================
async function kirimChatAI() {
  const chatInput = document.getElementById("ai-input");
  const responseBox = document.getElementById("ai-response");
  const sisaLabel = document.getElementById("sisa-chat");

  if (!chatInput || !responseBox) return;

  const userReply = chatInput.value.trim();
  if (!userReply) return;

  if (typeof window.aiChatCounter === "undefined") window.aiChatCounter = 0;

  

  chatInput.value = "";
  responseBox.innerText = "Teman Kebun sedang mendengarkan...";

  try {
    // ✅ BARU: Ambil profil untuk konteks lengkap
    const { data: latestProfile } = await supabaseClient
      .from("profiles").select("*").eq("id", currentWallet).single();

    // ✅ BARU: Ambil karya terakhir
    const { data: allPosts } = await supabaseClient
      .from("contributions")
      .select("deskripsi_proses, created_at")
      .eq("user_id", currentWallet)
      .order("created_at", { ascending: false })
      .limit(5);

    // ✅ BARU: Bangun konteks lengkap termasuk riwayat chat lintas sesi
    const konteksLengkap = await window.AI_MEMORY.bangunKonteksLengkap(
      latestProfile,
      allPosts || [],
      userReply
    );

    // ✅ BARU: Simpan pesan user ke Supabase
    await window.AI_MEMORY.simpan(currentWallet, "user", userReply);

    const balasanAI = await panggilAiSaran("Diskusi", {
      teks: userReply,
      trigger: `Kamu asisten petani lokal yang akrab, singkat, solutif, dan humoris.
User berkata: "${userReply}".
Karya terakhir mereka: "${window.lastAiContext || 'belum ada'}".

Berdasarkan seluruh riwayat dan konteks berikut, jawab dengan hangat:

${konteksLengkap}`
    });

    // ✅ BARU: Simpan balasan AI ke Supabase
    await window.AI_MEMORY.simpan(currentWallet, "assistant", balasanAI);

    if (typeof typeWriterEffect === "function") {
      typeWriterEffect(responseBox, `🤖 Teman Kebun: ${balasanAI}`);
    } else {
      responseBox.innerText = `🤖 Teman Kebun: ${balasanAI}`;
    }

    

  } catch (err) {
    console.error("Gagal chat AI:", err);
    responseBox.innerText = "🤖 Teman Kebun: Cangkul saya patah, coba lagi Kang!";
  }
}
/// =====================================================
// 🎯 AUTO FOCUS TARGET POST DARI NOTIFIKASI ATAU SHARE
// =====================================================
async function handleTargetPostFromNotification() {
  const urlParams = new URLSearchParams(window.location.search);
  const targetPost = urlParams.get("targetPost");
  const sharedPost = urlParams.get("post");
  
  const postId = targetPost || sharedPost;
  if (!postId) return;

  // Tunggu sebentar biar render pertama selesai
  await new Promise(resolve => setTimeout(resolve, 800));

  // Fungsi helper: cari dan scroll ke post
  function findAndScrollToPost() {
    const el = document.getElementById(`post-card-${postId}`);
    
    if (el) {
      el.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });

      // highlight biar keliatan targetnya
      const highlightColor = sharedPost ? "#4caf7a" : "#22c55e";
      const highlightBg = sharedPost ? "#f0faf6" : "#f0fdf4";
      
      el.style.border = `2px solid ${highlightColor}`;
      el.style.background = highlightBg;
      el.style.transition = "0.3s ease";
      
      // Hapus highlight setelah 3 detik untuk shared posts
      if (sharedPost) {
        setTimeout(() => {
          el.style.border = "";
          el.style.background = "";
        }, 3000);
      }
      
      return true; // Post ditemukan
    }
    return false; // Post belum dimuat
  }

  // 1. Cek apakah post sudah ada di DOM
  if (findAndScrollToPost()) return;

  // 2. Kalau belum ada, terus load posts sampai ketemu atau sudah load semua
  let maxAttempts = 10; // Cegah infinite loop
  while (maxAttempts > 0 && !userPostAllLoaded) {
    console.log(`🔄 Memuat posts untuk cari post ${postId}... (Attempt ${11 - maxAttempts}/10)`);
    
    // Load halaman posts berikutnya
    await loadMoreUserPosts();
    
    // Cek apakah post sudah ada
    if (findAndScrollToPost()) return;
    
    maxAttempts--;
    
    // Jeda sebentar sebelum load lagi
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  // 3. Kalau sudah load semua tapi belum ketemu, log warning
  console.warn(`⚠️ Post ${postId} tidak ditemukan di profil`);
}

// Fungsi untuk mengecek jumlah notifikasi belum dibaca ke Supabase
async function checkUnreadNotifications() {
  if (!currentWallet) return;

  const { count, error } = await supabaseClient
    .from("notifications")
    .select("id", { count: 'exact', head: true })
    .eq("user_id", currentWallet)
    .eq("is_read", false);

  if (!error) {
    updateNotificationUI(count);
  }
}

async function updateNotificationUI(count) {
  const badge = document.getElementById("badge-notif-tof");
  if (!badge) return;

  if (count > 0) {
    badge.style.display = "flex"; 
    badge.innerText = count > 9 ? "9+" : count; 
  } else {
    badge.style.display = "none"; 
  }
}

// =====================================================
// JALANKAN SATU KALI SAJA DI SINI:
// =====================================================
setTimeout(async () => {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get("post")) {
    // Kalau ada parameter ?post=, tunggu loading sampai ketemu
    await handleTargetPostFromNotification();
  } else {
    // Kalau nggak ada, jalankan di background
    handleTargetPostFromNotification().catch(err => console.error("Scroll error:", err));
  }
  checkUnreadNotifications();
}, 1000);

// ========================================================
// INISIALISASI TOMBOL PESAN (Mailbox)
// ========================================================
function inisialisasiKomponenPesan() {
    if (!currentWallet) return;
    if (currentWallet !== targetProfileId) return;

    const notifWrapper = document.getElementById("tof-notif-wrapper");
    if (!notifWrapper) return; 

    if (document.getElementById("btn-pesan-tof")) return;

    const btnPesan = document.createElement("button");
    btnPesan.id = "btn-pesan-tof";
    btnPesan.innerHTML = "✉️";
    btnPesan.style.cssText = `
        background: #3b82f6; 
        border-radius: 50%; 
        width: 40px; 
        height: 40px; 
        border: 2px solid white; 
        cursor: pointer; 
        color: white; 
        margin-top: 10px; 
        display: flex; 
        align-items: center; 
        justify-content: center;
        font-size: 18px;
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
        z-index: 9999;
    `;
    
    btnPesan.onclick = bukaInbox;

    // Pastikan wrapper notifikasi fleksibel untuk menampung tombol di bawah lonceng
    notifWrapper.style.display = "flex";
    notifWrapper.style.flexDirection = "column";
    notifWrapper.style.alignItems = "center"; 

    notifWrapper.appendChild(btnPesan);
    updateBadgePesan();

    // Tombol Dompet (👛) menyusul di bawah tombol pesan
    inisialisasiKomponenDompet();
}

// ========================================================
// TOMBOL DOMPET (👛) — pintasan ke halaman Dompet ToFarmer
// ========================================================
function inisialisasiKomponenDompet() {
    if (!currentWallet) return;
    if (currentWallet !== targetProfileId) return;

    const notifWrapper = document.getElementById("tof-notif-wrapper");
    if (!notifWrapper) return;

    if (document.getElementById("btn-dompet-tof")) return;

    const btnDompet = document.createElement("button");
    btnDompet.id = "btn-dompet-tof";
    btnDompet.title = "Dompet";
    btnDompet.innerHTML = "💰";
    btnDompet.style.cssText = `
        background: #c9a227;
        border-radius: 50%;
        width: 40px;
        height: 40px;
        border: 2px solid white;
        cursor: pointer;
        color: white;
        margin-top: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
        z-index: 9999;
        -webkit-tap-highlight-color: transparent;
    `;

    btnDompet.onclick = () => {
        window.location.href = "html/dompet.html";
    };

    notifWrapper.appendChild(btnDompet);

    // Tombol Pengaturan (⚙️) menyusul di bawah tombol Dompet
    inisialisasiKomponenPengaturan();
}
// --- TARUH updateBadgePesan DI SINI ---
async function updateBadgePesan() {
    if (!currentWallet) return;

    const { count, error } = await supabaseClient
        .from("pesan_warga")
        .select("id", { count: 'exact', head: true })
        .eq("penerima_id", currentWallet)
        .eq("is_read", false);

    const badge = document.getElementById("badge-pesan-tof");
    if (badge) {
        if (!error && count > 0) {
            badge.style.display = "flex"; 
            badge.innerText = count > 9 ? "9+" : count;
        } else {
            badge.style.display = "none";
        }
    }
}
// ========================================================
// LOGIKA KIRIM PESAN BY USERNAME
// ========================================================
async function cariDanKirim() {
    const inputUsername = document.getElementById("targetUsernameInput").value.trim();
    const isiPesan = document.getElementById("pesanBaruText").value.trim();
    
    if (!inputUsername || !isiPesan) {
        alert("Username dan pesan jangan dikosongkan ya!");
        return;
    }

    // 1. Cari User di tabel 'profiles' berdasarkan 'username'
    // Kita ambil 'id' karena itu adalah alamat wallet (sesuai tabel Anda)
    const { data: user, error } = await supabaseClient
        .from('profiles') 
        .select('id, username')
        .ilike('username', inputUsername.replace(/[\\%_]/g, '\\$&')) // ilike supaya tidak sensitif huruf besar/kecil (wildcard di-escape)
        .single();

    if (error || !user) {
        alert("Wah, username '" + inputUsername + "' tidak ditemukan di ladang!");
        return;
    }

    // 2. Kirim Pesan ke wallet tujuan (user.id adalah walletnya)
    const { error: kirimError } = await supabaseClient
        .from("pesan_warga")
        .insert([{
            pengirim_id: localStorage.getItem("tof_wallet"),
            penerima_id: user.id, // Pakai user.id dari tabel profiles
            isi_pesan: isiPesan,
            is_read: false
        }]);

    if (kirimError) {
        console.error(kirimError);
        alert("Gagal mengirim pesan.");
    } else {
        alert("Pesan berhasil dikirim ke @" + user.username);
        document.getElementById("pesanBaruText").value = ""; 
        document.getElementById("targetUsernameInput").value = "";
        
        if (typeof loadDaftarPesan === 'function') loadDaftarPesan();
    }
}

async function loadDaftarPesan() {
    const daftarPesan = document.getElementById("daftarPesan");
    daftarPesan.innerHTML = "<p style='text-align:center;'>Memuat percakapan...</p>";

    const myWallet = localStorage.getItem("tof_wallet");

    // AUTO MARK AS READ: Pesan masuk lebih dari 3 hari otomatis ditandai dibaca
    const tigaHariLalu = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
    await supabaseClient
      .from("pesan_warga")
      .update({ is_read: true })
      .eq("penerima_id", myWallet)
      .eq("is_read", false)
      .lt("created_at", tigaHariLalu);

    const { data: pesan, error } = await supabaseClient
        .from("pesan_warga")
        .select("*")
        .or(`penerima_id.eq.${myWallet},pengirim_id.eq.${myWallet}`)
        .order("created_at", { ascending: true })
        .limit(5);

    if (error || !pesan) {
        console.error("Error ambil pesan:", error);
        return;
    }

    // Ambil semua ID pengirim yang unik
    const semuaId = [...new Set(pesan.map(p => p.pengirim_id))];

    // Ambil profil hanya yang dibutuhkan
    const { data: profiles } = await supabaseClient
        .from("profiles")
        .select("id, username")
        .in("id", semuaId);

    // Buat map ID → username
    const profileMap = {};
    if (profiles) {
        profiles.forEach(p => {
            profileMap[p.id] = p.username; // hapus .trim() agar tidak ada manipulasi
        });
    }

    daftarPesan.innerHTML = "";
    if (pesan.length > 0) {
        pesan.forEach(p => {
            const isMe = p.pengirim_id === myWallet;
            const namaPengirim = isMe ? "Saya" : ("@" + (profileMap[p.pengirim_id] || "Warga"));

            const div = document.createElement("div");
            div.style.cssText = `margin-bottom: 12px; text-align: ${isMe ? 'right' : 'left'};`;
            div.innerHTML = `
                <div style="font-size: 11px; color: #2f6f4e; font-weight: bold; margin-bottom: 2px;">
                    ${isMe ? '' : namaPengirim}
                </div>
                <div style="display:inline-block; padding: 8px 12px; border-radius: 15px; 
                            background: ${isMe ? '#22c55e' : '#e0e0e0'}; color: ${isMe ? 'white' : 'black'}; max-width: 80%;">
                    ${p.isi_pesan}
                </div>
            `;
            daftarPesan.appendChild(div);
        });
        daftarPesan.scrollTop = daftarPesan.scrollHeight;
    } else {
        daftarPesan.innerHTML = "<p style='text-align:center;'>Belum ada pesan.</p>";
    }
}
// ========================================================
// INISIALISASI OTOMATIS SAAT HALAMAN DIMUAT
// ========================================================
setTimeout(() => {
  if (currentWallet && targetProfileId && currentWallet === targetProfileId) {
    inisialisasiKomponenNotif();
    inisialisasiKomponenPesan();
  }
}, 1000);

// ========================================================
// ⚙️ PENGATURAN PROFIL
// Semua perubahan data dan PIN lewat Edge Function "tof-vault"
// (PIN diperiksa di server, percobaan salah dibatasi), sama seperti
// login.js dan dompet.js. Tidak ada hash PIN di browser.
// ========================================================

function escapeHtmlProfil(teks) {
  return String(teks == null ? "" : teks).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

async function panggilVaultProfil(action, body = {}) {
  try {
    const { data, error } = await supabaseClient.functions.invoke("tof-vault", {
      body: Object.assign({ action }, body)
    });
    if (error) {
      console.log(error);
      return { ok: false, error: "network" };
    }
    return data || { ok: false, error: "empty" };
  } catch (e) {
    console.log(e);
    return { ok: false, error: "network" };
  }
}

function pesanVaultProfil(res) {
  switch (res && res.error) {
    case "bad_pin": return "PIN salah (sisa percobaan: " + (res.left == null ? "?" : res.left) + ")";
    case "bad_pin_format": return "PIN harus 6 digit angka.";
    case "locked": return "Terlalu banyak salah PIN. Coba lagi " + (res.retry_min || 15) + " menit lagi.";
    case "no_pin": return "Akun ini belum punya PIN. Buat PIN dulu lewat halaman login.";
    case "pin_publik": return "PIN lamamu masih terbaca publik di halaman lain. Ganti PIN dulu di bagian Keamanan.";
    case "pin_sama": return "PIN baru harus berbeda dari PIN lama.";
    case "pin_baru_sama_publik": return "PIN baru tidak boleh sama dengan PIN di halaman lain (Jurnal, Scan, Tracker). Pilih PIN lain.";
    case "bad_username": return "Username 3–30 karakter: huruf, angka, atau garis bawah (_), tanpa spasi.";
    case "username_taken": return "Username itu sudah dipakai warga lain.";
    case "bad_real_name": return "Nama lengkap maksimal 60 karakter.";
    case "bad_bio": return "Bio maksimal 300 karakter.";
    case "bad_tanggal_lahir": return "Tanggal lahir tidak valid.";
    case "bad_email": return "Format email tidak valid.";
    case "bad_no_hp": return "Nomor HP tidak valid (8–15 angka, mis. 0812xxxxxxxx).";
    case "not_found": return "Akun tidak ditemukan.";
    case "ambiguous": return "Username ambigu, hubungi pengurus.";
    case "network": return "Koneksi bermasalah, coba lagi.";
    case "unknown_action": return "Server belum diperbarui (fungsi tof-vault perlu di-deploy ulang).";
    default: return "Gagal: " + ((res && res.error) || "tidak diketahui");
  }
}

// tanggal_lahir di database berformat DD-MM-YYYY (dibaca Kaji Wayang); <input type="date"> memakai YYYY-MM-DD
function tglKeInput(str) {
  if (!str) return "";
  const parts = String(str).trim().split(/[\/\-]/);
  if (parts.length !== 3) return "";
  let d, m, y;
  if (parts[0].length === 4) { y = parts[0]; m = parts[1]; d = parts[2]; }
  else { d = parts[0]; m = parts[1]; y = parts[2]; }
  if (!/^\d{1,2}$/.test(d) || !/^\d{1,2}$/.test(m) || !/^\d{4}$/.test(y)) return "";
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function tglDariInput(val) {
  if (!val) return "";
  const [y, m, d] = val.split("-");
  return `${d}-${m}-${y}`;
}

// ---------- tombol ⚙️ (di bawah 💰 Dompet, satu kolom dengan 🔔 ✉️ 💰) ----------
function inisialisasiKomponenPengaturan() {
    if (!currentWallet) return;
    if (currentWallet !== targetProfileId) return;

    const notifWrapper = document.getElementById("tof-notif-wrapper");
    if (!notifWrapper) return;

    if (document.getElementById("btn-pengaturan-tof")) return;

    const btnPengaturan = document.createElement("button");
    btnPengaturan.id = "btn-pengaturan-tof";
    btnPengaturan.title = "Pengaturan Profil";
    btnPengaturan.innerHTML = "⚙️";
    btnPengaturan.style.cssText = `
        background: #64748b;
        border-radius: 50%;
        width: 40px;
        height: 40px;
        border: 2px solid white;
        cursor: pointer;
        color: white;
        margin-top: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        box-shadow: 0 2px 5px rgba(0,0,0,0.2);
        z-index: 9999;
        -webkit-tap-highlight-color: transparent;
    `;

    btnPengaturan.onclick = bukaPengaturanProfil;

    notifWrapper.appendChild(btnPengaturan);
}

// ---------- popup pengaturan ----------
async function bukaPengaturanProfil() {
  if (!currentWallet || currentWallet !== targetProfileId) return;
  if (document.getElementById("overlay-pengaturan-tof")) return;

  const [{ data: p, error }, st] = await Promise.all([
    supabaseClient
      .from("profiles")
      .select("username, real_name, bio, tanggal_lahir")
      .eq("id", currentWallet)
      .single(),
    panggilVaultProfil("vault_status", { profile_id: currentWallet })
  ]);

  if (error || !p) {
    alert("Gagal memuat data profil. Coba lagi ya.");
    return;
  }
  if (!st.ok) {
    alert(pesanVaultProfil(st));
    return;
  }

  const punyaPin = !!st.has_pin;
  const pinPublik = !!st.pin_publik;
  const bolehSimpan = punyaPin && !pinPublik;

  const gayaLabel  = "display:block; font-size:12px; font-weight:600; color:#2f6f4e; margin:12px 0 4px;";
  const gayaInput  = "width:100%; padding:10px; border-radius:10px; border:1px solid #cbd5e1; font-size:13px; font-family:inherit; box-sizing:border-box; outline:none; background:#fff; color:#1c2b22;";
  const gayaTombol = "width:100%; margin-top:14px; padding:11px; border:none; border-radius:12px; background:linear-gradient(90deg,#4caf7a,#c9a227); color:white; font-weight:700; font-size:13px; cursor:pointer;";
  const gayaGalat  = "font-size:12px; color:#dc2626; margin-top:8px; min-height:14px;";
  const gayaBagian = "font-size:13px; font-weight:700; color:#2f6f4e; margin-bottom:2px;";
  const gayaInfo   = "font-size:12px; color:#92400e; background:#fffbeb; border:1px solid #fde68a; border-radius:10px; padding:10px; margin-top:8px; line-height:1.5;";

  const overlay = document.createElement("div");
  overlay.id = "overlay-pengaturan-tof";
  overlay.style.cssText = "position:fixed; inset:0; background:rgba(0,0,0,.55); display:flex; align-items:center; justify-content:center; z-index:2000000000; padding:16px; box-sizing:border-box;";

  let infoStatus = "";
  if (!punyaPin) {
    infoStatus = `<div style="${gayaInfo}">Akun ini belum punya PIN. Buat PIN lewat halaman login, lalu kembali ke sini.</div>`;
  } else if (pinPublik) {
    infoStatus = `<div style="${gayaInfo}">PIN lamamu masih tersimpan dalam bentuk yang bisa dibaca publik di halaman lain. Ganti PIN dulu di bagian Keamanan di bawah, setelah itu data profil bisa diubah.</div>`;
  }

  const bagianData = `
    <div style="${gayaBagian}">👤 Data Profil</div>
    ${infoStatus}

    <label style="${gayaLabel}" for="set-username">Username</label>
    <input id="set-username" type="text" maxlength="30" autocomplete="off" autocapitalize="off" style="${gayaInput}">

    <label style="${gayaLabel}" for="set-realname">Nama lengkap</label>
    <input id="set-realname" type="text" maxlength="60" autocomplete="off" style="${gayaInput}">

    <label style="${gayaLabel}" for="set-bio">Bio <span id="set-bio-hitung" style="font-weight:400; color:#94a3b8;"></span></label>
    <textarea id="set-bio" maxlength="300" rows="4" placeholder="Ceritakan sedikit tentang dirimu dan ladangmu..." style="${gayaInput} resize:vertical;"></textarea>

    <label style="${gayaLabel}" for="set-tgl">Tanggal lahir</label>
    <input id="set-tgl" type="date" style="${gayaInput}">
    <div style="font-size:11px; color:#6f7f76; margin-top:4px; line-height:1.4;">Mengubah tanggal lahir mengosongkan hasil Kaji Wayang; jalankan ulang di halaman Kaji Wayang.</div>

    <label style="${gayaLabel}" for="set-email">Email <span id="set-email-info" style="font-weight:400; color:#94a3b8;"></span></label>
    <input id="set-email" type="email" maxlength="100" autocomplete="off" autocapitalize="off" placeholder="nama@email.com" style="${gayaInput}">

    <label style="${gayaLabel}" for="set-hp">Nomor HP / WhatsApp <span id="set-hp-info" style="font-weight:400; color:#94a3b8;"></span></label>
    <input id="set-hp" type="tel" inputmode="tel" maxlength="20" autocomplete="off" placeholder="0812xxxxxxxx" style="${gayaInput}">
    <div style="font-size:11px; color:#6f7f76; margin-top:4px; line-height:1.4;">Email dan nomor HP disimpan tertutup (tidak tampil di profil publik) dan hanya dipakai pengurus untuk keperluan komunitas.</div>

    ${bolehSimpan ? `
      <label style="${gayaLabel}" for="set-pin-konfirmasi">PIN untuk menyimpan</label>
      <input id="set-pin-konfirmasi" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="PIN 6 digit" style="${gayaInput}">
      <div id="set-galat-profil" style="${gayaGalat}"></div>
      <button id="set-btn-simpan" style="${gayaTombol}">💾 Simpan Perubahan</button>
    ` : ``}
  `;

  const bagianPin = punyaPin
    ? `
      <label style="${gayaLabel}" for="set-pin-lama">PIN lama</label>
      <input id="set-pin-lama" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="6 digit" style="${gayaInput}">
      <label style="${gayaLabel}" for="set-pin-baru">PIN baru</label>
      <input id="set-pin-baru" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="6 digit" style="${gayaInput}">
      <label style="${gayaLabel}" for="set-pin-ulang">Ulangi PIN baru</label>
      <input id="set-pin-ulang" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="6 digit" style="${gayaInput}">
      <div id="set-galat-pin" style="${gayaGalat}"></div>
      <button id="set-btn-pin" style="${gayaTombol}">🔑 Ganti PIN</button>
    `
    : ``;

  overlay.innerHTML = `
    <div style="background:#fff; border-radius:20px; width:100%; max-width:420px; max-height:90vh; overflow-y:auto; box-shadow:0 10px 30px rgba(0,0,0,.25); font-family:Inter,sans-serif; color:#1c2b22;">
      <div style="background:#2f6f4e; color:white; padding:14px 18px; font-weight:700; display:flex; justify-content:space-between; align-items:center; border-radius:20px 20px 0 0; position:sticky; top:0;">
        <span>⚙️ Pengaturan Profil</span>
        <button id="set-btn-tutup" style="background:none; border:none; color:white; font-size:20px; cursor:pointer;">✕</button>
      </div>

      <div style="padding:16px 18px 20px;">
        ${bagianData}

        ${punyaPin ? `
          <div style="border-top:1px dashed #cbd5e1; margin:22px 0 6px;"></div>
          <div style="${gayaBagian}">🔐 Keamanan</div>
          <div style="font-size:11px; color:#6f7f76; line-height:1.5;">PIN dipakai untuk login, Dompet, dan frasa.</div>
          ${bagianPin}
        ` : ``}
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  // Isi nilai lewat properti .value (aman dari karakter aneh di bio/nama)
  document.getElementById("set-username").value = p.username || "";
  document.getElementById("set-realname").value = p.real_name || "";
  document.getElementById("set-bio").value = p.bio || "";
  const elTgl = document.getElementById("set-tgl");
  const tglAwal = tglKeInput(p.tanggal_lahir);
  elTgl.value = tglAwal;
  elTgl.max = new Date().toISOString().slice(0, 10);
  elTgl.min = "1900-01-01";
  // Email/HP tidak pernah dikirim balik ke browser; hanya ditampilkan sudah terisi atau belum
  panggilVaultProfil("kontak_status", { profile_id: currentWallet }).then((k) => {
    if (!k || !k.ok) return;
    if (k.email_ada) { document.getElementById("set-email-info").textContent = "(✓ sudah diisi, ketik untuk mengganti)"; }
    if (k.hp_ada) { document.getElementById("set-hp-info").textContent = "(✓ sudah diisi, ketik untuk mengganti)"; }
  });

  if (!bolehSimpan) {
    ["set-username", "set-realname", "set-bio", "set-tgl"].forEach(id => {
      document.getElementById(id).disabled = true;
    });
  }

  if (!bolehSimpan) {
    ["set-email", "set-hp"].forEach(id => { document.getElementById(id).disabled = true; });
  }

  const elBio = document.getElementById("set-bio");
  const elHitung = document.getElementById("set-bio-hitung");
  const updateHitung = () => { elHitung.textContent = `(${elBio.value.length}/300)`; };
  elBio.addEventListener("input", updateHitung);
  updateHitung();

  pasangBagianAlamat(); // [SISIPAN PAKET]
  const tutup = () => overlay.remove();
  document.getElementById("set-btn-tutup").onclick = tutup;
  overlay.addEventListener("click", (e) => { if (e.target === overlay) tutup(); });

  const hanyaAngka = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/\D/g, "").slice(0, 6);
    });
  };
  ["set-pin-konfirmasi", "set-pin-lama", "set-pin-baru", "set-pin-ulang"].forEach(hanyaAngka);

  if (bolehSimpan) {
    document.getElementById("set-btn-simpan").onclick = () => simpanProfilPengaturan(p, tglAwal);
  }
  if (punyaPin) {
    document.getElementById("set-btn-pin").onclick = gantiPinPengaturan;
  }
}

// ---------- simpan username / nama / bio / tanggal lahir (PIN diperiksa server) ----------
async function simpanProfilPengaturan(asli, tglAwal) {
  const elGalat = document.getElementById("set-galat-profil");
  const btn = document.getElementById("set-btn-simpan");
  const iPin = document.getElementById("set-pin-konfirmasi");
  elGalat.textContent = "";

  const usernameBaru = document.getElementById("set-username").value.trim().replace(/^@/, "");
  const realName = document.getElementById("set-realname").value.trim();
  const bio = document.getElementById("set-bio").value.trim();
  const tgl = document.getElementById("set-tgl").value; // "YYYY-MM-DD" atau ""
  const pin = iPin.value.trim();

  const usernameBerubah = usernameBaru !== asli.username;

  // Format username hanya dicek jika diubah (akun lama dengan format lain tidak terblokir)
  if (usernameBerubah && !/^[A-Za-z0-9_]{3,30}$/.test(usernameBaru)) {
    elGalat.textContent = pesanVaultProfil({ error: "bad_username" });
    return;
  }
  if (!usernameBaru) { elGalat.textContent = "Username tidak boleh kosong."; return; }
  if (realName.length > 60) { elGalat.textContent = pesanVaultProfil({ error: "bad_real_name" }); return; }
  if (bio.length > 300) { elGalat.textContent = pesanVaultProfil({ error: "bad_bio" }); return; }
  if (tgl) {
    const t = new Date(tgl + "T00:00:00");
    if (isNaN(t.getTime()) || t > new Date() || t.getFullYear() < 1900) {
      elGalat.textContent = pesanVaultProfil({ error: "bad_tanggal_lahir" });
      return;
    }
  }
  const emailBaru = document.getElementById("set-email").value.trim();
  const hpBaru = document.getElementById("set-hp").value.trim();
  if (emailBaru && !/^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/.test(emailBaru)) { elGalat.textContent = pesanVaultProfil({ error: "bad_email" }); return; }
  if (hpBaru && !/^\+?[\d\s().-]{8,20}$/.test(hpBaru)) { elGalat.textContent = pesanVaultProfil({ error: "bad_no_hp" }); return; }
  if (!/^\d{6}$/.test(pin)) { elGalat.textContent = "Isi PIN 6 digit untuk menyimpan."; return; }

  btn.disabled = true;
  const teksAsli = btn.textContent;
  btn.textContent = "Menyimpan…";

  const payload = {
    profile_id: currentWallet,
    pin: pin,
    username: usernameBaru,
    real_name: realName,
    bio: bio
  };
  // Hanya dikirim bila diubah (supaya tanggal lama yang formatnya tak terbaca tidak terhapus tanpa sengaja)
  if (tgl !== tglAwal) payload.tanggal_lahir = tglDariInput(tgl);
  // Email/HP hanya dikirim bila diisi; kosong berarti tidak diubah
  if (emailBaru) payload.email = emailBaru;
  if (hpBaru) payload.no_hp = hpBaru;

  const res = await panggilVaultProfil("update_profil", payload);

  iPin.value = "";
  btn.disabled = false;
  btn.textContent = teksAsli;

  if (!res.ok) { elGalat.textContent = pesanVaultProfil(res); return; }

  const usernameFinal = (res.profile && res.profile.username) || usernameBaru;

  if (usernameFinal !== asli.username) {
    try {
      if (localStorage.getItem("tof_login_username") !== null) {
        localStorage.setItem("tof_login_username", usernameFinal);
      }
      const alias = localStorage.getItem("tofarmer_alias");
      if (alias && alias.toLowerCase() === String(asli.username).toLowerCase()) {
        localStorage.setItem("tofarmer_alias", usernameFinal);
      }
    } catch (e) { /* localStorage diblokir: abaikan */ }
  }

  alert("Pengaturan profil tersimpan 🌿");
  window.location.href = `${window.location.pathname}?u=${encodeURIComponent(usernameFinal)}`;
}

// ---------- ganti PIN (action "ganti_pin" di tof-vault, sama dengan Dompet) ----------
async function gantiPinPengaturan() {
  const elGalat = document.getElementById("set-galat-pin");
  const btn = document.getElementById("set-btn-pin");
  const iLama = document.getElementById("set-pin-lama");
  const iBaru = document.getElementById("set-pin-baru");
  const iUlang = document.getElementById("set-pin-ulang");
  elGalat.textContent = "";

  const a = iLama.value.trim(), b = iBaru.value.trim(), c = iUlang.value.trim();

  if (!/^\d{6}$/.test(a) || !/^\d{6}$/.test(b)) { elGalat.textContent = "PIN harus 6 digit angka."; return; }
  if (b !== c) { elGalat.textContent = "PIN baru dan ulangannya tidak sama."; return; }
  if (a === b) { elGalat.textContent = "PIN baru harus berbeda dari PIN lama."; return; }

  btn.disabled = true;
  const teksAsli = btn.textContent;
  btn.textContent = "Menyimpan…";

  const res = await panggilVaultProfil("ganti_pin", { profile_id: currentWallet, pin: a, pin_baru: b });

  iLama.value = ""; iBaru.value = ""; iUlang.value = "";
  btn.disabled = false;
  btn.textContent = teksAsli;

  if (!res.ok) { elGalat.textContent = pesanVaultProfil(res); return; }

  // Sesi lama gugur otomatis saat PIN diganti; simpan sesi baru dari server agar halaman lain tetap masuk
  try {
    if (res.session && res.session.token) {
      localStorage.setItem("tof_session", JSON.stringify({ id: currentWallet, token: res.session.token, exp: res.session.exp }));
    } else {
      localStorage.removeItem("tof_session");
    }
  } catch (e) {}

  alert("PIN berhasil diganti 🔐");
  const overlay = document.getElementById("overlay-pengaturan-tof");
  if (overlay) overlay.remove();
}

// ===================== [SISIPAN PAKET] ALAMAT KIRIM (rahasia, hanya pengurus) =====================
function pasangBagianAlamat() {
  const kotak = document.createElement("div");
  kotak.style.cssText = "margin:14px 0;padding:12px;border:1px solid #d9e2dc;border-radius:12px;text-align:left;font-size:12px;";
  const gaya = "width:100%;box-sizing:border-box;margin-top:8px;padding:10px;border:1px solid #ddd;border-radius:10px;font-size:13px;";
  kotak.innerHTML = `
    <b style="color:#2f6f4e;">📦 Alamat kirim paket</b>
    <div style="color:#6f7f76;">Wajib diisi agar ikut kocokan paket. Tidak tampil di profil; hanya pengurus yang melihat.</div>
    <input id="al-nama" placeholder="Nama penerima" maxlength="60" style="${gaya}">
    <input id="al-hp" placeholder="Nomor HP / WA" inputmode="tel" maxlength="20" style="${gaya}">
    <textarea id="al-alamat" placeholder="Alamat lengkap: dusun, RT/RW, desa, kecamatan, kabupaten, kode pos" maxlength="400" rows="3" style="${gaya}"></textarea>
    <label style="display:block;margin-top:8px;"><input type="checkbox" id="al-setuju"> Saya setuju alamat ini dipakai pengurus untuk mengirim paket.</label>
    <input id="al-pin" type="password" inputmode="numeric" maxlength="6" placeholder="PIN 6 digit" autocomplete="off" style="${gaya}">
    <button type="button" id="al-simpan" style="${gaya}background:linear-gradient(90deg,#4caf7a,#c9a227);color:#fff;border:none;font-weight:700;">Simpan alamat</button>
    <button type="button" id="al-lihat" style="${gaya}">Tampilkan alamat & status paket</button>
    <button type="button" id="al-hapus" style="${gaya}color:#c0392b;">Hapus alamat</button>
    <div id="al-info" style="margin-top:8px;white-space:pre-line;"></div>`;
  document.getElementById("set-btn-tutup").before(kotak);

  const $ = (id) => kotak.querySelector("#" + id);
  const kirim = async (action) => {
    const info = $("al-info");
    const pin = $("al-pin").value.trim();
    if (!/^\d{6}$/.test(pin)) { info.textContent = "Isi PIN 6 digit dulu."; return; }
    info.textContent = "Sebentar…";
    const { data: res, error } = await supabaseClient.functions.invoke("tof-paket", {
      body: { action, profile_id: currentWallet, pin, nama: $("al-nama").value, no_hp: $("al-hp").value, alamat: $("al-alamat").value, setuju: $("al-setuju").checked }
    });
    if (error || !res || !res.ok) {
      const e = res && res.error;
      info.textContent = e === "setuju_wajib" ? "Centang persetujuan dulu." : e === "data_kurang" ? "Lengkapi nama, nomor HP, dan alamat (minimal 20 huruf)." : e === "bad_pin" ? "PIN salah." : "Gagal, coba lagi.";
      return;
    }
    const d = res.data || {};
    $("al-nama").value = d.nama || ""; $("al-hp").value = d.no_hp || ""; $("al-alamat").value = d.alamat || "";
    info.textContent = (res.data ? "Alamat tersimpan ✅" : "Belum ada alamat.")
      + (res.paket || []).map((p) => "\n📦 " + p.periode + ": " + p.isi + " (" + p.status + (p.resi ? ", resi " + p.resi : "") + ")").join("");
  };
  $("al-simpan").onclick = () => kirim("alamat_simpan");
  $("al-lihat").onclick = () => kirim("alamat_lihat");
  $("al-hapus").onclick = () => { if (confirm("Hapus alamat?")) kirim("alamat_hapus"); };
}
