let currentWallet = null
let currentProfile = null

// --- SATPAM LOGIN (RAMAH TAMU) ---
function checkLoginStatus() {
    const wallet = localStorage.getItem('tof_wallet');
    if (!wallet) {
        console.log("Pengunjung sedang melihat-lihat sebagai Guest 🌿");
        return;
    }
}
checkLoginStatus();

// ===================== PIN SECURITY (6 DIGIT) =====================
// Hash PIN menggunakan SHA-256 (browser built-in crypto API)
async function hashPin(pin) {
  if (!pin || pin.length !== 6 || !/^\d+$/.test(pin)) {
    throw new Error("PIN harus 6 digit angka");
  }
  const encoded = new TextEncoder().encode(pin);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Verify PIN dengan compare hash
async function verifyPin(inputPin, storedHash) {
  try {
    const inputHash = await hashPin(inputPin);
    return inputHash === storedHash;
  } catch (e) {
    return false;
  }
}

// Modal PIN Setup (untuk user baru atau reset PIN)
function showPinSetupModal(username, walletId) {
  return new Promise((resolve) => {
    const modal = document.createElement("div");
    let pinInput = "";
    let displayTimeout = null;
    
    modal.innerHTML = `
    <div style="
      position:fixed;
      inset:0;
      background:rgba(16,25,20,.65);
      backdrop-filter:blur(12px);
      display:flex;
      justify-content:center;
      align-items:center;
      z-index:99999;
      padding:20px;
    ">
      <div style="
        width:100%;
        max-width:420px;
        background:#fff;
        border-radius:28px;
        padding:24px;
      ">
        <div style="text-align:center;">
          <div style="font-size:50px;">🔐</div>
          <h2 style="color:#2f6f4e;">Setup PIN Keamanan</h2>
          <p style="font-size:12px;color:#666;margin-top:8px;">
            Buat PIN 6 digit untuk melindungi akun Anda
          </p>
          <p style="font-size:11px;color:#999;margin-top:4px;">
            PIN akan diminta setiap kali login
          </p>
        </div>
        
        <div id="pinDisplay" style="
          margin-top:20px;
          padding:16px;
          background:#f0faf6;
          border-radius:14px;
          text-align:center;
          font-size:28px;
          letter-spacing:8px;
          font-weight:bold;
          color:#2f6f4e;
          font-family:'Courier New', monospace;
          height:50px;
          display:flex;
          align-items:center;
          justify-content:center;
        ">
          ••••••
        </div>
        
        <div style="
          margin-top:16px;
          display:grid;
          grid-template-columns:repeat(3, 1fr);
          gap:8px;
        " id="pinKeypad">
          <!-- Will be filled with number buttons -->
        </div>
        
        <button id="clearPinBtn" style="
          width:100%;
          margin-top:16px;
          padding:10px;
          border:none;
          border-radius:10px;
          background:#ffebee;
          color:#c62828;
          font-weight:600;
          cursor:pointer;
          font-size:12px;
        ">🗑️ Hapus Semua</button>
        
        <button id="confirmPinBtn" style="
          width:100%;
          margin-top:10px;
          padding:10px;
          border:none;
          border-radius:10px;
          background:#4caf7a;
          color:white;
          font-weight:600;
          cursor:pointer;
          font-size:12px;
        ">✓ Confirm PIN</button>
      </div>
    </div>
    `;
    
    document.body.appendChild(modal);
    
    // Create numeric keypad
    const keypad = modal.querySelector("#pinKeypad");
    for (let i = 0; i <= 9; i++) {
      const btn = document.createElement("button");
      btn.textContent = i;
      btn.style.cssText = `
        padding:16px;
        border:1px solid #e0e0e0;
        border-radius:10px;
        background:#fff;
        color:#2f6f4e;
        font-size:18px;
        font-weight:bold;
        cursor:pointer;
        transition:0.2s;
      `;
      btn.onmouseover = () => btn.style.background = "#f0faf6";
      btn.onmouseout = () => btn.style.background = "#fff";
      btn.onclick = () => {
        if (pinInput.length < 6) {
          pinInput += i;
          updatePinDisplay(true); // Show digit briefly
        }
      };
      keypad.appendChild(btn);
    }
    
    // Backspace button
    const backspaceBtn = document.createElement("button");
    backspaceBtn.textContent = "⌫";
    backspaceBtn.style.cssText = `
      grid-column: 3;
      padding:16px;
      border:1px solid #e0e0e0;
      border-radius:10px;
      background:#fff;
      color:#c62828;
      font-size:18px;
      font-weight:bold;
      cursor:pointer;
      transition:0.2s;
    `;
    backspaceBtn.onmouseover = () => backspaceBtn.style.background = "#ffebee";
    backspaceBtn.onmouseout = () => backspaceBtn.style.background = "#fff";
    backspaceBtn.onclick = () => {
      pinInput = pinInput.slice(0, -1);
      updatePinDisplay(false);
    };
    keypad.appendChild(backspaceBtn);
    
    function updatePinDisplay(showLastDigit = false) {
      const display = modal.querySelector("#pinDisplay");
      
      // Clear previous timeout
      if (displayTimeout) clearTimeout(displayTimeout);
      
      if (showLastDigit && pinInput.length > 0) {
        // Show semua digit sebentar
        display.textContent = pinInput + "•".repeat(6 - pinInput.length);
        
        // Auto-hide ke bullet setelah 0.5 detik
        displayTimeout = setTimeout(() => {
          display.textContent = "•".repeat(pinInput.length) + "•".repeat(6 - pinInput.length);
        }, 500);
      } else {
        // Show semua bullet
        display.textContent = "•".repeat(pinInput.length) + "•".repeat(6 - pinInput.length);
      }
    }
    
    modal.querySelector("#clearPinBtn").onclick = () => {
      pinInput = "";
      updatePinDisplay(false);
    };
    
    modal.querySelector("#confirmPinBtn").onclick = async () => {
      if (pinInput.length !== 6) {
        alert("PIN harus 6 digit! 🔐");
        return;
      }
      
      if (!/^\d+$/.test(pinInput)) {
        alert("PIN hanya boleh angka! 🔐");
        return;
      }
      
      try {
        const pinHash = await hashPin(pinInput);
        document.body.removeChild(modal);
        resolve({ pin: pinInput, pinHash });
      } catch (err) {
        alert("Error setup PIN: " + err.message);
        resolve(null);
      }
    };
  });
}

// Modal Forgot PIN - Instruksi Manual Reset
function showForgotPinModal(onSelesai) {
  const modal = document.createElement("div");
  
  modal.innerHTML = `
  <div style="
    position:fixed;
    inset:0;
    background:rgba(16,25,20,.65);
    backdrop-filter:blur(12px);
    display:flex;
    justify-content:center;
    align-items:center;
    z-index:99999;
    padding:20px;
  ">
    <div style="
      width:100%;
      max-width:480px;
      background:#fff;
      border-radius:28px;
      padding:24px;
      max-height:85vh;
      overflow-y:auto;
    ">
      <div style="text-align:center;">
        <div style="font-size:50px;">🔐❓</div>
        <h2 style="color:#2f6f4e;">Lupa PIN?</h2>
        <p style="font-size:12px;color:#666;margin-top:8px;">
          Hubungi admin untuk reset PIN Anda
        </p>
      </div>
      
      <div style="
        margin-top:20px;
        padding:16px;
        background:#fff3cd;
        border-radius:14px;
        border-left:4px solid #ffc107;
      ">
        <p style="font-size:12px;color:#856404;margin:0;font-weight:600;">
          📝 Informasi Anda:
        </p>
        <p style="font-size:13px;color:#333;margin:8px 0 0 0;font-family:monospace;word-break:break-all;">
          Username: <strong id="forgotPinUsername">-</strong>
        </p>
      </div>
      
      <div style="
        margin-top:16px;
        padding:16px;
        background:#e7f3ff;
        border-radius:14px;
        border-left:4px solid #2196F3;
      ">
        <p style="font-size:12px;color:#1565c0;margin:0;font-weight:600;">
          💬 Hubungi Admin Dengan:
        </p>
        <p style="font-size:12px;color:#333;margin:8px 0 0 0;line-height:1.6;">
          "Halo admin, saya lupa PIN. Username saya: <strong id="forgotPinUsernameMsg">-</strong>"
        </p>
        <p style="font-size:11px;color:#666;margin:8px 0 0 0;font-style:italic;">
          Admin akan mereset PIN Anda dalam beberapa menit.
        </p>
      </div>
      
      <div style="
        margin-top:16px;
        padding:16px;
        background:#f0faf6;
        border-radius:14px;
      ">
        <p style="font-size:12px;color:#2f6f4e;margin:0;font-weight:600;">
          ✓ Setelah Admin Reset:
        </p>
        <ol style="font-size:12px;color:#333;margin:8px 0 0 0;padding-left:20px;">
          <li style="margin:4px 0;">Admin mengirim kode 8 digit (berlaku 1 jam)</li>
          <li style="margin:4px 0;">Tekan tombol "Saya sudah punya kode" di bawah, lalu masukkan kodenya</li>
          <li style="margin:4px 0;">Buat PIN baru saat diminta</li>
          <li style="margin:4px 0;">Selesai! ✓ Kamu langsung masuk</li>
        </ol>
      </div>

      <button id="kodeResetBtn" style="
        width:100%;
        margin-top:16px;
        padding:12px;
        border:none;
        border-radius:14px;
        background:#2f6f4e;
        color:white;
        font-weight:700;
        cursor:pointer;
        font-size:12px;
      ">🔑 Saya sudah punya kode dari admin</button>
      
      <button id="closeForgotPinBtn" style="
        width:100%;
        margin-top:16px;
        padding:12px;
        border:none;
        border-radius:14px;
        background:#4caf7a;
        color:white;
        font-weight:600;
        cursor:pointer;
        font-size:12px;
      ">Mengerti, Tutup</button>
    </div>
  </div>
  `;
  
  document.body.appendChild(modal);
  
  // Get current username dari login modal (store saat login)
  const currentUsername = localStorage.getItem("tof_login_username") || "???";
  modal.querySelector("#forgotPinUsername").textContent = currentUsername;
  modal.querySelector("#forgotPinUsernameMsg").textContent = currentUsername;
  
  modal.querySelector("#closeForgotPinBtn").onclick = () => {
    document.body.removeChild(modal);
  };

  // Lupa PIN otomatis: kode sekali pakai dari admin → PIN baru → langsung masuk
  modal.querySelector("#kodeResetBtn").onclick = async () => {
    const hasil = await showKodeResetModal(localStorage.getItem("tof_login_username") || "");
    if (!hasil) return;
    document.body.removeChild(modal);
    if (onSelesai) onSelesai(hasil);
  };
}

// Modal: masukkan kode reset dari admin, lalu buat PIN baru. Hasil: { profile, session } atau null
function showKodeResetModal(username) {
  return new Promise((resolve) => {
    const modal = document.createElement("div");

    modal.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(16,25,20,.65);backdrop-filter:blur(12px);display:flex;justify-content:center;align-items:center;z-index:100000;padding:20px;">
      <div style="width:100%;max-width:380px;background:#fff;border-radius:28px;padding:24px;">
        <div style="text-align:center;">
          <div style="font-size:50px;">🔑</div>
          <h2 style="color:#2f6f4e;">Kode Reset PIN</h2>
          <p style="font-size:12px;color:#666;margin-top:8px;">
            Masukkan kode 8 digit dari admin untuk akun <strong>${username || "-"}</strong>.
          </p>
        </div>

        <input id="kodeResetInput" type="text" inputmode="numeric" maxlength="9" autocomplete="off" placeholder="1234 5678" style="
          width:100%;margin-top:16px;padding:14px;border:2px solid #cfe8da;border-radius:14px;
          font-size:20px;letter-spacing:4px;text-align:center;box-sizing:border-box;font-family:monospace;" />

        <button id="kodeResetLanjut" style="width:100%;margin-top:16px;padding:12px;border:none;border-radius:14px;background:#4caf7a;color:white;font-weight:700;cursor:pointer;">Lanjut buat PIN baru</button>
        <button id="kodeResetBatal" style="width:100%;margin-top:10px;padding:12px;border:none;border-radius:14px;background:#eee;color:#666;font-weight:600;cursor:pointer;">Batal</button>
      </div>
    </div>
    `;

    document.body.appendChild(modal);

    const input = modal.querySelector("#kodeResetInput");
    const lanjut = modal.querySelector("#kodeResetLanjut");
    input.focus();

    const tutup = (hasil) => {
      if (modal.parentNode) document.body.removeChild(modal);
      resolve(hasil);
    };

    lanjut.onclick = async () => {
      const kode = input.value.replace(/\D/g, "");
      if (kode.length !== 8) {
        alert("Kode terdiri dari 8 digit angka 🌱");
        return;
      }
      if (!username) {
        alert("Username tidak ditemukan, tutup lalu coba masuk lagi 🌱");
        return;
      }

      lanjut.disabled = true;
      lanjut.textContent = "Memeriksa...";

      // Langkah 1: cek kode dulu (tidak menghabiskan kode) supaya salah ketik ketahuan sebelum buat PIN
      const cek = await callTofVault("cek_kode_reset", { username, kode });
      if (!cek.ok) {
        alert(pesanVault(cek));
        lanjut.disabled = false;
        lanjut.textContent = "Lanjut buat PIN baru";
        if (cek.left === 0) tutup(null); // kode sudah hangus, minta admin lagi
        return;
      }

      // Langkah 2: buat PIN baru. Batal di sini = kode tetap berlaku, bisa dicoba lagi
      modal.style.display = "none";
      const setup = await showPinSetupModal(username, null);
      if (!setup) {
        modal.style.display = "";
        lanjut.disabled = false;
        lanjut.textContent = "Lanjut buat PIN baru";
        return;
      }

      const res = await callTofVault("pakai_kode_reset", { username, kode, pin_baru: setup.pin });
      if (!res.ok) {
        alert(pesanVault(res));
        modal.style.display = "";
        lanjut.disabled = false;
        lanjut.textContent = "Lanjut buat PIN baru";
        return;
      }

      tutup({ profile: res.profile, session: res.session });
    };

    modal.querySelector("#kodeResetBatal").onclick = () => tutup(null);
  });
}

// Modal PIN Verify (untuk user yang sudah punya PIN)
function showPinVerifyModal() {
  return new Promise((resolve) => {
    const modal = document.createElement("div");
    let pinInput = "";
    let displayTimeout = null;
    
    modal.innerHTML = `
    <div style="
      position:fixed;
      inset:0;
      background:rgba(16,25,20,.65);
      backdrop-filter:blur(12px);
      display:flex;
      justify-content:center;
      align-items:center;
      z-index:99999;
      padding:20px;
    ">
      <div style="
        width:100%;
        max-width:420px;
        background:#fff;
        border-radius:28px;
        padding:24px;
      ">
        <div style="text-align:center;">
          <div style="font-size:50px;">🔑</div>
          <h2 style="color:#2f6f4e;">Verifikasi PIN</h2>
          <p style="font-size:12px;color:#666;margin-top:8px;">
            Masukkan PIN 6 digit Anda
          </p>
        </div>
        
        <div id="pinDisplay" style="
          margin-top:20px;
          padding:16px;
          background:#f0faf6;
          border-radius:14px;
          text-align:center;
          font-size:28px;
          letter-spacing:8px;
          font-weight:bold;
          color:#2f6f4e;
          font-family:'Courier New', monospace;
          height:50px;
          display:flex;
          align-items:center;
          justify-content:center;
        ">
          ••••••
        </div>
        
        <div style="
          margin-top:16px;
          display:grid;
          grid-template-columns:repeat(3, 1fr);
          gap:8px;
        " id="pinKeypad">
          <!-- Will be filled with number buttons -->
        </div>
        
        <button id="clearPinBtn" style="
          width:100%;
          margin-top:16px;
          padding:10px;
          border:none;
          border-radius:10px;
          background:#ffebee;
          color:#c62828;
          font-weight:600;
          cursor:pointer;
          font-size:12px;
        ">🗑️ Hapus Semua</button>
        
        <button id="submitPinBtn" style="
          width:100%;
          margin-top:10px;
          padding:10px;
          border:none;
          border-radius:10px;
          background:#4caf7a;
          color:white;
          font-weight:600;
          cursor:pointer;
          font-size:12px;
        ">✓ Verifikasi PIN</button>
        
        <button id="forgotPinBtn" style="
          width:100%;
          margin-top:8px;
          padding:8px;
          border:none;
          border-radius:10px;
          background:#fff3cd;
          color:#856404;
          font-weight:600;
          cursor:pointer;
          font-size:11px;
        ">❓ Lupa PIN?</button>
        
        <button id="cancelBtn" style="
          width:100%;
          margin-top:10px;
          padding:10px;
          border:none;
          border-radius:10px;
          background:#eee;
          color:#666;
          font-weight:600;
          cursor:pointer;
          font-size:12px;
        ">Batal</button>
      </div>
    </div>
    `;
    
    document.body.appendChild(modal);
    
    // Create numeric keypad
    const keypad = modal.querySelector("#pinKeypad");
    for (let i = 0; i <= 9; i++) {
      const btn = document.createElement("button");
      btn.textContent = i;
      btn.style.cssText = `
        padding:16px;
        border:1px solid #e0e0e0;
        border-radius:10px;
        background:#fff;
        color:#2f6f4e;
        font-size:18px;
        font-weight:bold;
        cursor:pointer;
        transition:0.2s;
      `;
      btn.onmouseover = () => btn.style.background = "#f0faf6";
      btn.onmouseout = () => btn.style.background = "#fff";
      btn.onclick = () => {
        if (pinInput.length < 6) {
          pinInput += i;
          updatePinDisplay(true); // Show digit briefly
        }
      };
      keypad.appendChild(btn);
    }
    
    // Backspace button
    const backspaceBtn = document.createElement("button");
    backspaceBtn.textContent = "⌫";
    backspaceBtn.style.cssText = `
      grid-column: 3;
      padding:16px;
      border:1px solid #e0e0e0;
      border-radius:10px;
      background:#fff;
      color:#c62828;
      font-size:18px;
      font-weight:bold;
      cursor:pointer;
      transition:0.2s;
    `;
    backspaceBtn.onmouseover = () => backspaceBtn.style.background = "#ffebee";
    backspaceBtn.onmouseout = () => backspaceBtn.style.background = "#fff";
    backspaceBtn.onclick = () => {
      pinInput = pinInput.slice(0, -1);
      updatePinDisplay(false);
    };
    keypad.appendChild(backspaceBtn);
    
    function updatePinDisplay(showLastDigit = false) {
      const display = modal.querySelector("#pinDisplay");
      
      // Clear previous timeout
      if (displayTimeout) clearTimeout(displayTimeout);
      
      if (showLastDigit && pinInput.length > 0) {
        // Show semua digit sebentar
        display.textContent = pinInput + "•".repeat(6 - pinInput.length);
        
        // Auto-hide ke bullet setelah 0.5 detik
        displayTimeout = setTimeout(() => {
          display.textContent = "•".repeat(pinInput.length) + "•".repeat(6 - pinInput.length);
        }, 500);
      } else {
        // Show semua bullet
        display.textContent = "•".repeat(pinInput.length) + "•".repeat(6 - pinInput.length);
      }
    }
    
    modal.querySelector("#clearPinBtn").onclick = () => {
      pinInput = "";
      updatePinDisplay(false);
    };
    
    modal.querySelector("#submitPinBtn").onclick = () => {
      if (pinInput.length !== 6) {
        alert("PIN harus 6 digit! 🔐");
        return;
      }
      
      if (!/^\d+$/.test(pinInput)) {
        alert("PIN hanya boleh angka! 🔐");
        return;
      }
      
      document.body.removeChild(modal);
      resolve({ pin: pinInput });
    };
    
    modal.querySelector("#forgotPinBtn").onclick = () => {
      showForgotPinModal((hasil) => {
        // Reset lewat kode berhasil: tutup modal PIN dan teruskan hasilnya ke connectWallet
        if (modal.parentNode) document.body.removeChild(modal);
        resolve({ resetSelesai: hasil });
      });
    };
    
    modal.querySelector("#cancelBtn").onclick = () => {
      document.body.removeChild(modal);
      resolve(null);
    };
  });
}

// ===================== WALLET =====================
// [TIDAK DIPAKAI LAGI] Alur lama: PIN dicocokkan di browser memakai pin_hash dari tabel profiles.
// Dipertahankan hanya sebagai arsip; alur baru ada di connectWallet() di bawah (PIN dicek di server).
async function connectWalletLama() {
  return new Promise((resolve) => {
    // STEP 1: Login Modal (Username + Password)
    showLoginModal().then(async (credentials) => {
      if (!credentials) {
        resolve(null);
        return;
      }

      // Login normal cukup username + PIN. Wallet baru diminta nanti (askWalletAddress)
      // hanya saat membuat PIN: daftar baru atau akun lama yang belum punya PIN.
      const { username } = credentials;
      let password = "";
      
      // Validasi wallet address dipindah ke askWalletAddress() (hanya saat buat PIN)

      // STEP 2: Cek user di database (username + password/id cocok)
      // Username tidak peka huruf besar/kecil (karakter \, % dan _ di-escape agar bukan wildcard)
      const { data: existingRows, error: queryError } = await supabaseClient
        .from("profiles")
        .select("*")
        .ilike("username", username.replace(/[\\%_]/g, '\\$&'))
        .limit(2);

      // Kalau ada 2 username yang beda huruf besar/kecil, utamakan yang persis sama
      const existingUser = existingRows
        ? (existingRows.find(r => r.username === username) || (existingRows.length === 1 ? existingRows[0] : null))
        : null;

      if (queryError) {
        alert("Error verifikasi: " + queryError.message);
        resolve(null);
        return;
      }

      // Username ambigu (beberapa username hanya beda huruf besar/kecil & tidak ada yang persis sama)
      if (!existingUser && existingRows && existingRows.length > 1) {
        alert("Username ambigu, tulis persis sama dengan saat daftar 🌱");
        resolve(null);
        return;
      }

      // CASE 1: User sudah terdaftar
      if (existingUser) {
        // Akun yang SUDAH punya PIN: cukup username + PIN (tanpa wallet).
        // Akun lama yang BELUM punya PIN: wallet diminta sekali, harus cocok dengan akun.
        if (!existingUser.pin_hash || existingUser.pin_hash === '') {
          password = await askWalletAddress(
            existingUser.username,
            "Akun ini belum punya PIN. Masukkan Alamat Wallet-mu sekali untuk membuat PIN pertama."
          );
          if (!password) {
            resolve(null);
            return;
          }
          if (existingUser.id !== password) {
            alert("Username atau Password salah ❌");
            resolve(null);
            return;
          }
        }

        // STEP 3: Cek PIN hash
        const pinHashKey = `tof_pin_hash_${existingUser.id}`;
        let pinHashFromDB = existingUser.pin_hash; // From database
        let savedPinHash = localStorage.getItem(pinHashKey); // From localStorage

        // SCENARIO: User sudah ada tapi belum setup PIN (migration case)
        if (!pinHashFromDB || pinHashFromDB === '') {
          // Wajib setup PIN sebelum login
          const pinSetupResult = await showPinSetupModal(username, existingUser.id);
          if (!pinSetupResult) {
            resolve(null);
            return;
          }

          // Simpan PIN hash ke DATABASE
          const { error: updateError } = await supabaseClient
            .from("profiles")
            .update({ pin_hash: pinSetupResult.pinHash })
            .eq("id", existingUser.id);

          if (updateError) {
            alert("Error menyimpan PIN: " + updateError.message);
            resolve(null);
            return;
          }

          // Simpan juga ke localStorage
          localStorage.setItem(pinHashKey, pinSetupResult.pinHash);
        } 
        // SCENARIO: User sudah ada dan sudah setup PIN
        else {
          // Verifikasi PIN
          const pinResult = await showPinVerifyModal();
          if (!pinResult) {
            resolve(null);
            return;
          }

          // Verify PIN dengan DB hash (atau localStorage jika ada)
          const hashToCompare = pinHashFromDB || savedPinHash;
          const isPinValid = await verifyPin(pinResult.pin, hashToCompare);
          
          if (!isPinValid) {
            alert("PIN salah ❌");
            resolve(null);
            return;
          }

          // Update localStorage dengan hash dari DB (untuk sync device)
          localStorage.setItem(pinHashKey, pinHashFromDB);
        }

        // Login berhasil
        currentWallet = existingUser.id;
        localStorage.setItem("tof_wallet", existingUser.id);
        // Simpan username versi database (huruf besar/kecil sesuai aslinya)
        localStorage.setItem("tof_login_username", existingUser.username);

        await syncProfile(existingUser.id);
        updateWalletUI();
        renderProfile();

        showWelcomePopup();
        resolve(existingUser.id);
        return;
      }

      // CASE 2: User belum terdaftar - register baru
      // Wallet diminta di sini (saat buat PIN akun baru), jadi ID akun
      password = await askWalletAddress(
        username,
        "Username belum terdaftar. Untuk daftar, masukkan Alamat Wallet Algorand-mu (jadi ID akunmu)."
      );
      if (!password) {
        resolve(null);
        return;
      }
      const pinSetupResult = await showPinSetupModal(username, password);
      if (!pinSetupResult) {
        resolve(null);
        return;
      }

      // Create profile baru dengan all fields + PIN hash
      const { error: insertError } = await supabaseClient
        .from("profiles")
        .insert([
          {
            id: password,
            username: username,
            pin_hash: pinSetupResult.pinHash, // Simpan PIN hash ke DB
            xp: 0,
            saldo_tof: 0,
            level: 1,
            power: 0,
            avatar_url: "https://www.tofarmer.xyz/aset/favicon.png",
            compost_level: 0,
            fertilizer_count: 0,
            water_stock: 100
          }
        ]);

      if (insertError) {
        console.log(insertError);
        alert("Gagal daftar: " + insertError.message);
        resolve(null);
        return;
      }

      // Simpan PIN hash ke localStorage
      const pinHashKey = `tof_pin_hash_${password}`;
      localStorage.setItem(pinHashKey, pinSetupResult.pinHash);

      // Login berhasil
      currentWallet = password;
      localStorage.setItem("tof_wallet", password);

      await syncProfile(password);
      updateWalletUI();
      renderProfile();

      showWelcomePopup();
      resolve(password);
    });
  });
}

// ===================== WALLET (alur baru: PIN diverifikasi di SERVER) =====================
// Semua pengecekan PIN, pendaftaran, dan brankas frasa lewat Edge Function "tof-vault".
async function callTofVault(action, body = {}) {
  try {
    const { data, error } = await supabaseClient.functions.invoke("tof-vault", {
      body: { action, ...body }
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

function pesanVault(res) {
  switch (res.error) {
    case "not_found": return "Username belum terdaftar. Tekan 'Daftar Baru' ya 🌱";
    case "bad_pin": return "PIN salah ❌ (sisa percobaan: " + (res.left ?? "?") + ")";
    case "bad_pin_format": return "PIN harus 6 digit angka 🌱";
    case "locked": return "Terlalu banyak salah PIN 🔒 Coba lagi " + (res.retry_min || 15) + " menit lagi.";
    case "username_taken": return "Username sudah dipakai, pilih yang lain 🌱";
    case "bad_username": return "Username 3–30 karakter: huruf, angka, atau garis bawah (_) saja 🌱";
    case "wallet_taken": return "Alamat wallet ini sudah terdaftar ❌";
    case "bad_wallet": return "Alamat Wallet tidak valid / bukan Algorand 😄";
    case "bad_mnemonic": return "Frasa tidak valid (harus 25 kata yang benar) 😄";
    case "ambiguous": return "Username ambigu, tulis persis sama dengan saat daftar 🌱";
    case "reset_required": return "Akun ini punya brankas frasa, PIN-nya harus direset admin dulu 🔒";
    case "wallet_mismatch": return "Username atau Password salah ❌";
    case "already_has_pin": return "Akun ini sudah punya PIN, silakan login biasa 🌱";
    case "kode_tidak_valid": return "Kode salah atau sudah tidak berlaku ❌" + (res.left !== undefined ? " (sisa percobaan: " + res.left + ")" : "") + " Kalau sudah 5x salah atau lewat 1 jam, minta kode baru ke admin.";
    case "pin_baru_sama_publik": return "PIN baru ini tidak bisa dipakai, coba PIN 6 digit yang lain 🌱";
    case "target_pengurus": return "Akun pengurus tidak bisa direset lewat jalur ini.";
    case "tidak_bisa_diri_sendiri": return "Tidak bisa mereset akun sendiri.";
    case "bukan_admin": return "Akun ini bukan pengurus.";
    case "network": return "Koneksi bermasalah, coba lagi ya 🌱";
    default: return "Gagal: " + (res.error || "tidak diketahui");
  }
}

// Dipakai setelah login / daftar berhasil
async function selesaiLoginWallet(profile, session) {
  currentWallet = profile.id;
  localStorage.setItem("tof_wallet", profile.id);
  // Simpan username versi database (huruf besar/kecil sesuai aslinya)
  localStorage.setItem("tof_login_username", profile.username);
  // [LOGIN SERAGAM] token sesi bertanda tangan dari server: dipakai Scan, Jurnal, Tracker, dll. tanpa minta PIN lagi
  if (session && session.token) {
    localStorage.setItem("tof_session", JSON.stringify({ id: profile.id, token: session.token, exp: session.exp }));
  } else {
    localStorage.removeItem("tof_session");
  }

  await syncProfile(profile.id);
  updateWalletUI();
  renderProfile();

  showWelcomePopup();
}

async function connectWallet() {
  const credentials = await showLoginModal();
  if (!credentials) return null;

  const { username, mode } = credentials;

  const cek = await callTofVault("check", { username });
  if (!cek.ok) {
    alert(pesanVault(cek));
    return null;
  }

  // ---------- DAFTAR BARU ----------
  if (mode === "register") {
    if (cek.exists) {
      alert(pesanVault({ error: "username_taken" }));
      return null;
    }
    // Penjelasan eksperimen WAJIB dibaca dulu sebelum mengisi data pendaftaran
    const paham = await showDisclaimerDaftarModal();
    if (!paham) return null;
    return await daftarBaru(username);
  }

  // ---------- MASUK ----------
  if (!cek.exists) {
    alert(pesanVault({ error: "not_found" }));
    return null;
  }

  const namaAsli = cek.username;
  localStorage.setItem("tof_login_username", namaAsli); // untuk modal lupa PIN

  // Akun lama yang belum punya PIN: wallet diminta sekali, lalu buat PIN
  if (!cek.has_pin) {
    const wallet = await askWalletAddress(
      namaAsli,
      "Akun ini belum punya PIN. Masukkan Alamat Wallet-mu sekali untuk membuat PIN pertama."
    );
    if (!wallet) return null;

    const setup = await showPinSetupModal(namaAsli, wallet);
    if (!setup) return null;

    const res = await callTofVault("set_pin", { username: namaAsli, wallet, pin: setup.pin });
    if (!res.ok) {
      alert(pesanVault(res));
      return null;
    }

    await selesaiLoginWallet(res.profile, res.session);
    return res.profile.id;
  }

  // Akun yang sudah punya PIN: cukup username + PIN
  const pinResult = await showPinVerifyModal();
  if (!pinResult) return null;

  // Lupa PIN → kode reset dari admin berhasil dipakai: sudah punya PIN baru + sesi, langsung masuk
  if (pinResult.resetSelesai) {
    await selesaiLoginWallet(pinResult.resetSelesai.profile, pinResult.resetSelesai.session);
    return pinResult.resetSelesai.profile.id;
  }

  const res = await callTofVault("login", { username: namaAsli, pin: pinResult.pin });
  if (!res.ok) {
    alert(pesanVault(res));
    return null;
  }

  await selesaiLoginWallet(res.profile, res.session);
  return res.profile.id;
}

// Modal: penjelasan bahwa ToFarmer masih eksperimen (wajib dipahami sebelum daftar)
function showDisclaimerDaftarModal() {
  return new Promise((resolve) => {
    const modal = document.createElement("div");

    modal.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(16,25,20,.65);backdrop-filter:blur(12px);display:flex;justify-content:center;align-items:center;z-index:99999;padding:20px;">
      <div style="width:100%;max-width:420px;max-height:90vh;overflow-y:auto;background:#fff;border-radius:28px;padding:24px;">
        <div style="text-align:center;">
          <div style="font-size:50px;">🌱</div>
          <h2 style="color:#2f6f4e;">Sebelum Daftar</h2>
          <p style="font-size:12px;color:#666;margin-top:8px;">
            Baca sebentar ya, supaya tidak salah paham.
          </p>
        </div>

        <div style="margin-top:16px;font-size:12px;line-height:1.6;color:#555;">
          <p style="margin:0 0 10px;">
            <b>ToFarmer adalah proyek eksperimen</b> yang masih dalam tahap belajar dan pengembangan. Ini belum produk matang.
          </p>
          <ul style="margin:0;padding-left:18px;">
            <li style="margin:4px 0;">Bukan bank, layanan keuangan, atau ajakan investasi. Tidak ada janji keuntungan apa pun.</li>
            <li style="margin:4px 0;">Poin, saldo, dan fitur dompet hanya bersifat percobaan, tidak ada jaminan nilai maupun kelangsungannya.</li>
            <li style="margin:4px 0;">Dompet dibuatkan otomatis di belakang layar. Fungsinya sebagai alat hitung TOF (koin asa kita), tidak perlu kamu urus sendiri.</li>
            <li style="margin:4px 0;">Fitur dan data bisa berubah, direset, atau dihapus sewaktu-waktu.</li>
            <li style="margin:4px 0;">Jangan memasukkan data pribadi yang sensitif, dan jangan menyimpan dana yang tidak siap hilang.</li>
            <li style="margin:4px 0;">Pendaftaran terutama untuk yang memang ingin ikut mencoba dan belajar bersama.</li>
          </ul>
        </div>

        <label style="display:flex;gap:8px;align-items:flex-start;margin-top:16px;font-size:12px;color:#2f6f4e;font-weight:600;cursor:pointer;">
          <input id="disclaimerCek" type="checkbox" style="margin-top:2px;" />
          <span>Saya mengerti ToFarmer masih eksperimen dan ikut atas kesadaran sendiri.</span>
        </label>

        <button id="disclaimerLanjut" disabled style="width:100%;margin-top:16px;padding:12px;border:none;border-radius:14px;background:#4caf7a;color:white;font-weight:700;cursor:pointer;opacity:.45;">Saya paham, lanjut daftar 🌱</button>
        <button id="disclaimerBatal" style="width:100%;margin-top:10px;padding:12px;border:none;border-radius:14px;background:#eee;color:#666;font-weight:600;cursor:pointer;">🐐 Batal</button>
      </div>
    </div>
    `;

    document.body.appendChild(modal);

    const cek = modal.querySelector("#disclaimerCek");
    const lanjut = modal.querySelector("#disclaimerLanjut");

    cek.onchange = () => {
      lanjut.disabled = !cek.checked;
      lanjut.style.opacity = cek.checked ? "1" : ".45";
    };

    lanjut.onclick = () => {
      if (!cek.checked) return;
      document.body.removeChild(modal);
      resolve(true);
    };

    modal.querySelector("#disclaimerBatal").onclick = () => {
      document.body.removeChild(modal);
      resolve(false);
    };
  });
}

// Pendaftaran: dompet otomatis (frasa ditampilkan dulu, lalu dititipkan terenkripsi di server)
// atau dompet sendiri (Pera/Defly)
// true = pendaftar tidak diberi pilihan; dompet dibuat otomatis di belakang layar
// dan frasanya langsung dititipkan ke brankas (tanpa layar frasa). Ubah ke false untuk memunculkan pilihan Pera/Defly lagi.
const DAFTAR_DOMPET_OTOMATIS_SAJA = true;

async function daftarBaru(username) {
  const pilihan = DAFTAR_DOMPET_OTOMATIS_SAJA ? "otomatis" : await showPilihDompetModal(username);
  if (!pilihan) return null;

  let wallet = null;
  let mnemonic = null;

  if (pilihan === "sendiri") {
    wallet = await askWalletAddress(username, "Masukkan Alamat Wallet Algorand-mu (jadi ID akunmu).");
    if (!wallet) return null;
  } else {
    const akun = algosdk.generateAccount();
    wallet = String(akun.addr);
    mnemonic = algosdk.secretKeyToMnemonic(akun.sk);
  }

  const setup = await showPinSetupModal(username, wallet);
  if (!setup) return null;

  // Dompet otomatis: frasa WAJIB ditampilkan & dikonfirmasi sebelum akun dibuat
  if (mnemonic && !DAFTAR_DOMPET_OTOMATIS_SAJA) {
    const lanjut = await showFrasaModal(mnemonic, wallet);
    if (!lanjut) return null; // batal → tidak ada akun yang dibuat
  }

  const res = await callTofVault("register", {
    username,
    pin: setup.pin,
    ...(mnemonic ? { mnemonic } : { wallet })
  });
  mnemonic = null;

  if (!res.ok) {
    alert(pesanVault(res));
    return null;
  }

  await selesaiLoginWallet(res.profile, res.session);
  return res.profile.id;
}

// Modal: pilih dompet otomatis atau dompet sendiri
function showPilihDompetModal(username) {
  return new Promise((resolve) => {
    const modal = document.createElement("div");

    modal.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(16,25,20,.65);backdrop-filter:blur(12px);display:flex;justify-content:center;align-items:center;z-index:99999;padding:20px;">
      <div style="width:100%;max-width:420px;background:#fff;border-radius:28px;padding:24px;">
        <div style="text-align:center;">
          <div style="font-size:50px;">🌱</div>
          <h2 style="color:#2f6f4e;">Daftar Warga Baru</h2>
          <p id="pilihDompetMsg" style="font-size:12px;color:#666;margin-top:8px;"></p>
        </div>
        <button id="dompetOtomatis" style="width:100%;margin-top:20px;padding:14px;border:none;border-radius:14px;background:#4caf7a;color:white;font-weight:700;cursor:pointer;">✨ Buatkan dompet otomatis</button>
        <p style="font-size:11px;color:#999;margin:6px 4px 0;text-align:center;">Disarankan untuk pemula. Frasa 25 kata ditampilkan sekali, dan dititipkan terenkripsi di server ToFarmer.</p>
        <button id="dompetSendiri" style="width:100%;margin-top:14px;padding:12px;border:2px solid #4caf7a;border-radius:14px;background:#fff;color:#2f6f4e;font-weight:700;cursor:pointer;">Saya sudah punya dompet (Pera/Defly)</button>
        <button id="dompetBatal" style="width:100%;margin-top:10px;padding:12px;border:none;border-radius:14px;background:#eee;color:#666;font-weight:600;cursor:pointer;">🐐 Batal</button>
      </div>
    </div>
    `;

    document.body.appendChild(modal);
    modal.querySelector("#pilihDompetMsg").textContent = "Halo @" + username + "! Pilih cara punya dompet:";

    const tutup = (hasil) => {
      document.body.removeChild(modal);
      resolve(hasil);
    };

    modal.querySelector("#dompetOtomatis").onclick = () => tutup("otomatis");
    modal.querySelector("#dompetSendiri").onclick = () => tutup("sendiri");
    modal.querySelector("#dompetBatal").onclick = () => tutup(null);
  });
}

// Modal: tampilkan frasa 25 kata (wajib dikonfirmasi tersimpan) — tampilan ringkas.
// Pengelolaan frasa selanjutnya ada di halaman Dompet (👛 di profil).
function showFrasaModal(mnemonic, wallet) {
  return new Promise((resolve) => {
    const modal = document.createElement("div");

    modal.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(16,25,20,.45);display:flex;justify-content:center;align-items:center;z-index:99999;padding:14px;">
      <div style="width:100%;max-width:340px;max-height:92vh;overflow:auto;background:#fff;border-radius:18px;padding:16px;box-sizing:border-box;box-shadow:0 12px 32px rgba(0,0,0,.2);font-family:Inter,sans-serif;">
        <div style="font-size:15px;font-weight:700;color:#2f6f4e;">Simpan frasa dompetmu</div>
        <div style="font-size:11px;color:#777;margin-top:3px;line-height:1.4;">25 kata ini adalah kunci dompetmu. Catat di tempat aman, jangan dibagikan ke siapa pun.</div>
        <div id="frasaGrid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:10px;"></div>
        <div id="frasaAddr" style="font-size:9px;word-break:break-all;color:#aaa;margin-top:8px;"></div>
        <div style="display:flex;gap:6px;margin-top:10px;">
          <button id="frasaSalin" style="flex:1;padding:7px;border:1px solid #d5e6db;border-radius:9px;background:#fff;color:#2f6f4e;font-size:11px;font-weight:600;cursor:pointer;">Salin</button>
          <button id="frasaUnduh" style="flex:1;padding:7px;border:1px solid #d5e6db;border-radius:9px;background:#fff;color:#2f6f4e;font-size:11px;font-weight:600;cursor:pointer;">Unduh</button>
        </div>
        <label style="display:flex;gap:7px;align-items:flex-start;margin-top:11px;font-size:11px;color:#444;cursor:pointer;">
          <input type="checkbox" id="frasaCek" style="margin-top:1px;" />
          <span>Sudah saya simpan di tempat yang aman</span>
        </label>
        <button id="frasaLanjut" disabled style="width:100%;margin-top:10px;padding:10px;border:none;border-radius:11px;background:#4caf7a;color:white;font-size:13px;font-weight:700;cursor:pointer;opacity:.45;">Lanjut daftar</button>
        <button id="frasaBatal" style="width:100%;margin-top:4px;padding:7px;border:none;background:none;color:#999;font-size:11px;cursor:pointer;">Batal</button>
        <div style="font-size:10px;color:#aaa;margin-top:4px;text-align:center;line-height:1.4;">Cadangan terenkripsi juga disimpan di server. Kelola di menu Dompet 👛 pada profilmu.</div>
      </div>
    </div>
    `;

    document.body.appendChild(modal);

    const grid = modal.querySelector("#frasaGrid");
    mnemonic.split(" ").forEach((kata, i) => {
      const sel = document.createElement("div");
      sel.style.cssText = "background:#f4f8f5;border-radius:7px;padding:5px 6px;font-size:11px;color:#1c2b22;white-space:nowrap;";
      const no = document.createElement("span");
      no.style.cssText = "color:#aab;font-size:9px;margin-right:3px;";
      no.textContent = (i + 1);
      sel.appendChild(no);
      sel.appendChild(document.createTextNode(kata));
      grid.appendChild(sel);
    });
    modal.querySelector("#frasaAddr").textContent = wallet;

    const cek = modal.querySelector("#frasaCek");
    const lanjut = modal.querySelector("#frasaLanjut");
    cek.onchange = () => {
      lanjut.disabled = !cek.checked;
      lanjut.style.opacity = cek.checked ? "1" : ".45";
    };

    modal.querySelector("#frasaSalin").onclick = async () => {
      try {
        await navigator.clipboard.writeText(mnemonic);
        alert("Frasa disalin. Simpan di tempat aman, lalu hapus dari clipboard/chat ya.");
      } catch {
        alert("Gagal menyalin, catat manual saja ya.");
      }
    };

    modal.querySelector("#frasaUnduh").onclick = () => {
      const teks = "ToFarmer - Frasa Dompet Algorand\nAlamat: " + wallet + "\nFrasa (25 kata):\n" + mnemonic + "\n\nJANGAN DIBAGIKAN KE SIAPA PUN.\n";
      const url = URL.createObjectURL(new Blob([teks], { type: "text/plain" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = "tofarmer-frasa-dompet.txt";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };

    const tutup = (hasil) => {
      grid.innerHTML = "";
      document.body.removeChild(modal);
      resolve(hasil);
    };

    lanjut.onclick = () => {
      if (cek.checked) tutup(true);
    };

    modal.querySelector("#frasaBatal").onclick = () => {
      if (confirm("Batal daftar? Dompet ini tidak akan disimpan dan frasanya tidak berlaku.")) {
        tutup(null);
      }
    };
  });
}

// Modal Alamat Wallet — hanya muncul saat membuat PIN (daftar baru / akun lama tanpa PIN)
function askWalletAddress(username, pesan) {
  return new Promise((resolve) => {
    const modal = document.createElement("div");

    modal.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(16,25,20,.65);backdrop-filter:blur(12px);display:flex;justify-content:center;align-items:center;z-index:99999;padding:20px;">
      <div style="width:100%;max-width:420px;background:#fff;border-radius:28px;padding:24px;">
        <div style="text-align:center;">
          <div style="font-size:50px;">🔑</div>
          <h2 style="color:#2f6f4e;">Alamat Wallet</h2>
          <p id="walletAskMsg" style="font-size:12px;color:#666;margin-top:8px;"></p>
        </div>
        <input id="walletAskInput" placeholder="Alamat Wallet Algorand" autocomplete="off" style="width:100%;margin-top:20px;padding:14px;border-radius:14px;border:1px solid #ddd;box-sizing:border-box;" />
        <button id="walletAskOk" style="width:100%;margin-top:16px;padding:12px;border:none;border-radius:14px;background:#4caf7a;color:white;font-weight:600;cursor:pointer;">Lanjut Buat PIN 🚀</button>
        <button id="walletAskCancel" style="width:100%;margin-top:10px;padding:12px;border:none;border-radius:14px;background:#eee;color:#666;font-weight:600;cursor:pointer;">🐐 Batal</button>
      </div>
    </div>
    `;

    document.body.appendChild(modal);
    modal.querySelector("#walletAskMsg").textContent = pesan || "";
    modal.querySelector("#walletAskInput").focus();

    const tutup = (hasil) => {
      document.body.removeChild(modal);
      resolve(hasil);
    };

    modal.querySelector("#walletAskOk").onclick = () => {
      const address = modal.querySelector("#walletAskInput").value.trim();

      if (!address) {
        alert("Alamat Wallet wajib diisi 🌱");
        return;
      }

      // Validasi wallet address
      try {
        const decoded = algosdk.decodeAddress(address);
        if (!decoded) throw new Error("Wallet tidak valid");
      } catch {
        alert("Alamat Wallet tidak valid / bukan Algorand 😄");
        return;
      }

      tutup(address);
    };

    modal.querySelector("#walletAskCancel").onclick = () => tutup(null);
  });
}

// Modal Login (Username + PIN)
function showLoginModal() {
  return new Promise((resolve) => {
    const modal = document.createElement("div");

    modal.innerHTML = `
    <div style="
      position:fixed;
      inset:0;
      background:rgba(16,25,20,.65);
      backdrop-filter:blur(12px);
      display:flex;
      justify-content:center;
      align-items:center;
      z-index:99999;
      padding:20px;
    ">
      <div style="
        width:100%;
        max-width:420px;
        background:#fff;
        border-radius:28px;
        padding:24px;
      ">
        <div style="text-align:center;">
          <div style="font-size:50px;">🌿</div>
          <h2 style="color:#2f6f4e;">Login/Daftar ToFarmer</h2>
          <p style="font-size:12px;color:#666;margin-top:8px;">
            Masuk cukup dengan Username + PIN (huruf besar/kecil bebas)
          </p>
          <p style="font-size:11px;color:#999;margin-top:4px;">
            Belum punya akun? Ketik username pilihanmu, lalu tekan Daftar Baru 🌱
          </p>
        </div>

        <input id="loginUsername" placeholder="Username" style="width:100%;margin-top:20px;padding:14px;border-radius:14px;border:1px solid #ddd;box-sizing:border-box;" />
        
        <button id="loginBtn" style="width:100%;margin-top:16px;padding:12px;border:none;border-radius:14px;background:#4caf7a;color:white;font-weight:600;cursor:pointer;">Masuk ke Ladang 🚀</button>
        <button id="registerBtn" style="width:100%;margin-top:10px;padding:12px;border:2px solid #4caf7a;border-radius:14px;background:#fff;color:#2f6f4e;font-weight:700;cursor:pointer;">🌱 Daftar Baru</button>
        <button id="cancelBtn" style="width:100%;margin-top:10px;padding:12px;border:none;border-radius:14px;background:#eee;color:#666;font-weight:600;cursor:pointer;">🐐 Batal</button>
      </div>
    </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector("#loginBtn").onclick = () => {
      const username = document.getElementById("loginUsername").value.trim();

      if (!username) {
        alert("Username wajib diisi 🌱");
        return;
      }

      // Simpan username untuk forgot PIN modal nanti
      localStorage.setItem("tof_login_username", username);
      
      document.body.removeChild(modal);
      resolve({ username, mode: "login" });
    };

    modal.querySelector("#registerBtn").onclick = () => {
      const username = document.getElementById("loginUsername").value.trim();

      if (!username) {
        alert("Ketik dulu username pilihanmu 🌱");
        return;
      }

      if (!/^[A-Za-z0-9_]{3,30}$/.test(username)) {
        alert("Username 3–30 karakter: huruf, angka, atau garis bawah (_) saja 🌱");
        return;
      }

      document.body.removeChild(modal);
      resolve({ username, mode: "register" });
    };

    modal.querySelector("#cancelBtn").onclick = () => {
      document.body.removeChild(modal);
      resolve(null);
    };
  });
}

function showWelcomePopup() {
  const modal = document.createElement("div")
  modal.innerHTML = `
  <div style="position:fixed;inset:0;background:rgba(16,25,20,.6);backdrop-filter:blur(10px);display:flex;justify-content:center;align-items:center;z-index:99999;">
    <div style="background:linear-gradient(180deg,#ffffff,#f3f8f4);padding:26px;border-radius:26px;text-align:center;max-width:380px;width:100%;box-shadow:0 20px 60px rgba(47,111,78,.25);border:1px solid rgba(76,175,122,.15);">
      <div style="font-size:55px;">🌿🎉</div>
      <h2 style="color:#2f6f4e;">Ladang Terbuka!</h2>
      <p style="color:#6f7f76;font-size:13px;margin:10px 0 20px;">Selamat datang di ToFarmer.<br>Dari kopi → ide → aksi → panen 🚀</p>
      <button onclick="this.parentElement.parentElement.remove()" style="width:100%;padding:12px;border:none;border-radius:14px;background:linear-gradient(90deg,#4caf7a,#c9a227);color:white;font-weight:bold;cursor:pointer;">Siap Panen Ide 🌱</button>
    </div>
  </div>
  `
  document.body.appendChild(modal)
}

function logoutWallet() {
  const yakin = confirm("Yakin ingin meninggalkan ladang? 🌱");
  if (!yakin) return;

  currentWallet = null
  currentProfile = null
  localStorage.removeItem("tof_wallet")
  localStorage.removeItem("tof_user_id")
  localStorage.removeItem("tof_session")      // [LOGIN SERAGAM]
  localStorage.removeItem("tof_user_session") // [LOGIN SERAGAM]
  updateWalletUI()
  renderProfile()
  window.location.href = 'index.html'; 
}


// ===================== UI & PROFILE SYNC =====================
function updateWalletUI() {
  const btn = document.querySelector("button[onclick='connectWallet()']")
  const editBtn = document.getElementById("editAvatarBtn")

  if (!btn) return

  if (currentWallet) {
    // 1. Teks jika petani SUDAH LOGIN / CONNECT
    btn.innerText = "🚪 LOGOUT"
    btn.style.background = "#4caf7a"
    btn.onclick = logoutWallet
    if (editBtn) editBtn.style.visibility = "visible"
  } else {
    // 2. Teks jika petani BELUM LOGIN (Ini yang Anda tanyakan 😎)
    btn.innerText = "🔑 MASUK / DAFTAR 🌿"
    btn.style.background = ""
    btn.onclick = connectWallet
    if (editBtn) editBtn.style.visibility = "hidden"
  }
}

async function syncProfile(wallet) {
  const { data, error } = await supabaseClient
    .from("profiles")
    .select("*")
    .eq("id", wallet)
    .maybeSingle()

  if (error) {
    console.log(error)
    return
  }

  if (!data) {
    alert("Wallet belum terdaftar 🌱\nSilakan daftar dulu.")
    logoutWallet()
    return
  } else {
    currentProfile = data
  }

  await refreshUserBalance()
}

// ===================== POSTING SYSTEM =====================
const PILAR_MAP = {
  community: 1,
  inovasi: 2,
  ladang: 3,
  finance: 4,
  refleksi: 5
}

function pilihPilarPopup(text) {
  return new Promise((resolve) => {
    const modal = document.createElement("div")
    modal.innerHTML = `
    <div style="position:fixed;inset:0;background:rgba(16,25,20,.55);backdrop-filter:blur(10px);display:flex;justify-content:center;align-items:flex-start;padding-top:40px;overflow-y:auto;z-index:99999;padding:20px;">
      <div style="width:100%;max-width:430px;max-height:85vh;overflow-y:auto;background:linear-gradient(180deg,#fff,#f3f8f4);border-radius:28px;padding:26px;box-shadow:0 20px 60px rgba(47,111,78,.18);border:1px solid rgba(76,175,122,.12);">
        <div style="text-align:center;">
          <div style="font-size:50px;">☕🌿</div>
          <h2 style="color:#2f6f4e;">Mau ditanam di ladang mana?</h2>
          <p style="color:#6f7f76;font-size:13px;">Pilih dulu temamu 😎</p>
        </div>
        <div style="display:grid;gap:10px;margin-top:20px;">
          <button class="pilar-btn" data-p="community">🤝 Titik Kumpul <small>Ngopi, ide, ngobrol, santai ,ngonten</small></button>
          <button class="pilar-btn" data-p="inovasi">🤖 Ladang Eksperimen <small>AI, blockchain, robot, dan ide yang kadang “nggak masuk akal”</small></button>
          <button class="pilar-btn" data-p="ladang">🌱 Cerita Tanah & Panen <small>Drama masuk kebun</small></button>
          <button class="pilar-btn" data-p="finance">☕ Duit...duit dan duit <small>TOF, aset, strategi biar ladang tetap jalan</small></button>
          <button class="pilar-btn" data-p="refleksi">🔥 Mode Petapa Gunung <small>Renungan, kabut pagi, dan pikiran random</small></button>
        </div>
        <button id="cancelPilar" style="width:100%;margin-top:16px;padding:12px;border:none;border-radius:16px;background:#eef4ef;color:#6f7f76;font-weight:600;">🐐 batal, kambing panen dulu</button>
      </div>
    </div>
    `
    document.body.appendChild(modal)

    modal.querySelectorAll(".pilar-btn").forEach(btn => {
      btn.onclick = () => {
        const value = btn.dataset.p
        document.body.removeChild(modal)
        resolve(value)
      }
    })

    modal.querySelector("#cancelPilar").onclick = () => {
      document.body.removeChild(modal)
      resolve(null)
    }
  })
}

async function classifyPilar(text) {
  const t = text.toLowerCase()
  let rekomendasiAwal = "community"

  if (t.includes("modal") || t.includes("profit") || t.includes("aset")) {
    rekomendasiAwal = "finance"
  } else if (t.includes("tanam") || t.includes("ladang") || t.includes("panen")) {
    rekomendasiAwal = "ladang"
  } else if (t.includes("blockchain") || t.includes("wallet")) {
    rekomendasiAwal = "inovasi"
  }

  const userChoice = await pilihPilarPopup(text)
  if (userChoice === null) return null

  return userChoice || rekomendasiAwal
}

async function sendPostAsli() {
  let imageUrl = null
  const input = document.getElementById("postBox")
  const imageInput = document.getElementById("imageInput")
  if (!input) return

  const text = input.value.trim()
  if (!text) return

  const pilar = await classifyPilar(text)
  if (!pilar) return

  const file = imageInput?.files?.[0] || null

  if (file instanceof File) {
    const fileName = `${currentWallet}-${Date.now()}-${file.name || "img"}`
    const { error: uploadError } = await supabaseClient.storage
      .from("post-images")
      .upload(fileName, file, { cacheControl: "3600", upsert: false })

    if (uploadError) {
      alert("Upload gambar gagal: " + uploadError.message)
      return
    }

    const { data } = supabaseClient.storage.from("post-images").getPublicUrl(fileName)
    if (!data?.publicUrl) {
      alert("Gagal ambil URL gambar")
      return
    }
    imageUrl = data.publicUrl
  }

  const isSelfPost = true
  const xpBonus = isSelfPost ? 20 : 5

 const { error } = await supabaseClient
    .from("contributions")
    .insert([
      {
        user_id: currentWallet,
        pilar_aksi: PILAR_MAP[pilar],
        judul_aksi: "Feed Post",
        deskripsi_proses: text,
        image_url: imageUrl,
        status_validasi: "pending",
        xp_reward: xpBonus,
        is_self_post: isSelfPost,
        is_private: false // <<< TAMBAHKAN BARIS INI AGAR TEGAS SEBAGAI POSTINGAN PUBLIK
      }
    ])

  // Jangan tambah XP kalau postingan gagal tersimpan
  if (error) {
    alert("Gagal kirim: " + error.message)
    return
  }

  if (currentProfile) {
    const newXP = (currentProfile.xp || 0) + xpBonus
    const { error: xpError } = await supabaseClient
      .from("profiles")
      .update({ xp: newXP })
      .eq("id", currentWallet)

    if (!xpError) {
      currentProfile.xp = newXP
      renderProfile()
    }
  }

  if (error) {
    alert("Gagal kirim: " + error.message)
    return
  }

  input.value = ""
  if (imageInput) imageInput.value = ""

  loadFeed()

  
}

// [ANTI-DOBEL] Gembok kirim postingan: klik/tap ulang selagi proses berjalan diabaikan.
// Fungsi aslinya (sendPostAsli) tidak diubah; ini hanya pembungkus yang memasang gembok.
let sedangMengirimPost = false

async function sendPost() {
  if (sedangMengirimPost) return
  sedangMengirimPost = true

  const tombol = document.querySelector('button[onclick="sendPost()"]')
  const teksAsli = tombol ? tombol.innerHTML : ""
  if (tombol) {
    tombol.disabled = true
    tombol.style.opacity = "0.7"
    tombol.innerHTML = "⏳ Mengirim..."
  }

  try {
    await sendPostAsli()
  } finally {
    sedangMengirimPost = false
    if (tombol) {
      tombol.disabled = false
      tombol.style.opacity = ""
      tombol.innerHTML = teksAsli
    }
  }
}

// ===================== ECONOMY & ALGORAND INFRA =====================
const TOF_ASSET_ID = 3558306283
const ALGONODE_URL = "https://mainnet-api.algonode.cloud"
const WALLET_DIKECUALIKAN_DARI_TOTAL = "R6QSHNSCY4HBQBH4UTSBJOJZTQTHCHW4IDQVXRVKR7EAQ2IDU7MSYCST5I" // tidak ikut dihitung di total aset

// [TAMBAHAN] Cadangan Supabase saat Algonode kena limit
let algonodeLimitSampai = 0          // timestamp (ms); selama belum lewat, Algonode tidak dipanggil
let jumlahCadanganDipakai = 0        // berapa wallet yang saldonya diambil dari Supabase pada hitungan ini
const JEDA_LIMIT_ALGONODE_MS = 60000 // jeda bawaan bila server tidak memberi Retry-After
let pakaiSaldoServer = false         // [PILIHAN A] true = saldo sudah disegarkan server (saldo_segarkan), browser tidak memanggil Algonode
let saldoServerTerakhirMs = 0        // kapan browser ini terakhir meminta server menyegarkan saldo (hindari panggilan berulang)

async function getWalletTofBalance(wallet) {
  try {
    if (!wallet) return 0
    const res = await fetch(`${ALGONODE_URL}/v2/accounts/${wallet}`)
    if (!res.ok) return 0

    const account = await res.json()
    const asset = account.assets?.find(a => Number(a["asset-id"]) === TOF_ASSET_ID)
    return asset ? Number(asset.amount) / 1000000 : 0
  } catch (err) {
    console.log("Wallet fetch gagal:", wallet)
    return 0
  }
}

// [TAMBAHAN] Versi yang bisa membedakan "saldo memang 0" dengan "gagal/limit".
// Bila Algonode gagal atau sedang limit, yang dikembalikan adalah saldo dari Supabase.
async function getWalletTofBalanceAman(wallet, saldoSupabase) {
  const cadangan = Number(saldoSupabase) || 0
  if (!wallet) return 0

  // [TAMBAHAN] [PILIHAN A] Saldo sudah disegarkan server dari blockchain -> pakai nilai Supabase, tidak memanggil Algonode dari browser
  if (pakaiSaldoServer) return cadangan

  // Masih masa jeda limit -> langsung pakai Supabase, jangan panggil Algonode
  if (Date.now() < algonodeLimitSampai) {
    jumlahCadanganDipakai++
    return cadangan
  }

  try {
    const res = await fetch(`${ALGONODE_URL}/v2/accounts/${wallet}`)

    if (res.status === 429) {
      const detik = Number(res.headers.get("Retry-After"))
      algonodeLimitSampai = Date.now() + (detik > 0 ? detik * 1000 : JEDA_LIMIT_ALGONODE_MS)
      console.log("Algonode limit, pakai data Supabase sementara")
      jumlahCadanganDipakai++
      return cadangan
    }

    if (!res.ok) {
      jumlahCadanganDipakai++
      return cadangan
    }

    const account = await res.json()
    const asset = account.assets?.find(a => Number(a["asset-id"]) === TOF_ASSET_ID)
    return asset ? Number(asset.amount) / 1000000 : 0
  } catch (err) {
    // Gagal jaringan / diblokir (kadang limit tampil sebagai error CORS) -> jeda juga
    algonodeLimitSampai = Date.now() + JEDA_LIMIT_ALGONODE_MS
    console.log("Wallet fetch gagal, pakai data Supabase:", wallet)
    jumlahCadanganDipakai++
    return cadangan
  }
}

async function refreshUserBalance() {
  if (!currentWallet || !currentProfile) return
  const balance = await getWalletTofBalance(currentWallet)
  currentProfile.saldo_tof = balance
  renderProfile()
}



async function loadEconomy() {
  try {
    // Tarik id dan xp dari supabase
    const { data: profiles, error } = await supabaseClient.from("profiles").select("id, xp, saldo_tof")
    if (error || !profiles) return

    const totalAsset = document.getElementById("totalAsset")
    if (totalAsset) totalAsset.innerText = "Sync..."

    // [TAMBAHAN] Tampilkan dulu total dari Supabase (instan); Algonode mengoreksinya sesudah ini
    jumlahCadanganDipakai = 0
    const totalSupabase = profiles.reduce(
      (sum, u) => sum + (u.id === WALLET_DIKECUALIKAN_DARI_TOTAL ? 0 : (Number(u.saldo_tof) || 0)), 0
    )
    if (totalAsset) {
      totalAsset.innerText = totalSupabase.toLocaleString("id-ID", { maximumFractionDigits: 2 }) + " TOF"
    }

    // [TAMBAHAN] [PILIHAN A] Minta server (tof-vault: saldo_segarkan) menyegarkan saldo_tof semua anggota dari blockchain.
    // Server membatasi 1x per 10 menit dan menulis ke Supabase, jadi browser tidak perlu memanggil Algonode satu per satu.
    // Bila gagal (jaringan / tof-vault belum diperbarui), jalur lama (Algonode + cadangan Supabase) di bawah tetap dipakai.
    pakaiSaldoServer = false
    let waktuSegar = null
    if (Date.now() - saldoServerTerakhirMs < 60000) {
      pakaiSaldoServer = true // baru saja disegarkan di sesi ini; saldo_tof di Supabase sudah yang terbaru
    } else {
      const seg = await callTofVault("saldo_segarkan")
      if (seg && seg.ok) {
        waktuSegar = seg.diperbarui_pada || null
        let siap = true
        if (seg.disegarkan) {
          // putaran baru selesai di server: baca ulang saldo_tof lalu perbarui nilai di daftar profiles
          const { data: segar, error: errSegar } = await supabaseClient.from("profiles").select("id, saldo_tof")
          if (!errSegar && segar) {
            const peta = new Map(segar.map(s => [s.id, s.saldo_tof]))
            profiles.forEach(u => { if (peta.has(u.id)) u.saldo_tof = peta.get(u.id) })
          } else {
            siap = false
          }
        }
        if (siap) {
          pakaiSaldoServer = true
          saldoServerTerakhirMs = Date.now()
        }
      }
    }

    let total = 0
    const batchSize = 5
    
    // --- TETAP PERTAHANKAN BATCH PROMISE BLOCKCHAIN ALGORAND ---
    for (let i = 0; i < profiles.length; i += batchSize) {
      const batch = profiles.slice(i, i + batchSize)
      // [TAMBAHAN] baris asli diganti agar ada cadangan Supabase:
      // const balances = await Promise.all(batch.map(user => user.id === WALLET_DIKECUALIKAN_DARI_TOTAL ? 0 : getWalletTofBalance(user.id)))
      const balances = await Promise.all(batch.map(user => user.id === WALLET_DIKECUALIKAN_DARI_TOTAL ? 0 : getWalletTofBalanceAman(user.id, user.saldo_tof)))
      total += balances.reduce((sum, bal) => sum + bal, 0)
    }

    const totalFixed = Number(total) || 0
    if (totalAsset) {
      totalAsset.innerText = totalFixed.toLocaleString("id-ID", { maximumFractionDigits: 2 }) + " TOF"
      // [TAMBAHAN] Beri tahu (lewat tooltip) bila sebagian angka berasal dari cadangan Supabase
      totalAsset.title = pakaiSaldoServer
        ? "Saldo disegarkan server dari blockchain (maksimal tiap 10 menit)" + (waktuSegar ? " - terakhir " + new Date(waktuSegar).toLocaleString("id-ID") : "")
        : (jumlahCadanganDipakai > 0
          ? `Sebagian (${jumlahCadanganDipakai} wallet) memakai data cadangan karena Algonode sedang dibatasi`
          : "")
    }

    // Jalankan progres bar fase dan tumpukan avatar stack
    setTimeout(() => { typeof updateFaseProgress === "function" && updateFaseProgress(totalFixed) }, 100)
    loadAvatarStack()

    // --- SINKRONISASI COUNTER BARIS ATAS ---
    // Diringkas jadi ikon + angka saja (tanpa nama rank penuh), supaya card tidak penuh/berantakan.
    const growerEl = document.getElementById("rankSummary")
    if (growerEl && typeof getRankStats === "function" && typeof RANK_TIERS !== "undefined") {
      const stats = getRankStats(profiles)
      const ringkasan = RANK_TIERS.slice().reverse()
        .map(t => `${t.label.split(' ')[0]}${stats[t.label] || 0}`)
        .join(" ")
      growerEl.innerHTML = `Total-${profiles.length} ( ${ringkasan} )`
    }
  } catch (err) {
    console.log("ECONOMY ERROR:", err)
  }
}

function formatShort(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1).replace(".0","") + "M"
  if (num >= 1000) return (num / 1000).toFixed(1).replace(".0","") + "K"
  return num.toString()
}

function updateFaseProgress(totalTof) {
  const faseBar = document.getElementById("faseBar")
  const faseText = document.getElementById("faseText")
  if (!faseBar || !faseText) return

  totalTof = Number(totalTof) || 0
  const fases = [
    { name: "FASE 1", target: 10 }, { name: "FASE 2", target: 500 },
    { name: "FASE 3", target: 1000 }, { name: "FASE 4", target: 3000 },
    { name: "FASE 5", target: 10000 }, { name: "FASE 6", target: 30000 },
    { name: "FASE 7", target: 100000 }
  ]

  let currentPhase = fases[0]
  let previousTarget = 0
  for (let i = 0; i < fases.length; i++) {
    if (totalTof <= fases[i].target) { currentPhase = fases[i]; break; }
    previousTarget = fases[i].target
  }

  const range = currentPhase.target - previousTarget
  let progress = range > 0 ? ((totalTof - previousTarget) / range) * 100 : 100
  progress = Math.max(0, Math.min(progress, 100))
  faseBar.style.width = progress + "%"

  const sisa = Math.max(0, currentPhase.target - totalTof)
  faseText.innerHTML = `
    <div style="font-size:11px;font-weight:700;color:#2f6f4e;">🌿 ${currentPhase.name}</div>
    <div style="font-size:10px;color:#6f7f76;margin-top:2px;">${Math.floor(progress)}% progress</div>
    <div style="font-size:10px;color:#b5942b;margin-top:2px;">${formatShort(totalTof)} / ${formatShort(currentPhase.target)} TOF</div>
    <div style="font-size:10px;color:#999;margin-top:2px;">Sisa ${formatShort(sisa)} TOF</div>
  `
}

// ===================== RENDERING LINI MASA (FEED) =====================
// --- INFINITE SCROLL SETUP ---
let feedPage = 0;
const FEED_PAGE_SIZE = 5;
let feedLoading = false;
let feedAllLoaded = false;

// =====================================================
// 🎯 AUTO SCROLL KE POST YANG DI-SHARE (TERUS LOAD SAMPAI KETEMU)
// =====================================================
async function handleScrollToSharedPost() {
  const urlParams = new URLSearchParams(window.location.search);
  const sharedPostId = urlParams.get("post");

  if (!sharedPostId) return;

  // Tunggu sebentar biar render pertama selesai
  await new Promise(resolve => setTimeout(resolve, 800));

  // Fungsi helper: cari post di DOM
  function findAndScrollToPost() {
    const el = document.getElementById(`post-card-${sharedPostId}`);
    
    if (el) {
      el.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });

      // Highlight biar keliatan post yang di-share
      el.style.border = "2px solid #4caf7a";
      el.style.background = "#f0faf6";
      el.style.transition = "0.3s ease";
      
      // Hapus highlight setelah 3 detik
      setTimeout(() => {
        el.style.border = "";
        el.style.background = "";
      }, 3000);
      
      return true; // Post ditemukan
    }
    return false; // Post belum dimuat
  }

  // 1. Cek apakah post sudah ada di DOM
  if (findAndScrollToPost()) return;

  // 2. Kalau belum ada, terus load feed sampai ketemu atau sudah load semua
  let maxAttempts = 10; // Cegah infinite loop
  while (maxAttempts > 0 && !feedAllLoaded) {
    console.log(`🔄 Memuat feed untuk cari post ${sharedPostId}... (Attempt ${11 - maxAttempts}/10)`);
    
    // Load halaman feed berikutnya
    await loadMoreFeed();
    
    // Cek apakah post sudah ada
    if (findAndScrollToPost()) return;
    
    maxAttempts--;
    
    // Jeda sebentar sebelum load lagi
    await new Promise(resolve => setTimeout(resolve, 200));
  }

  // 3. Kalau sudah load semua tapi belum ketemu, log warning
  console.warn(`⚠️ Post ${sharedPostId} tidak ditemukan di feed`);
}

function initFeedScroll() {
  const feed = document.getElementById("feed");
  if (!feed) return;
  feed.addEventListener("scroll", () => {
    if (feedLoading || feedAllLoaded) return;
    const nearBottom = feed.scrollTop + feed.clientHeight >= feed.scrollHeight - 80;
    if (nearBottom) loadMoreFeed();
  });
}

async function loadMoreFeed() {
  if (feedLoading || feedAllLoaded) return;
  feedLoading = true;

  const feed = document.getElementById("feed");
  const loadingEl = document.getElementById("feedLoadingMore");
  if (loadingEl) loadingEl.style.display = "block";

  const from = feedPage * FEED_PAGE_SIZE;
  const to = from + FEED_PAGE_SIZE - 1;

  const { data: posts, error: postError } = await supabaseClient
    .from("contributions")
    .select(`id, created_at, deskripsi_proses, image_url, sruput_count, cangkul_count, profiles!inner(id, username, avatar_url)`)
    .eq("is_private", false)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (loadingEl) loadingEl.style.display = "none";

  if (postError || !posts || posts.length === 0) {
    feedAllLoaded = true;
    feedLoading = false;
    if (feed && feedPage > 0) {
      const endMsg = document.createElement("div");
      endMsg.style.cssText = "text-align:center;padding:12px;font-size:11px;color:#aaa;";
      endMsg.innerText = "🌾 Semua postingan sudah dimuat";
      feed.appendChild(endMsg);
    }
    return;
  }

  if (posts.length < FEED_PAGE_SIZE) feedAllLoaded = true;
  feedPage++;

  await renderPostsBatch(posts, feed);
  feedLoading = false;
}

async function loadFeed() {
  const feed = document.getElementById("feed")
  if (!feed) return
  feed.innerHTML = ""
  feedPage = 0;
  feedLoading = false;
  feedAllLoaded = false;

  // Tambahkan elemen loading di bawah
  const loadingMore = document.createElement("div");
  loadingMore.id = "feedLoadingMore";
  loadingMore.style.cssText = "text-align:center;padding:12px;font-size:11px;color:#aaa;display:none;";
  loadingMore.innerText = "⏳ Memuat lebih banyak...";
  feed.appendChild(loadingMore);

  await loadMoreFeed();
  initFeedScroll();
  
  // 🟢 TRIGGER SCROLL KE POST YANG DI-SHARE (TUNGU SAMPAI KETEMU)
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get("post")) {
    // Kalau ada parameter ?post=, tunggu loading sampai ketemu
    await handleScrollToSharedPost();
  } else {
    // Kalau nggak ada, jalankan di background
    handleScrollToSharedPost().catch(err => console.error("Scroll error:", err));
  }
}

