from pathlib import Path
import re

p = Path("index.html")
src = p.read_text(encoding="utf-8")

css_anchor = "#copyDetail{width:100%;margin-top:10px}"
if ".hint{" not in src:
    src = src.replace(
        css_anchor,
        css_anchor + "\n.hint{display:block;margin-top:3px;font-size:11.5px;line-height:1.35;color:var(--mut);grid-column:1/-1}",
        1,
    )

def add_after(html, pattern, hint, flags=0):
    if hint in html:
        return html, 0
    tag = f'<small class="hint">{hint}</small>'
    return re.subn(pattern, rf"\1{tag}", html, count=1, flags=flags)

summaries = {
    "Kertas": "Ukuran kertas & orientasi.",
    "Ukuran stiker": "Dimensi, jarak, margin, dan garis potong.",
    "Gambar (opsional)": "Multi-gambar (IndexedDB); jumlah menentukan total stiker.",
    "Teks & output": "Label, nomor {n}, gaya, offset, dan PDF.",
    "Preset": "Simpan, hapus, backup, dan restore JSON.",
    "Pengaturan aplikasi": "Judul, aksen, satuan, dan ganti teks.",
}
for k, v in summaries.items():
    src, _ = add_after(src, rf"(<summary>{re.escape(k)}</summary>)", v)

labels = {
    "paperSize": "Preset standar; ubah ukuran jadi Custom.",
    "paperW": "Lebar kertas awal.",
    "paperH": "Tinggi kertas awal.",
    "orientation": "Tukar lebar/tinggi saat render.",
    "stickerW": "Lebar stiker.",
    "stickerH": "Tinggi stiker.",
    "gapX": "Jarak horizontal antar stiker.",
    "gapY": "Jarak vertikal antar stiker.",
    "mTop": "Margin atas.",
    "mBottom": "Margin bawah.",
    "mLeft": "Margin kiri.",
    "mRight": "Margin kanan.",
    "center": "Ratakan grid ke tengah margin.",
    "drawBorder": "Gambar garis tepi stiker.",
    "fitMode": "Cara gambar mengisi kotak.",
    "textMode": "Posisi label terhadap gambar.",
    "labels": "Teks berulang (koma/baris baru).",
    "numStart": "Angka awal {n}.",
    "numPad": "Jumlah digit {n}.",
    "color": "Warna teks label.",
    "bg": "Warna latar stiker.",
    "font": "Font label.",
    "scale": "Skala ukuran teks.",
    "radius": "Radius sudut stiker.",
    "startAt": "Mulai dari slot ke-N.",
    "marks": "Tanda potong di luar grid.",
    "quantity": "Total stiker (terkunci jika ada gambar).",
    "inset": "Jarak isi dari tepi stiker.",
    "offX": "Geser cetak horizontal.",
    "offY": "Geser cetak vertikal.",
    "cut": "Warna garis potong.",
    "rot": "Putar gambar 90°.",
    "nomor": "Nomor halaman di PDF.",
    "preset": "Pilih preset tersimpan.",
    "appTitle": "Judul aplikasi.",
    "accent": "Warna tema utama.",
    "unit": "Satuan panjang tampilan.",
    "texts": "Ganti teks UI (lama=baru).",
    "filename": "Nama PDF (kosong = otomatis).",
}
for k, v in labels.items():
    src, _ = add_after(src, rf'(<label(?:\s+[^>]*)?>[^<]*<[^>]*\bid="{re.escape(k)}"[^>]*>.*?</label>)', v, re.S)

buttons = {
    "fill": "Isi sisa slot halaman ini.",
    "auto": "Cari orientasi & ukuran termuat.",
    "genap": "Genapkan halaman terakhir.",
    "savePreset": "Simpan setelan ke preset.",
    "delPreset": "Hapus preset terpilih.",
    "backup": "Ekspor preset JSON.",
    "restoreBtn": "Impor preset JSON.",
    "reset": "Reset semua setelan.",
    "copyDetail": "Salin rincian ukuran.",
    "png": "Ekspor halaman aktif ke PNG.",
    "export": "Buat & simpan/unduh PDF.",
}
for k, v in buttons.items():
    src, _ = add_after(src, rf'(<button\b[^>]*\bid="{re.escape(k)}"[^>]*>.*?</button>)', v, re.S)

p.write_text(src, encoding="utf-8")
print("hints:", src.count('class="hint"'))
