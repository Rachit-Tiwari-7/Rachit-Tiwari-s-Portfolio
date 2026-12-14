import { quality } from './performance';
import * as THREE from 'three';
import { PORTFOLIO_CARDS, previewUrl } from './cardPhotos';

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

const CARD_WIDTH = 2048;
const CARD_HEIGHT = 1116;
const FRAME_PADDING = 38;

function makeCardTexture(index, width, image = null) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round(width * CARD_HEIGHT / CARD_WIDTH);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / CARD_WIDTH, canvas.height / CARD_HEIGHT);
  drawCard(ctx, index, image);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  return texture;
}

function drawCard(ctx, index, image) {
  drawComicPhotoCard(ctx, CARD_WIDTH, CARD_HEIGHT, FRAME_PADDING,
    CARD_WIDTH - FRAME_PADDING * 2, CARD_HEIGHT - FRAME_PADDING * 2, index, image);
}

export function createCardTextures(onTextureReady) {
  const pending = new Set();
  let nextDetail = 0;
  let activeDetails = 0;
  let detailStarted = false;

  function loadPhoto(url, priority, complete) {
    const image = new Image();
    pending.add(image);
    image.decoding = 'async';
    image.fetchPriority = priority;
    const finish = (photo) => {
      pending.delete(image);
      image.onload = image.onerror = null;
      complete(photo);
    };
    image.onload = () => finish(image);
    image.onerror = () => finish(null);
    image.src = url;
  }

  const textures = PORTFOLIO_CARDS.map((card, index) => {
    const texture = makeCardTexture(index, quality.texture);
    const paintPreview = (photo) => {
      if (!photo || textures[index] !== texture) return;
      drawCard(texture.image.getContext('2d'), index, photo);
      texture.needsUpdate = true;
      onTextureReady(index, texture);
    };
    loadPhoto(previewUrl(card), 'auto', (photo) => {
      if (photo) paintPreview(photo);
      else if (textures[index] === texture) loadPhoto(card.imageUrl, 'low', paintPreview);
    });
    return texture;
  });

  function loadMoreDetails() {
    while (activeDetails < 3 && nextDetail < textures.length) {
      const index = nextDetail++;
      activeDetails++;
      const url = PORTFOLIO_CARDS[index].imageUrl.replace('/cards/', '/cards/detail/');
      loadPhoto(url, 'low', (photo) => {
        if (photo) {
          const oldTexture = textures[index];
          const detail = makeCardTexture(index, photo.naturalWidth, photo);
          textures[index] = detail;
          onTextureReady(index, detail);
          oldTexture.dispose();
        }
        activeDetails--;
        loadMoreDetails();
      });
    }
  }

  return {
    textures,
    loadDetails() {
      if (detailStarted) return;
      detailStarted = true;
      loadMoreDetails();
    },
    dispose() {
      pending.forEach((image) => {
        image.onload = image.onerror = null;
        image.removeAttribute('src');
      });
      pending.clear();
      textures.forEach((texture) => texture.dispose());
    },
  };
}
