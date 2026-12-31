import re
from pathlib import Path

p = Path("index.html")
src = p.read_text(encoding="utf-8")
if 'class="hint"' in src or "class='hint'" in src:  # guard
    print("patch_all_hints.py: sudah dipatch")
    raise SystemExit(0)

css_anchor = "#copyDetail{width:100%;margin-top:10px}"
css_add = css_anchor + "\n.hint{display:block;margin-top:3px;font-size:11.5px;line-height:1.35;color:var(--mut)}"
assert css_anchor in src, "CSS anchor missing"
src = src.replace(css_anchor, css_add, 1)

summary_hints = {
    "Kertas": "Ukuran media cetak dan orientasi halaman.",
    "Ukuran stiker": "Dimensi stiker, jarak antar slot, margin, dan garis potong.",
    "Gambar (opsional)": "Multi-gambar (tersimpan di IndexedDB); jumlah per gambar mengatur total stiker.",
    "Teks & output": "Label, nomor otomatis, gaya, offset cetak, dan opsi PDF.",
    "Preset": "Simpan, hapus, backup, dan restore konfigurasi JSON.",
    "Pengaturan aplikasi": "Judul, warna aksen, satuan ukur, dan kamus ganti teks.",
}
for title, text in summary_hints.items():
    pat = rf"(<summary>{re.escape(title)}</summary>)"
    src, n = re.subn(pat, rf"\1<small class='hint'>{text}</small>", src, count=1)
    assert n == 1, f"Summary not found: {title}"

id_hints = {
    "paperSize": "Ukuran standar; ubah lebar/tinggi akan pindah ke Custom.",
    "paperW": "Lebar kertas sebelum orientasi.",
    "paperH": "Tinggi kertas sebelum orientasi.",
    "orientation": "Tukar lebar/tinggi saat preview dan ekspor.",
    "stickerW": "Lebar tiap stiker.",
    "stickerH": "Tinggi tiap stiker.",
    "gapX": "Jarak horizontal antar stiker.",
    "gapY": "Jarak vertikal antar stiker.",
    "mTop": "Batas aman atas.",
    "mBottom": "Batas aman bawah.",
    "mLeft": "Batas aman kiri.",
    "mRight": "Batas aman kanan.",
    "center": "Ratakan grid ke tengah area margin.",
    "drawBorder": "Cetak garis tepi/potong tiap stiker.",
    "fitMode": "Cara gambar menyesuaikan kotak stiker.",
    "textMode": "Posisi label relatif terhadap gambar.",
    "labels": "Teks berulang; pisahkan dengan koma atau baris baru.",
    "numStart": "Angka awal pengganti {n}.",
    "numPad": "Panjang digit nol di depan {n}.",
    "color": "Warna huruf label.",
    "bg": "Warna dasar di belakang stiker.",
    "font": "Jenis huruf label.",
    "scale": "Pengali ukuran huruf.",
    "radius": "Kelengkungan sudut stiker dan klip.",
    "startAt": "Lewati slot awal pada halaman pertama.",
    "marks": "Garis bantu potong di luar grid.",
    "quantity": "Total stiker (terkunci jika pakai gambar).",
    "inset": "Jarak konten ke dalam dari tepi stiker.",
    "offX": "Kompensasi geser horizontal printer.",
    "offY": "Kompensasi geser vertikal printer.",
    "cut": "Warna garis potong & border.",
    "rot": "Rotasi 90° searah jarum jam per gambar.",
    "nomor": "Tampilkan info halaman di pojok PDF.",
    "preset": "Muat konfigurasi tersimpan.",
    "appTitle": "Judul halaman dan header.",
    "accent": "Warna utama UI dan theme-color.",
    "unit": "Konversi tampilan nilai panjang.",
    "texts": "Ganti label UI, format lama=baru per baris.",
    "filename": "Nama output; kosongkan untuk timestamp.",
}
for el_id, text in id_hints.items():
    pat = rf'(<label(?:\s+[^>]*)?>.*?\bid="{re.escape(el_id)}"[^>]*>.*?</label>)'
    src, n = re.subn(pat, rf"\1<small class='hint'>{text}</small>", src, count=1, flags=re.S)
    assert n == 1, f"Label not found for #{el_id}"

btn_hints = {
    "fill": "Set jumlah ke sisa slot halaman aktif.",
    "auto": "Cari orientasi & rasio stiker dengan muatan terbanyak.",
    "genap": "Tambah jumlah agar halaman terakhir penuh.",
    "savePreset": "Simpan setelan aktif ke preset.",
    "delPreset": "Hapus preset terpilih.",
    "backup": "Unduh semua preset sebagai JSON.",
    "restoreBtn": "Impor preset dari file JSON.",
    "reset": "Hapus setelan tersimpan dan muat ulang.",
    "copyDetail": "Salin ringkasan ukuran ke clipboard.",
    "png": "Unduh halaman preview saat ini sebagai PNG.",
    "export": "Buat PDF (native share, /save server, atau download).",
}
for btn_id, text in btn_hints.items():
    pat = rf'(<button\b[^>]*\bid="{re.escape(btn_id)}"[^>]*>.*?</button>)'
    src, n = re.subn(pat, rf"\1<small class='hint'>{text}</small>", src, count=1, flags=re.S)
    assert n == 1, f"Button not found for #{btn_id}"

p.write_text(src, encoding="utf-8")
print("All hints patched.")
