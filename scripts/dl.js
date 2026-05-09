import https from 'https';
import fs from 'fs';

const files = [
  { url: "https://drive.google.com/uc?export=download&id=1mNd_dziJEeSh3gogdurEUfQ1mWtp0r8B", dest: "public/bgm.mp3" },
  { url: "https://drive.google.com/uc?export=download&id=1nkAdDnjr6a2Cx1hAYEps-0TlXKCL45lU", dest: "public/tap.mp3" },
  { url: "https://drive.google.com/uc?export=download&id=1AjqRpaqI7oA6o-kCA0b2v3OIDOAPRMwP", dest: "public/start_tap.mp3" },
  { url: "https://drive.google.com/uc?export=download&id=17rK50x3qvfAD8E8pr2bQtm_84x5g9WpO", dest: "public/tile_tap.mp3" }
];

function dl(u, dest) {
  https.get(u, res => {
    if ([301, 302, 303, 307].includes(res.statusCode)) {
      console.log('Redirecting to:', res.headers.location);
      dl(res.headers.location, dest);
    } else {
      console.log('Status code:', res.statusCode);
      if (res.statusCode !== 200) {
        console.error('Failed to download', dest);
        return;
      }
      const file = fs.createWriteStream(dest);
      res.pipe(file);
      file.on('finish', () => { file.close(); console.log('Downloaded successfully:', dest); });
    }
  }).on('error', err => {
    console.error('Error:', err.message);
  });
}

// ensure public directory exists
if (!fs.existsSync('public')) fs.mkdirSync('public', { recursive: true });

files.forEach(f => dl(f.url, f.dest));

