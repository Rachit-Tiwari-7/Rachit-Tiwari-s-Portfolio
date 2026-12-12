import { quality } from './performance';
import * as THREE from 'three';

/**
 * 12 comic-bordered photo cards for the 3D curling spline -> 4x3 grid showcase.
 * Each card loads its aspect-matched, WebP-compressed photograph from /cards/
 * and composites it into a high-res comic panel frame with bold ink borders.
 */
export const PORTFOLIO_CARDS = [
  {
    id: 'gsoc-innovators',
    title: 'Summer of Code — GSoC Innovators',
    tag: 'Hackathon / 01',
    imageUrl: '/cards/card-01.webp',
  },
  {
    id: 'genai-hackathon',
    title: 'GenAI Hackathon — Trophy & Certs',
    tag: 'Award / 02',
    imageUrl: '/cards/card-02.webp',
  },
  {
    id: 'csi-team-rocket',
    title: 'CSI Chapter — Team Rocket',
    tag: 'Achievement / 03',
    imageUrl: '/cards/card-03.webp',
  },
  {
    id: 'hilltop-ride',
    title: 'Hilltop Ride — Monsoon Overcast',
    tag: 'Portrait / 04',
    imageUrl: '/cards/card-04.webp',
  },
  {
    id: 'baraat-energy',
    title: 'Baraat Energy — Full Send',
    tag: 'Celebration / 05',
    imageUrl: '/cards/card-05.webp',
  },
  {
    id: 'wedding-lights',
    title: 'Wedding Night — Lights & Crew',
    tag: 'Memories / 06',
    imageUrl: '/cards/card-06.webp',
  },
  {
    id: 'twilight-courtyard',
    title: 'Twilight Courtyard — Winter Shawl',
    tag: 'Evening / 07',
    imageUrl: '/cards/card-07.webp',
  },
  {
    id: 'rooftop-terrace',
    title: 'Rooftop Terrace — Squad Lift',
    tag: 'Friends / 08',
    imageUrl: '/cards/card-08.webp',
  },
  {
    id: 'haldi-family',
    title: 'Haldi Ceremony — Family Frame',
    tag: 'Tradition / 09',
    imageUrl: '/cards/card-09.webp',
  },
  {
    id: 'home-laughs',
    title: 'Home Laughs — Stitch & Smiles',
    tag: 'Family / 10',
    imageUrl: '/cards/card-10.webp',
  },
  {
    id: 'good-boy',
    title: 'Quiet Company — Good Boy',
    tag: 'Moments / 11',
    imageUrl: '/cards/card-11.webp',
  },
  {
    id: 'day-one-archive',
    title: 'Day One — Party Hat & Sweater',
    tag: 'Archive / 12',
    imageUrl: '/cards/card-12.webp',
  },
];

const TAPE_COLORS = [
  'rgba(217, 236, 122, 0.82)', // lime washi
  'rgba(244, 173, 184, 0.82)', // rose washi
  'rgba(154, 212, 235, 0.82)', // sky washi
  'rgba(248, 206, 120, 0.84)', // amber washi
];

function drawComicPhotoCard(ctx, w, h, pad, artW, artH, index, img) {
  // Warm cream comic archival paper frame
  ctx.fillStyle = '#fdf9ef';
  ctx.fillRect(0, 0, w, h);

  // Hard comic offset shadow behind inner photo window
  ctx.fillStyle = '#161311';
  ctx.beginPath();
  ctx.roundRect(pad + 12, pad + 12, artW, artH, 16);
  ctx.fill();

  // Inner photo clipped to rounded comic panel window
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, artW, artH, 16);
  ctx.clip();

  if (img) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const boxRatio = artW / artH;
    let dw = artW;
    let dh = artH;
    let dx = pad;
    let dy = pad;
    if (imgRatio > boxRatio) {
      dw = artH * imgRatio;
      dx = pad - (dw - artW) * 0.5;
    } else {
      dh = artW / imgRatio;
      dy = pad - (dh - artH) * 0.5;
    }
    ctx.drawImage(img, dx, dy, dw, dh);
  } else {
    ctx.fillStyle = '#e9dec4';
    ctx.fillRect(pad, pad, artW, artH);
  }
  ctx.restore();

  // Bold comic ink border around photo window
  ctx.strokeStyle = '#161311';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.roundRect(pad, pad, artW, artH, 16);
  ctx.stroke();

  // Bold comic ink outer card border
  ctx.strokeStyle = '#161311';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, w - 22, h - 22);

  // Washi-tape strip at top-center with comic ink outline
  ctx.save();
  ctx.translate(w * 0.5, 36);
  ctx.rotate((index % 2 === 0 ? -1 : 1) * 0.032);
  ctx.fillStyle = TAPE_COLORS[index % TAPE_COLORS.length];
  ctx.fillRect(-170, -24, 340, 52);
  ctx.strokeStyle = '#161311';
  ctx.lineWidth = 5.5;
  ctx.strokeRect(-170, -24, 340, 52);
  ctx.restore();
}

const previews = import.meta.glob('../assets/preview/*.webp', {
  eager: true, query: '?url', import: 'default',
});

export function previewUrl(card) {
  return previews['../assets/preview/' + card.imageUrl.split('/').pop()];
}

export function createCardTextures() {
  return PORTFOLIO_CARDS.map((card, index) => {
    const canvas = document.createElement('canvas');
    const w = 2048, h = 1116;
    canvas.width = quality.texture;
    canvas.height = Math.round(quality.texture * h / w);
    const ctx = canvas.getContext('2d');
    ctx.scale(canvas.width / w, canvas.height / h);
    const pad = 38;
    const artW = w - pad * 2;
    const artH = h - pad * 2;

    drawComicPhotoCard(ctx, w, h, pad, artW, artH, index, null);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = 4;
    texture.needsUpdate = true;

    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      drawComicPhotoCard(ctx, w, h, pad, artW, artH, index, img);
      texture.needsUpdate = true;
    };
    img.onerror = () => {
      img.onerror = null;
      img.src = card.imageUrl;
    };
    img.src = previewUrl(card);
    texture.addEventListener('dispose', () => { img.onload = img.onerror = null; });

    return texture;
  });
}