// ===================== 🎥 FITUR VIDEO EMBED =====================
// Fungsi untuk ekstrak Video ID dari berbagai platform
function extractVideoEmbed(text) {
  if (!text) return { text, videos: [] };

  const videos = [];
  let processedText = text;

  // 1. YouTube - support berbagai format URL
  const youtubeRegex = /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com|youtu\.be)\/(?:watch\?v=|embed\/)?([a-zA-Z0-9_-]{11})/g;
  let youtubeMatch;
  while ((youtubeMatch = youtubeRegex.exec(text)) !== null) {
    videos.push({
      type: 'youtube',
      id: youtubeMatch[1],
      url: youtubeMatch[0]
    });
    processedText = processedText.replace(youtubeMatch[0], `[VIDEO_YOUTUBE_${youtubeMatch[1]}]`);
  }

  // 2. TikTok - support berbagai format
  const tiktokRegex = /(?:https?:\/\/)?(?:www\.)?(?:tiktok\.com|vm\.tiktok\.com)\/([a-zA-Z0-9@_\-\.]+)/g;
  let tiktokMatch;
  while ((tiktokMatch = tiktokRegex.exec(text)) !== null) {
    const videoId = tiktokMatch[1].split('?')[0];
    videos.push({
      type: 'tiktok',
      id: videoId,
      url: tiktokMatch[0]
    });
    processedText = processedText.replace(tiktokMatch[0], `[VIDEO_TIKTOK_${videoId}]`);
  }

  // 3. Vimeo
  const vimeoRegex = /(?:https?:\/\/)?(?:www\.)?vimeo\.com\/(\d+)/g;
  let vimeoMatch;
  while ((vimeoMatch = vimeoRegex.exec(text)) !== null) {
    videos.push({
      type: 'vimeo',
      id: vimeoMatch[1],
      url: vimeoMatch[0]
    });
    processedText = processedText.replace(vimeoMatch[0], `[VIDEO_VIMEO_${vimeoMatch[1]}]`);
  }

  return { text: processedText, videos };
}

