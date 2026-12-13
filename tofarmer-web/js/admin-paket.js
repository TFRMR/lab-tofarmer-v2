// Tab "Paket" di halaman pengurus. Dipanggil dari admin-topup.js.
(function () {
  "use strict";
  const PESAN = { belum_aktif: "Nyalakan dulu di Pengaturan paket.", bulan_belum_bisa: "Bulan itu belum bisa diacak (pengacakan dimulai dari bulan saat diaktifkan, setelah bulannya selesai).",
    data_kurang: "Data belum lengkap.", tidak_ditemukan: "Username tidak ditemukan.", tanpa_alamat: "Anggota itu belum mengisi alamat.", sudah_dapat: "Anggota itu sudah dapat di putaran ini, atau sudah pernah dipilih/diganti bulan ini.", sudah_dikunci: "Sudah dikunci, tidak bisa diundi ulang atau dibatalkan.", tidak_ada_pengganti: "Tidak ada anggota lain yang memenuhi syarat. Pemenang tetap.", bad_pin: "PIN salah.", bukan_admin: "Bukan pengurus." };
  const el = (tag, props, ...anak) => { const e = Object.assign(document.createElement(tag), props || {}); e.append(...anak.filter(Boolean)); return e; };

  async function api(state, action, extra) {
    const { data, error } = await supabaseClient.functions.invoke("tof-paket", { body: { action, profile_id: state.wallet, pin: state.pin, ...extra } });
    return error ? { ok: false, error: "network" } : data;
  }

  function lencana(res) {
    const tab = document.querySelector('.tab[data-tab="paket"]');
    const hitung = (s) => res.daftar.filter((x) => x.status === s).length;
    const k = hitung("terpilih"), n = hitung("dikunci");
    if (tab) tab.textContent = k ? "Paket (" + k + " perlu dikunci)" : n ? "Paket (" + n + " perlu dikirim)" : res.perlu_undi ? "Paket (siap diacak)" : "Paket";
  }

  window.paketLencana = async (state) => { const r = await api(state, "admin_lihat"); if (r.ok) lencana(r); };

  window.muatPaket = async function (konten, state) {
    let res = await api(state, "admin_lihat");
    let info = "";
    if (res.ok && res.perlu_undi) { // pengacakan otomatis saat tab dibuka
      const u = await api(state, "admin_undi");
      info = u.ok ? "" : PESAN[u.error] || "Gagal mengacak: " + u.error;
      res = await api(state, "admin_lihat");
    }
    if (state.tab !== "paket") return;
    if (!res.ok) { konten.replaceChildren(el("div", { className: "galat", textContent: PESAN[res.error] || "Gagal memuat: " + res.error })); return; }
    lencana(res);
    const jalankan = async (action, extra) => {
      const r = await api(state, action, extra);
      if (!r.ok) { alert(PESAN[r.error] || "Gagal: " + r.error); return; }
      window.muatPaket(konten, state);
    };

    const jumlah = el("input", { className: "inp", type: "number", min: 1, max: 50, value: res.atur.jumlah });
    const isi = el("input", { className: "inp", value: res.atur.isi, maxLength: 100 });
    const toleransi = el("input", { className: "inp", type: "number", min: 0, max: 99, value: res.atur.toleransi ?? 0 });
    const siapa = el("input", { className: "inp", placeholder: "username anggota" });
    const aktif = el("input", { type: "checkbox", checked: res.atur.aktif });
    const atur = el("div", { className: "card" },
      el("b", { textContent: "Pengaturan paket" }),
      el("div", { className: "kecil", textContent: res.jumlah_alamat + " anggota sudah mengisi alamat." }),
      el("label", { className: "lbl", textContent: "Jumlah paket per bulan" }), jumlah,
      el("label", { className: "lbl", textContent: "Isi paket" }), isi,
      el("label", { className: "lbl", textContent: "Boleh kurang berapa tugas (0 = harus lengkap, 99 = tanpa syarat tugas)" }), toleransi,
      el("label", { className: "lbl" }, aktif, " Aktifkan pengacakan otomatis"),
      el("button", { className: "btn utama", textContent: "Simpan", onclick: () => jalankan("admin_atur", { toleransi: Number(toleransi.value), jumlah: Number(jumlah.value), isi: isi.value, aktif: aktif.checked }) }),
      el("button", { className: "btn abu", style: "margin-top:8px;", textContent: "Isi slot kosong bulan " + res.periode, onclick: () => jalankan("admin_undi") }),
      el("label", { className: "lbl", textContent: "Pilih penerima sendiri (bulan " + res.periode + ")" }), siapa,
      el("button", { className: "btn hijau", style: "margin-top:8px;", textContent: "Tambahkan", onclick: () => { if (siapa.value.trim() && confirm("Beri paket ke @" + siapa.value.trim() + "?")) jalankan("admin_pilih", { username: siapa.value.trim() }); } }));

    const kartu = res.daftar.map((x) => {
      const k = x.kirim;
      const c = el("div", { className: "card" },
        el("div", { className: "baris" }, el("b", { textContent: "@" + x.username }),
          el("span", { className: "chip " + (x.status === "dikirim" ? "ok" : x.status === "batal" ? "gagal" : "tunggu"), textContent: x.status })),
        el("div", { className: "kecil", textContent: x.periode + " · putaran " + x.putaran + (x.manual ? " · dipilih manual" : "") + " · " + x.isi + (x.resi ? " · resi " + x.resi : "") }));
      const belumKunci = x.status === "terpilih";
      if (!belumKunci && x.status !== "dikunci") return c;
      c.append(el("div", { style: "font-size:13px;margin-top:8px;white-space:pre-line;", textContent: k ? k.nama + "\n" + k.no_hp + "\n" + k.alamat : "Alamat sudah dihapus anggota." }));
      const aksi = el("div", { className: "aksi" });
      if (k) {
        const wa = k.no_hp.replace(/^\+/, "").replace(/^0/, "62");
        aksi.append(...[
          el("button", { className: "btn abu", textContent: "Salin alamat", onclick: () => navigator.clipboard.writeText(k.nama + "\n" + k.no_hp + "\n" + k.alamat) }),
          el("a", { className: "btn hijau", style: "text-decoration:none;", target: "_blank", rel: "noopener", textContent: belumKunci ? "Tanya kesiapan via WA" : "Kabari via WA",
            href: "https://wa.me/" + wa + "?text=" + encodeURIComponent("Halo " + k.nama + ", kamu dapat paket ToFarmer bulan " + x.periode + ": " + x.isi + " 🌿" + (belumKunci ? " Apakah bisa menerima kiriman di alamat yang terdaftar?" : " Paket sedang kami siapkan untuk dikirim.")) }),
          !belumKunci && el("button", { className: "btn hijau", textContent: "Tandai dikirim", onclick: () => { const resi = prompt("Nomor resi (boleh kosong)"); if (resi !== null) jalankan("admin_status", { id: x.id, status: "dikirim", resi }); } })].filter(Boolean));
      }
      if (belumKunci) {
        if (k) aksi.append(el("button", { className: "btn hijau", textContent: "🔒 Kunci untuk dikirim", onclick: () => { if (confirm("Kunci @" + x.username + "? Setelah dikunci tidak bisa diundi ulang.")) jalankan("admin_kunci", { id: x.id }); } }));
        if (x.periode === res.periode) aksi.append(el("button", { className: "btn abu", textContent: "🎲 Undi ulang", onclick: () => { if (confirm("Ganti @" + x.username + " dengan pemenang lain? Gilirannya tidak hangus.")) jalankan("admin_undi_ulang", { id: x.id }); } }));
      }
      if (belumKunci || !k) aksi.append(el("button", { className: "btn merah", textContent: "Batalkan", onclick: () => { if (confirm("Batalkan paket untuk @" + x.username + "?")) jalankan("admin_status", { id: x.id, status: "batal" }); } }));
      c.append(aksi);
      return c;
    });
    konten.replaceChildren(...(info ? [el("div", { className: "card", textContent: info })] : []), atur, ...kartu);
  };
})();
