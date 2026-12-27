// Penonton simulasi untuk latihan sebelum live dan untuk halaman demo.
import { KEJADIAN } from './engine.js';

const NAMA = ['Budi Santoso', 'sitiaisyah', 'Rizky', 'dewi.lestari', 'Agus', 'Putri', 'bang_jago', 'Nurul', 'Fajar', 'Intan', 'Yoga', 'mamah muda', 'Reza', 'Lina', 'Dimas', 'Ayu', 'Joko', 'Tiara', 'Hendra', 'Wulan', 'Eko', 'Rara', 'Bayu', 'Mega'];
const PESAN = ['bakso satu', 'bakso dua pedas', 'mie ayam', 'mie ayam pedes', 'sate dua', 'nasgor pedas', 'nasi goreng satu', 'es teh', 'es teh 2', 'BAKSOOO', 'joget', 'jadi oyen', 'bakso jadi mutiara'];
const HADIAH = [['Mawar', 1], ['Donat', 30], ['Topi', 99], ['Galaksi', 1000]];

export function buatPenontonPalsu(kirim, acak = Math.random) {
  const pilih = (a) => a[Math.floor(acak() * a.length)];
  const orang = () => { const nama = pilih(NAMA); return { id: `uji:${nama}`, nama }; };
  const sisa = { komentar: 0.5, like: 1, follow: 9, gift: 14, bantu: 2 };
  const ulang = { komentar: 1.6, like: 1.1, follow: 22, gift: 28, bantu: 1.1 };
  return {
    tick(dt, kejadian) {
      for (const j of Object.keys(sisa)) {
        sisa[j] -= dt;
        if (sisa[j] > 0) continue;
        sisa[j] = ulang[j] * (0.5 + acak());
        if (j === 'komentar') kirim({ ...orang(), jenis: j, teks: pilih(PESAN) });
        else if (j === 'like') kirim({ ...orang(), jenis: j, jumlah: 3 + Math.floor(acak() * 12) });
        else if (j === 'follow') kirim({ ...orang(), jenis: j });
        else if (j === 'gift') { const [hadiah, koin] = pilih(HADIAH); kirim({ ...orang(), jenis: j, hadiah, jumlah: 1, koin }); }
        else if (kejadian) kirim({ ...orang(), jenis: 'komentar', teks: KEJADIAN[kejadian].kata });
      }
    },
  };
}