// Fungsi untuk render embedded video player
function getVideoEmbedHtml(video) {
  let html = '';
  
  if (video.type === 'youtube') {
    html = `
      <div style="margin-top:12px;display:flex;justify-content:center;border-radius:14px;overflow:hidden;background:#000;">
        <iframe 
          width="100%" 
          height="320" 
          src="https://www.youtube.com/embed/${video.id}?rel=0&modestbranding=1" 
          frameborder="0" 
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
          allowfullscreen
          style="max-width:100%;border:none;"
        ></iframe>
      </div>
    `;
  } 
  else if (video.type === 'tiktok') {
    html = `
      <div style="margin-top:12px;display:flex;justify-content:center;border-radius:14px;overflow:auto;">
        <blockquote class="tiktok-embed" data-url="https://www.tiktok.com/@${video.id}" style="max-width:100%;"></blockquote>
      </div>
    `;
  }
  else if (video.type === 'vimeo') {
    html = `
      <div style="margin-top:12px;display:flex;justify-content:center;border-radius:14px;overflow:hidden;background:#000;position:relative;padding-bottom:56.25%;height:0;">
        <iframe 
          src="https://player.vimeo.com/video/${video.id}" 
          frameborder="0" 
          allow="autoplay; fullscreen; picture-in-picture" 
          allowfullscreen
          style="position:absolute;top:0;left:0;width:100%;height:100%;border:none;"
        ></iframe>
      </div>
    `;
  }

  return html;
}
// ===================== END VIDEO EMBED =====================

async function renderPostsBatch(posts, feed) {
  const loadingMore = document.getElementById("feedLoadingMore");

  // Ambil komentar untuk batch ini saja
  const postIds = posts.map(p => String(p.id));
  let comments = [];
  try {
    const { data: rawComments } = await supabaseClient
      .from("comments")
      .select("*")
      .in("post_id", postIds);

    if (rawComments && rawComments.length > 0) {
      const { data: allProfiles } = await supabaseClient
        .from("profiles")
        .select("id, username, avatar_url");

      comments = rawComments.map(c => {
        const pencocok = allProfiles ? allProfiles.find(p => String(p.id).trim() === String(c.user_id).trim()) : null;
        return {
          ...c,
          profiles: pencocok || { username: "Petani_Misterius", avatar_url: "https://www.tofarmer.xyz/aset/favicon.png", id: "" }
        };
      });
    }
  } catch (e) { comments = []; }

  const urlParams = new URLSearchParams(window.location.search);
  const postIdParam = urlParams.get("post");
  if (postIdParam && feedPage === 1) {
    try {
      const matchedPost = posts.find(p => String(p.id) === String(postIdParam));
      if (matchedPost) {
        const petikTeks = matchedPost.deskripsi_proses ? matchedPost.deskripsi_proses.substring(0, 100) + "..." : "Intip progres karya di ToFarmer.";
        const namaPetani = matchedPost.profiles?.username || "Petani";
        document.title = `Catatan Karya @${namaPetani} | ToFarmer`;
        const metaDesc = document.getElementById("postDesc");
        const ogTitle = document.getElementById("ogTitle");
        const ogDesc = document.getElementById("ogDesc");
        const ogImage = document.getElementById("ogImage");
        if (metaDesc) metaDesc.setAttribute("content", petikTeks);
        if (ogTitle) ogTitle.setAttribute("content", `🌿 Catatan Karya @${namaPetani}`);
        if (ogDesc) ogDesc.setAttribute("content", petikTeks);
        if (matchedPost.image_url && ogImage) ogImage.setAttribute("content", matchedPost.image_url);
      }
    } catch (metaErr) { console.log(metaErr); }
  }

  posts.forEach(item => {
    const div = document.createElement("div")
    div.className = "post"
    div.id = `post-card-${item.id}` // 🟢 Tambahkan ini sebagai jangkar koordinat

    const username = item.profiles?.username || "guest"
    const avatar = item.profiles?.avatar_url || "https://via.placeholder.com/40"
    
    // KODE BARU: Langsung saring dari array komentar yang sudah matang dijodohkan di atas
    // Memaksa perbandingan tipe string literal agar tidak meleset karena tipe BigInt/Number
    const postComments = comments.filter(c => c && String(c.post_id).trim() === String(item.id).trim());
    const date = new Date(item.created_at).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
    const safeText = (item.deskripsi_proses || "").replace(/`/g, "\\`").replace(/\$/g, "\\$");
    feedPostTextMap[item.id] = item.deskripsi_proses || ""; // 🟢 SISIPAN

    // KUNCI FB: Cek apakah postingan ini milik user yang sedang login sekarang
    const isMyPost = item.profiles?.id === currentWallet;

    // 🟢 EKSTRAK VIDEO DARI TEKS (VIDEO EMBED FEATURE)
    const { text: cleanText, videos } = extractVideoEmbed(item.deskripsi_proses || "");

    // 🟢 RENDER VIDEO HTML
    let videoHtml = '';
    if (videos && videos.length > 0) {
      videoHtml = videos.map(v => getVideoEmbedHtml(v)).join('');
    }

    div.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:between; gap:8px; width:100%;">
        <div style="display:flex; align-items:center; gap:8px; flex:1;">
          <img src="${avatar}" style="width:28px;height:28px;border-radius:50%;object-fit:cover;" />
          <div onclick="window.location.href='profile.html?u=${username}'" style="font-weight:600;color:#2f6f4e;cursor:pointer;">@${username}</div>
        </div>
        
        ${isMyPost ? `
        <div class="post-menu-container" style="position: relative; display: inline-block;">
          <button class="btn-dot-menu" onclick="toggleDotMenu('${item.id}')" style="background:none; border:none; color:#65676b; font-size:16px; cursor:pointer; padding:4px 8px;">•••</button>
          <div class="dot-dropdown" id="dropdown-${item.id}" style="display:none; position:absolute; right:0; top:24px; background:white; box-shadow:0 2px 12px rgba(0,0,0,0.15); border-radius:8px; z-index:100; min-width:150px; border:1px solid #e4e6eb; padding:4px 0;">
            <button class="btn-edit-post" data-post-id="${item.id}" style="width:100%; text-align:left; background:none; border:none; padding:8px 12px; font-size:12px; color:#050505; cursor:pointer;">✏️ Edit Postingan</button>
            <button onclick="aksiSembunyikanKeProfil('${item.id}')" style="width:100%; text-align:left; background:none; border:none; padding:8px 12px; font-size:12px; color:#050505; cursor:pointer;">🔒 Sembunyikan ke Profil</button>
          </div>
        </div>
        ` : ''}
      </div>
      <div style="font-size:11px;color:#6f7f76;margin-bottom:6px;">${date}</div>
      <div class="text" style="margin-top:6px;">${convertMentions(cleanText)}</div>
      ${videoHtml}
      ${item.image_url ? `<div style="margin-top:10px;display:flex;justify-content:center;"><img src="${item.image_url}" style="max-width:100%;max-height:420px;border-radius:14px;border:1px solid rgba(0,0,0,0.08);" /></div>` : ""}
      <div style="margin-top:4px;display:flex;gap:12px;font-size:12px;color:#666;">
        <span onclick="reactPost('${item.id}','sruput')" style="cursor:pointer;">☕ ${item.sruput_count || 0} Sruput</span>
        <span onclick="reactPost('${item.id}','cangkul')" style="cursor:pointer;">⛏️ ${item.cangkul_count || 0} Cangkul</span>
        <span onclick="sharePost('${item.id}', '${username}', \`${safeText}\`)" style="cursor:pointer;">📢 Bagikan</span>
      </div>
      <div style="margin-top:10px; padding-top:8px; border-top:1px solid #f0f0f0; display:flex; gap:16px; font-size:12px; color:#6f7f76;">
        <span onclick="toggleKomentarBox('${item.id}')" style="cursor:pointer; font-weight:600; display:inline-flex; align-items:center; gap:4px;">
          💬 ${postComments.length} Komentar
        </span>
      </div>

      <div id="box-komentar-${item.id}" style="display:none; margin-top:12px; padding:12px; background:#f8faf9; border-radius:12px;">
        
        <div style="display:flex; gap:8px; margin-bottom:12px; align-items:flex-end;">
          <textarea id="comment-${item.id}" rows="1" placeholder="Tulis komentar ladang..." oninput="this.style.height='auto'; this.style.height=Math.min(this.scrollHeight,140)+'px';" style="flex-grow:1; padding:8px 12px; border-radius:20px; border:1px solid #ddd; font-size:12px; outline:none; resize:none; overflow-y:auto; max-height:140px; line-height:1.4; font-family:inherit; box-sizing:border-box;"></textarea>
          <button type="button" onclick="sendComment('${item.id}')" style="margin-top:0; width:auto; padding:6px 14px; font-size:12px; border-radius:20px;">Kirim</button>
        </div>

        <div id="list-komentar-${item.id}" style="display:flex; flex-direction:column; gap:10px; font-size:12px;">
          ${postComments.length === 0 ? `<div id="empty-comment-${item.id}" style="color:#999; text-align:center; padding:5px 0;">Belum ada diskusi, yuk sapa petani! 🌱</div>` : ''}
          
         ${postComments.map(c => {
            if (!c) return '';
            // Ambil data profile dari objek gabungan Supabase
            const cUser = (c.profiles && c.profiles.username) ? c.profiles.username : "Petani_Misterius";
            const cAvatar = (c.profiles && c.profiles.avatar_url) ? c.profiles.avatar_url : "https://www.tofarmer.xyz/aset/favicon.png";
            const cUserId = (c.profiles && c.profiles.id) ? c.profiles.id : "";
            const isiKomentar = c.comment || "";
            
            return `
              <div style="display:flex; align-items:flex-start; gap:8px; margin-top:6px;">
                <img src="${cAvatar}" 
                     onclick="if('${cUser}') window.location.href='profile.html?u=${cUser}'" 
                     style="width:24px; height:24px; border-radius:50%; object-fit:cover; cursor:pointer; border:1px solid rgba(0,0,0,0.08);" />
                
                <div style="background:#ffffff; padding:6px 12px; border-radius:14px; border:1px solid rgba(0,0,0,0.05); max-width:calc(100% - 32px);">
                  <span onclick="if('${cUser}') window.location.href='profile.html?u=${cUser}'" 
                        style="font-weight:700; color:#2f6f4e; cursor:pointer; margin-right:4px;">
                    @${cUser}
                  </span>
                  <span style="color:#2c3a33; white-space:pre-wrap;">${convertMentions(isiKomentar)}</span>
                </div>
              </div>
            `;
          }).join("")}
        </div>

      </div>
    `
    // Insert before the "loading more" indicator at bottom
    if (loadingMore && loadingMore.parentNode === feed) {
      feed.insertBefore(div, loadingMore);
    } else {
      feed.appendChild(div);
    }
  });
}

// ===================== MANAGEMENT PROFIL =====================
function renderProfile() {
  const userBox = document.getElementById("profileInfo")
  const avatar = document.getElementById("profileAvatar")
  if (!userBox) return

  if (!currentProfile) {
    if (avatar) avatar.style.display = "none"
    userBox.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;">
        <div style="font-weight:700;font-size:13px;color:#2f6f4e;">@guest</div>
        <div style="background:#eef7f1;border-radius:999px;padding:3px 8px;color:#2f6f4e;font-size:10px;font-weight:600;">🌱 BELUM LOGIN</div>
      </div>
      <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">
        <div style="background:#f5f5f5;border-radius:8px;padding:3px 8px;font-size:10px;color:#888;">XP: <b>0</b></div>
        <div style="background:#f5f5f5;border-radius:8px;padding:3px 8px;font-size:10px;color:#c9a227;">TOF: <b>0</b></div>
      </div>
      <button onclick="alert('Login dulu ya 🌱')" style="margin-top:8px;width:100%;padding:6px;border:none;border-radius:10px;background:#ddd;font-size:11px;">👤 Masuk Profil</button>
    `
    return
  }

  if (avatar) {
    avatar.style.display = "block"
    avatar.src = currentProfile.avatar_url || "https://via.placeholder.com/100"
  }

  // Level & rank sekarang dihitung dari XP + saldo dompet (bukan XP mentah), pakai satu-satunya
  // sumber kebenaran di rank.js (istilah kebun, threshold berbasis nilai TOF asli, level unlimited).
  const effectiveXpProfile = hitungEffectiveXpRank(currentProfile.xp, currentProfile.saldo_tof);
  const calculatedLevel = typeof getTofLevel === "function" ? getTofLevel(effectiveXpProfile) : 1;
  const calculatedRank = typeof getRank === "function" ? getRank(effectiveXpProfile) : "🪵 Buruh Macul";

  userBox.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
      <div style="font-weight:700;font-size:13px;color:#2f6f4e;">@${currentProfile.username}</div>
      <div style="background:#eef7f1;border-radius:999px;padding:3px 8px;color:#2f6f4e;font-size:10px;font-weight:600;">${calculatedRank} · Lv${calculatedLevel}</div>
    </div>
    <div style="display:flex;gap:6px;margin-top:5px;flex-wrap:wrap;">
      <div style="background:#f5f5f5;border-radius:8px;padding:3px 8px;font-size:10px;color:#555;">XP: <b>${Math.floor(currentProfile.xp || 0)}</b></div>
      <div style="background:#fff8e1;border-radius:8px;padding:3px 8px;font-size:10px;color:#c9a227;">TOF: <b>${Number(currentProfile.saldo_tof || 0).toLocaleString("id-ID")}</b></div>
    </div>
    <button onclick="window.location.href='profile.html?u=${currentProfile.username}'" style="margin-top:8px;width:100%;padding:6px;border:none;border-radius:10px;background:linear-gradient(90deg,#4caf7a,#c9a227);color:white;font-size:11px;font-weight:600;cursor:pointer;">☕ Lihat Profil</button>
  `
}

// Fitur listener upload avatar bawaan jangan diubah, biarkan utuh di bawah renderProfile
document.addEventListener("change", async (e) => {
  if (e.target.id !== "avatarInput") return
  if (!currentWallet) { alert("Connect wallet dulu 😄"); return; }

  const file = e.target.files[0]
  if (!file) return

  const fileName = currentWallet + "-" + Date.now()
  const { data: uploadData, error: uploadError } = await supabaseClient.storage.from("avatars").upload(fileName, file)

  if (uploadError) { alert("Upload gagal: " + uploadError.message); return; }

  const { data } = supabaseClient.storage.from("avatars").getPublicUrl(fileName)
  const avatarUrl = data.publicUrl

  const { error: updateError } = await supabaseClient.from("profiles").update({ avatar_url: avatarUrl }).eq("id", currentWallet)
  if (updateError) { alert("Gagal update profile"); return; }

  currentProfile.avatar_url = avatarUrl
  renderProfile()
  loadEconomy()
  alert("Foto berhasil diganti 🌿")
})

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
async function goToUsername(username) {
  window.location.href = `profile.html?u=${username}`
}

async function loadAvatarStack() {
  const { data, error } = await supabaseClient.from("profiles").select("id, avatar_url, username").limit(30)
  const container = document.getElementById("avatarStack")
  if (!container || error || !data) return

  container.innerHTML = ""
  data.forEach(user => {
    const img = document.createElement("img")
    img.src = user.avatar_url || "https://via.placeholder.com/100"
    img.className = "avatar-item"
    img.title = user.username
    img.onclick = () => { window.location.href = `profile.html?u=${user.username}` }
    container.appendChild(img)
  })
}

// ===================== BOOTSTRAP INIT =====================
window.addEventListener("DOMContentLoaded", () => {
  const saved = localStorage.getItem("tof_wallet")
  if (saved) {
    currentWallet = saved
    syncProfile(saved).then(() => {
      updateWalletUI()
      renderProfile()
    })
  }

loadFeed().then(() => {
    // 1. BUAT KANTONG URL (PENTING: Ini yang sebelumnya hilang sehingga bikin macet!)
    const urlParams = new URLSearchParams(window.location.search);
    const postIdParam = urlParams.get("post");

    if (postIdParam) {
      // 2. Beri jeda 1000 milidetik (1 detik) agar browser selesai menggambar kartu & komentar di layar
      setTimeout(() => {
        const targetCard = document.getElementById(`post-card-${postIdParam}`);
        if (targetCard) {
          
          // 3. OTOMATIS BUKA KOTAK KOMENTAR (Biar user langsung bisa baca/tulis diskusi)
          if (typeof toggleKomentarBox === "function") {
            toggleKomentarBox(postIdParam);
          }

          // 4. Hitung lokasi koordinat kartu tersebut di dalam halaman web
          const koordinatY = targetCard.getBoundingClientRect().top + window.scrollY;
          
          // 5. Luncurkan layar otomatis ke lokasi kartu secara mulus
          window.scrollTo({
            top: koordinatY - 100, // Dikurangi 100px agar ada jarak ruang nyaman di atas kartu
            behavior: 'smooth'    // Memberikan efek meluncur halus yang estetik
          });
          
          // 6. Beri efek highlight visual (bingkai hijau + bayangan menyala) agar user tahu itu pos tujuan
          targetCard.style.transition = "all 0.8s ease";
          targetCard.style.boxShadow = "0 0 20px rgba(47, 111, 78, 0.4)";
          targetCard.style.borderColor = "#2f6f4e";
          targetCard.style.borderWidth = "2px";
        }
      }, 1000); // Durasi 1000ms sangat aman bahkan saat koneksi internet sedang lambat
    }
  });

  // 🟢 BATAS BAWAH KODE BARU AMAN SUNTIK
  loadAvatarStack()
  loadEconomy()

  if (typeof loadRankSummary === "function") {
    loadRankSummary()
  }

  
});
// --- FUNGSI ALA FACEBOOK UNTUK KONTROL BUKA/TUTUP KOTAK KOMENTAR ---
function toggleKomentarBox(postId) {
  const box = document.getElementById(`box-komentar-${postId}`);
  if (!box) return;
  
  if (box.style.display === "none" || box.style.display === "") {
    box.style.display = "block";
  } else {
    box.style.display = "none";
  }
}
async function sendCommentAsli(postId) {
  const input = document.getElementById(`comment-${postId}`);
  if (!input) return;
  const commentText = input.value.trim();
  if (!commentText) return;

  if (!currentWallet) {
    alert("Connect wallet dulu untuk ikut berdiskusi 🌱");
    return;
  }

  // 1. Kirim data ke database Supabase
  const { data, error } = await supabaseClient
    .from("comments")
    .insert([
      {
        post_id: postId,
        user_id: currentWallet,
        comment: commentText
      }
    ]);

  if (error) {
    alert("Gagal mengirim komentar: " + error.message);
    return;
  }

  // 2. Ambil container list diskusi spesifik yang sudah kita beri ID di Langkah 2
  const listContainer = document.getElementById(`list-komentar-${postId}`);
  if (!listContainer) return;

  // Hapus tulisan "Belum ada diskusi" jika ini adalah komentar pertama di post tersebut
  const emptyMessage = document.getElementById(`empty-comment-${postId}`);
  if (emptyMessage) {
    emptyMessage.remove();
  }

  // 3. Siapkan data profil lokal untuk langsung dirender secara instan
  const currentUsername = currentProfile ? currentProfile.username : "Petani";
  const currentAvatar = currentProfile ? currentProfile.avatar_url : "https://www.tofarmer.xyz/aset/favicon.png";

  // 4. Struktur HTML untuk komentar baru Anda
  const newCommentHtml = `
    <div style="display:flex; align-items:flex-start; gap:8px; margin-top:6px;">
      <img src="${currentAvatar}" style="width:24px; height:24px; border-radius:50%; object-fit:cover; border:1px solid rgba(0,0,0,0.08);" />
      <div style="background:#ffffff; padding:6px 12px; border-radius:14px; border:1px solid rgba(0,0,0,0.05); max-width:calc(100% - 32px);">
        <span style="font-weight:700; color:#2f6f4e; margin-right:4px;">@${currentUsername}</span>
        <span style="color:#2c3a33; white-space:pre-wrap;">${convertMentions(commentText)}</span>
      </div>
    </div>
  `;

  // 5. Suntikkan HTML ke bagian paling bawah container tanpa merusak state halaman
  listContainer.insertAdjacentHTML('beforeend', newCommentHtml);

  // 6. Bersihkan kotak input komentar
  input.value = "";
  input.style.height = "";

  // 7. Update text counter jumlah komentar secara dinamis di luar kotak
  const counterEl = document.querySelector(`[onclick="toggleKomentarBox('${postId}')"]`);
  if (counterEl) {
    // Ambil angka lama, tambah 1, lalu tulis ulang
    const currentCount = parseInt(counterEl.innerText.replace(/[^0-9]/g, '')) || 0;
    counterEl.innerHTML = `💬 ${currentCount + 1} Komentar`;
  }
}
// [ANTI-DOBEL] Gembok kirim komentar per postingan: klik ulang "Kirim" saat proses berjalan diabaikan.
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

// 🟢 SISIPAN: SAKLAR hitung angka sruput/cangkul.
// false = angka dinaikkan oleh kode ini (cara lama).
// true  = angka dinaikkan oleh trigger database 'trg_reactions_hitung' (ubah ke true SETELAH SQL trigger dijalankan).
const HITUNG_REAKSI_DI_DATABASE = false;

// 🟢 SISIPAN: SAKLAR jalur server untuk reaksi & edit postingan (lewat Edge Function tof-vault).
// false = langsung ke database dari browser (cara lama).
// true  = lewat tof-vault: pemilik postingan, batas 1 reaksi/akun, dan sesi login diperiksa di SERVER.
// Ubah ke true SETELAH tof-vault diperbarui (aksi post_react & post_edit) dan trigger reaksi aktif.
const PAKAI_SERVER_POSTING = false;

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

// 🟢 SISIPAN: SAKLAR kartu "Peringkat Energi dan Kontribusi ToFarmer" di Beranda.
// false = kartu disembunyikan dan data peringkat TIDAK diambil dari database (tampilan lebih bersih, lebih hemat).
// true  = kartu tampil seperti dulu.
const TAMPILKAN_RADAR_PERINGKAT = false;

// 🟢 SISIPAN: SAKLAR perbarui kartu di tempat (tanpa memuat ulang seluruh feed).
// true  = sruput/cangkul, edit teks, dan sembunyikan hanya mengubah KARTU yang bersangkutan, posisi scroll tidak berubah.
// false = cara lama: loadFeed() menggambar ulang feed dari halaman pertama (layar bisa terlempar ke atas).
const PERBARUI_TANPA_RELOAD_FEED = true;

// Naikkan angka sruput/cangkul langsung di tampilan kartu. Mengembalikan false bila kartu tidak ditemukan.
function perbaruiAngkaReaksi(postId, type) {
  const span = document.querySelector(`[onclick="reactPost('${postId}','${type}')"]`);
  if (!span) return false;
  const m = span.textContent.match(/\d+/);
  const n = (m ? parseInt(m[0], 10) : 0) + 1;
  span.textContent = span.textContent.replace(/\d+/, String(n));
  return true;
}

// Ganti teks kartu di tempat. Bila teks lama/baru memuat link video, kembalikan false (video perlu digambar ulang lewat loadFeed).
function perbaruiTeksKartu(postId, teksBaru) {
  const card = document.getElementById(`post-card-${postId}`);
  const el = card ? card.querySelector('.text') : null;
  if (!el) return false;
  const baru = (teksBaru || "").trim();
  const lama = feedPostTextMap[postId] !== undefined ? feedPostTextMap[postId] : "";
  if (extractVideoEmbed(lama).videos.length > 0 || extractVideoEmbed(baru).videos.length > 0) return false;
  feedPostTextMap[postId] = baru;
  el.innerHTML = convertMentions(extractVideoEmbed(baru).text);
  return true;
}

// 🟢 SISIPAN: teks asli tiap postingan beranda (utuh, termasuk link video) untuk kotak edit
const feedPostTextMap = {};

let isReactingFeed = false; // <-- Ini gembok pengamannya

async function reactPost(postId, type) {
  if (!currentWallet) {
    alert("Connect wallet dulu untuk memberikan apresiasi 🌱");
    return;
  }

  if (isReactingFeed) return; // <-- Jika gembok masih mengunci, abaikan klik selanjutnya!
  isReactingFeed = true;      // <-- Kunci pintu!

  try {
    // 🟢 SISIPAN: jalur server (tof-vault) — pemilik karya & duplikat reaksi diperiksa di server
    if (PAKAI_SERVER_POSTING) {
      const resSrv = await callTofVault("post_react", { profile_id: currentWallet, token: ambilTokenSesiPost(), post_id: postId, type });
      if (!resSrv.ok) { alert(pesanPosting(resSrv)); return; }
      if (PERBARUI_TANPA_RELOAD_FEED && perbaruiAngkaReaksi(postId, type)) { loadRadarPeringkat(); return; } // 🟢 tanpa reload feed
      const kartuSrv = document.getElementById(`post-card-${postId}`);
      const ySrv = kartuSrv ? kartuSrv.getBoundingClientRect().top + window.scrollY : 0;
      await loadFeed();
      loadRadarPeringkat();
      if (ySrv) window.scrollTo({ top: ySrv - 100, behavior: 'auto' });
      return; // finally tetap membuka gembok
    }
    // 🟢 AKHIR SISIPAN

    // 🟢 SISIPAN: satu akun hanya boleh satu apresiasi per karya, dan tidak boleh di karya sendiri
    const { data: postRow } = await supabaseClient
      .from("contributions")
      .select("user_id, sruput_count, cangkul_count")
      .eq("id", postId)
      .single();

    if (postRow && postRow.user_id === currentWallet) {
      alert("Tidak bisa reaction di karya sendiri 😄");
      return; // finally tetap membuka gembok
    }

    const { data: existing } = await supabaseClient
      .from("reactions")
      .select("id")
      .eq("post_id", postId)
      .eq("user_id", currentWallet)
      .limit(1);

    if (existing && existing.length > 0) {
      alert("Anda sudah memberikan apresiasi pada karya ini 🌱");
      return;
    }

    const { error: insertErr } = await supabaseClient
      .from("reactions")
      .insert([{ post_id: postId, user_id: currentWallet, type }]);

    if (insertErr) {
      console.log("Gagal mencatat reaksi (kemungkinan sudah ada):", insertErr.message);
      return;
    }
    // 🟢 AKHIR SISIPAN

    // 🟢 SISIPAN: bila trigger database yang menghitung, lewati RPC (error dibuat null)
    const { error } = HITUNG_REAKSI_DI_DATABASE ? { error: null } : await supabaseClient
      .rpc(type === 'sruput' ? 'increment_sruput' : 'increment_cangkul', { row_id: postId });

    if (error) {
      console.log("RPC gagal, mencoba metode update alternatif...");
      // 🟢 SISIPAN: metode alternatif yang sebelumnya hanya berupa log
      const kolom = type === 'sruput' ? 'sruput_count' : 'cangkul_count';
      await supabaseClient
        .from("contributions")
        .update({ [kolom]: ((postRow && postRow[kolom]) || 0) + 1 })
        .eq("id", postId);
    }

    // 🟢 SISIPAN: perbarui angka di kartu saja (tanpa reload feed, scroll tetap)
    if (PERBARUI_TANPA_RELOAD_FEED && perbaruiAngkaReaksi(postId, type)) { loadRadarPeringkat(); return; }
    // 🟢 AKHIR SISIPAN

    // A. KUNCI KOORDINAT LAYAR
    const targetCard = document.getElementById(`post-card-${postId}`);
    const koordinatY = targetCard ? targetCard.getBoundingClientRect().top + window.scrollY : 0;

    // B. Muat ulang lini masa feed
    // Jalankan feed pertama kali
  await loadFeed();

  // Panggil pengisian daftar peringkat petani untuk radar card
  loadRadarPeringkat();


    // C. KEMBALIKAN POSISI SCROLL LAYAR
    if (koordinatY) {
      window.scrollTo({
        top: koordinatY - 100, 
        behavior: 'auto'       
      });
    }

  } catch (err) {
    console.log("Gagal memproses reaksi:", err);
  } finally {
    isReactingFeed = false; // <-- Selesai / Error? Buka kembali gemboknya!
  }
}
function sharePost(postId, username, text) {
  // 1. Susun URL unik yang mengarah langsung ke postingan ini di halaman profil
  // Menggunakan window.location.origin + pathname agar dinamis baik di lokal maupun domain live
  const shareUrl = `${window.location.origin}${window.location.pathname}?u=${username}&post=${postId}`;

 navigator.clipboard.writeText(shareUrl).then(() => {
    alert(`📢 Tautan karya @${username} berhasil disalin! Siap dibagikan ke komunitas 🌱\n\nLink: ${shareUrl}`);
  }).catch((err) => {
    console.error("Gagal menyalin tautan:", err);
    alert(`Salin tautan ini secara manual:\n${shareUrl}`);
  });
}

// 🟢 AWAL SISIPAN: FUNGSI MEMBACA PERINGKAT UNTUK RADAR CARD
// Level sekarang dihitung dari XP + saldo dompet (bukan XP doang), karena XP bisa berkurang
// kalau warga mencairkan ke TOF asli (withdraw) — jadi levelnya tidak jatuh cuma gara-gara
// rajin mencairkan. 1 TOF di dompet dihitung setara 1000 XP.
// Catatan: getRank, getTofLevel, dan hitungEffectiveXpRank sekarang SATU-SATUNYA didefinisikan
// di rank.js (istilah kebun, threshold berbasis TOF asli, level unlimited) — app.js tinggal pakai,
// tidak lagi punya sistem rank/level sendiri supaya tidak tabrakan lagi seperti sebelumnya.

async function loadRadarPeringkat() {
  const wadahRadar = document.getElementById("radar-peringkat-list");
  if (!wadahRadar) return;

  // 🟢 SISIPAN: bila saklar mati, sembunyikan HANYA daftar peringkat dan subjudulnya (QLR Radar di kartu yang sama tetap tampil),
  // lalu berhenti; tidak ada kueri ke database.
  if (!TAMPILKAN_RADAR_PERINGKAT) {
    const subjudul = wadahRadar.previousElementSibling;
    if (subjudul && (subjudul.textContent || "").includes("Peringkat Energi")) subjudul.style.display = "none";
    wadahRadar.style.display = "none";
    return;
  }
  // 🟢 AKHIR SISIPAN

  try {
    // 🟢 SUDAH FIX: diganti menjadi 'supabaseClient'
    const { data: users, error } = await supabaseClient
      .from("profiles")
      .select("username, xp, saldo_tof")
      .order("xp", { ascending: false })
      .limit(10);

    if (error) throw error;

    if (users && users.length > 0) {
      // Urutkan ulang berdasarkan effective_xp (xp + saldo dompet), bukan cuma xp mentah,
      // supaya peringkat mencerminkan total kekayaan warga di ekosistem TOF.
      const sorted = users
        .map(u => ({ ...u, effectiveXp: hitungEffectiveXpRank(u.xp, u.saldo_tof) }))
        .sort((a, b) => b.effectiveXp - a.effectiveXp);

      wadahRadar.innerHTML = sorted.map((user, indeks) => {
        const posisi = indeks + 1;
        let medali = `${posisi}.`;
        if (posisi === 1) medali = "🥇";
        if (posisi === 2) medali = "🥈";
        if (posisi === 3) medali = "🥉";

        const xpUser = user.xp || 0;
        const levelUser = getTofLevel(user.effectiveXp);

        return `
          <div style="display:flex;align-items:center;justify-content:space-between;background:#f8fafc;border:1px solid #f1f5f9;padding:6px 10px;border-radius:8px;font-size:11px;">
            <div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">
              <span style="font-weight:bold;color:#64748b;width:16px;flex-shrink:0;">${medali}</span>
              <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                <strong style="color:#1e293b;">@${user.username}</strong>
                <div style="font-size:9px;color:#64748b;">${getRank(user.effectiveXp)}</div>
              </div>
            </div>
            <div style="text-align:right;flex-shrink:0;font-weight:600;color:#2f6f4e;background:#eef7f1;padding:2px 6px;border-radius:999px;font-size:10px;margin-left:4px;">
              Lvl ${levelUser} <span style="font-size:9px;font-weight:normal;color:#6f7f76;">(${xpUser} XP)</span>
            </div>
          </div>
        `;
      }).join("");
    } else {
      wadahRadar.innerHTML = `<p style="font-size:11px;color:#94a3b8;text-align:center;margin:0;">Belum ada data petani.</p>`;
    }
  } catch (err) {
    console.error("Gagal memuat radar peringkat:", err);
    wadahRadar.innerHTML = `<p style="font-size:11px;color:#ef4444;text-align:center;margin:0;">⚠️ Gagal memuat peringkat</p>`;
  }
}
// 🟢 AKHIR SISIPAN FUNGSI
// Fungsi pengendali menu dropdown titik tiga ala FB untuk Beranda utama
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

  // Handler untuk tombol Edit Postingan - ambil teks dari DOM secara aman
  if (e.target.matches('.btn-edit-post')) {
    const postId = e.target.dataset.postId;
    if (!postId) return;
    const card = document.getElementById(`post-card-${postId}`);
    if (!card) return;
    // Ambil teks asli dari elemen .text di dalam card
    const tekstEl = card.querySelector('.text');
    const teksLama = tekstEl ? (tekstEl.innerText || tekstEl.textContent || "") : "";
    aksiEditPostingan(postId, feedPostTextMap[postId] !== undefined ? feedPostTextMap[postId] : teksLama); // 🟢 SISIPAN: pakai teks asli (link video tidak hilang)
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
  if (!currentWallet) {
    alert("Login dulu ya 🌱");
    return;
  }

  // const teksBaru = prompt("Edit postingan Anda:", teksLama); // (lama, satu baris)
  const teksBaru = await bukaEditorPostingan(teksLama, "✏️ Edit postingan Anda"); // 🟢 SISIPAN: multi-baris
  if (teksBaru === null) return;
  if (!teksBaru.trim()) return alert("Teks tidak boleh kosong!");

  // 🟢 SISIPAN: jalur server (tof-vault) — kepemilikan postingan diperiksa di server
  if (PAKAI_SERVER_POSTING) {
    const resSrv = await callTofVault("post_edit", { profile_id: currentWallet, token: ambilTokenSesiPost(), post_id: postId, teks: teksBaru });
    if (!resSrv.ok) return alert(pesanPosting(resSrv));
    alert("Postingan berhasil diperbarui! 🌱");
    if (PERBARUI_TANPA_RELOAD_FEED && perbaruiTeksKartu(postId, teksBaru)) return; // 🟢 tanpa reload feed
    if (typeof loadFeed === "function") loadFeed();
    return;
  }
  // 🟢 AKHIR SISIPAN

  const { error } = await supabaseClient
    .from("contributions")
    .update({ deskripsi_proses: teksBaru.trim() })
    .eq("id", postId)
    .eq("user_id", currentWallet);

  if (error) {
    alert("Gagal mengedit: " + error.message);
  } else {
    alert("Postingan berhasil diperbarui! 🌱");
    if (PERBARUI_TANPA_RELOAD_FEED && perbaruiTeksKartu(postId, teksBaru)) return; // 🟢 SISIPAN: tanpa reload feed
    if (typeof loadFeed === "function") loadFeed();
  }
}

async function aksiSembunyikanKeProfil(postId) {
  const yakin = confirm("Sembunyikan dari Beranda Utama? Postingan tetap tersimpan aman di Profil pribadi Anda.");
  if (!yakin) return;

  const { error } = await supabaseClient
    .from("contributions")
    .update({ is_private: true })
    .eq("id", postId);

  if (error) {
    alert("Gagal menyembunyikan: " + error.message);
  } else {
    alert("Postingan berhasil dipindahkan ke arsip profil pribadi 🔒");
    // 🟢 SISIPAN: cukup buang kartunya dari tampilan (tanpa reload feed)
    if (PERBARUI_TANPA_RELOAD_FEED) {
      const kartuHilang = document.getElementById(`post-card-${postId}`);
      if (kartuHilang) { kartuHilang.remove(); return; }
    }
    if (typeof loadFeed === "function") loadFeed();
  }
}
// Pastikan radar langsung muncul saat halaman dibuka
document.addEventListener("DOMContentLoaded", () => {
  loadRadarPeringkat();
});