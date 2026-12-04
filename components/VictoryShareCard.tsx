'use client';

import React, { useMemo, useState } from 'react';
import {
  buildInstagramCaption,
  formatPlayerHandle,
  getVictoryPersona,
  truncateLabel,
} from '@/lib/game/victory-card';
import './VictoryShareCard.css';

export interface VictoryCardItem {
  id: string;
  label: string;
  image: string;
}

export interface VictoryShareCardProps {
  playerName: string;
  playerInstagram?: string;
  playerCity?: string;
  moves: number;
  pairs: number;
  durationSeconds: number;
  livesLeft: number;
  totalLives: number;
  brandIg: string;
  matchedCards: VictoryCardItem[];
}

function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function fillRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient,
  stroke?: { color: string; width: number },
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.width;
    ctx.stroke();
  }
}

function wrapCanvasLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawCrown(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.14);
  ctx.beginPath();
  ctx.moveTo(-42, 16);
  ctx.lineTo(-48, -22);
  ctx.lineTo(-20, -2);
  ctx.lineTo(0, -32);
  ctx.lineTo(20, -2);
  ctx.lineTo(48, -22);
  ctx.lineTo(42, 16);
  ctx.closePath();
  ctx.fillStyle = '#f59e0b';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#2b1717';
  ctx.stroke();
  ctx.restore();
}

async function renderVictoryStoryBlob(props: VictoryShareCardProps): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');

  const persona = getVictoryPersona(props.moves, props.pairs, props.durationSeconds, props.livesLeft);
  const playerHandle = formatPlayerHandle(props.playerInstagram);
  const cleanName = truncateLabel(props.playerName || 'Pemain Svarga', 26);
  const seconds = Math.max(1, Math.round(props.durationSeconds * 10) / 10);
  const cards = props.matchedCards.slice(0, 4);

  const [mascotImg, ...dishImgs] = await Promise.all([
    loadCanvasImage('/img/maskot2.png'),
    ...cards.map((c) => loadCanvasImage(c.image)),
  ]);

  // 1. Warm Story Background (Svarga espresso + soft terracotta glow)
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#231212');
  bgGrad.addColorStop(0.55, '#3b1f1c');
  bgGrad.addColorStop(1, '#231212');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.8, H * 0.16, 40, W * 0.8, H * 0.16, 520);
  glow.addColorStop(0, 'rgba(255, 138, 76, 0.28)');
  glow.addColorStop(1, 'rgba(255, 138, 76, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Subtle decorative arcade dots in backdrop
  ctx.fillStyle = 'rgba(255, 224, 194, 0.08)';
  for (let gx = 80; gx < W; gx += 120) {
    for (let gy = 100; gy < H; gy += 120) {
      ctx.beginPath();
      ctx.arc(gx, gy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2. Top Safe-Zone Tag
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd3a8';
  ctx.font = '800 28px Inter, system-ui, sans-serif';
  ctx.fillText('★  SECRET EASTER EGG UNLOCKED  ★', W / 2, 165);

  // 3. Outer Espresso Frame + Cream Collectible Ticket
  const frameX = 86;
  const frameY = 220;
  const frameW = W - frameX * 2;
  const frameH = 1440;
  fillRoundedRect(ctx, frameX, frameY, frameW, frameH, 56, '#482621', {
    color: 'rgba(255, 214, 176, 0.28)',
    width: 3,
  });

  const cardX = frameX + 24;
  const cardY = frameY + 24;
  const cardW = frameW - 48;
  const cardH = frameH - 48;
  fillRoundedRect(ctx, cardX, cardY, cardW, cardH, 42, '#fff9f2');

  // Top Header Inside Ticket
  fillRoundedRect(ctx, cardX + 36, cardY + 38, 340, 48, 24, '#ffefe4');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9f4528';
  ctx.font = '800 22px Inter, system-ui, sans-serif';
  ctx.fillText('SVARGA MEMORY GAME', cardX + 62, cardY + 70);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#8b7b72';
  ctx.font = '800 22px Inter, system-ui, sans-serif';
  ctx.fillText('100% HALAL & LUCKY', cardX + cardW - 40, cardY + 70);

  // 4. Mascot + Crown + Speech Bubble
  const mascotCx = cardX + 185;
  const mascotCy = cardY + 250;
  ctx.beginPath();
  ctx.arc(mascotCx, mascotCy, 110, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe5ca';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#2b1717';
  ctx.stroke();

  if (mascotImg) {
    ctx.drawImage(mascotImg, mascotCx - 85, mascotCy - 85, 170, 170);
  }
  drawCrown(ctx, mascotCx - 6, mascotCy - 118);

  // Speech bubble
  const bubX = cardX + 320;
  const bubY = cardY + 150;
  const bubW = cardW - 360;
  const bubH = 185;
  fillRoundedRect(ctx, bubX + 8, bubY + 8, bubW, bubH, 28, '#2b1717');
  fillRoundedRect(ctx, bubX, bubY, bubW, bubH, 28, '#ffffff', { color: '#2b1717', width: 5 });

  ctx.textAlign = 'left';
  ctx.fillStyle = '#2b1717';
  ctx.font = '800 30px Inter, system-ui, sans-serif';
  const bubbleLines = wrapCanvasLines(ctx, persona.bubble, bubW - 52).slice(0, 3);
  bubbleLines.forEach((line, idx) => {
    ctx.fillText(line, bubX + 26, bubY + 64 + idx * 42);
  });

  // 5. Rank Badge + Title + Subtitle
  ctx.textAlign = 'center';
  fillRoundedRect(ctx, W / 2 - 220, cardY + 405, 440, 48, 14, '#d97706');
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px Inter, system-ui, sans-serif';
  ctx.fillText(persona.badge, W / 2, cardY + 437);

  ctx.fillStyle = '#2b1717';
  ctx.font = '900 54px Inter, system-ui, sans-serif';
  const titleLines = wrapCanvasLines(ctx, persona.title, cardW - 80).slice(0, 2);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, cardY + 518 + idx * 62);
  });

  ctx.fillStyle = '#6b5e57';
  ctx.font = '600 27px Inter, system-ui, sans-serif';
  const subLines = wrapCanvasLines(ctx, persona.subtitle, cardW - 110).slice(0, 2);
  subLines.forEach((line, idx) => {
    ctx.fillText(line, W / 2, cardY + 622 + idx * 38);
  });

  // 6. Winner Name Plate
  const plateX = cardX + 48;
  const plateY = cardY + 706;
  const plateW = cardW - 96;
  const plateH = playerHandle || props.playerCity ? 168 : 132;
  fillRoundedRect(ctx, plateX, plateY, plateW, plateH, 28, '#ffffff', {
    color: '#eadad0',
    width: 3,
  });

  ctx.fillStyle = '#a1654c';
  ctx.font = '800 20px Inter, system-ui, sans-serif';
  ctx.fillText('PEMENANG RESMI', W / 2, plateY + 42);

  ctx.fillStyle = '#2b1717';
  ctx.font = '900 44px Inter, system-ui, sans-serif';
  ctx.fillText(cleanName, W / 2, plateY + 96);

  if (playerHandle || props.playerCity) {
    const metaTag = [playerHandle, props.playerCity?.trim()].filter(Boolean).join('  •  ');
    ctx.fillStyle = '#9f4528';
    ctx.font = '700 25px Inter, system-ui, sans-serif';
    ctx.fillText(truncateLabel(metaTag, 38), W / 2, plateY + 138);
  }

  // 7. Fanned Mini Matched Dimsum Cards
  const fanY = plateY + plateH + 115;
  const fanSpacing = 148;
  const fanStartX = W / 2 - ((cards.length - 1) * fanSpacing) / 2;
  const tilts = [-0.12, -0.04, 0.04, 0.12];
  cards.forEach((card, idx) => {
    const cx = fanStartX + idx * fanSpacing;
    const tilt = tilts[idx] ?? 0;
    ctx.save();
    ctx.translate(cx, fanY);
    ctx.rotate(tilt);
    fillRoundedRect(ctx, -68, -76, 136, 152, 20, '#ffffff', { color: '#16a34a', width: 5 });
    const img = dishImgs[idx];
    if (img) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(-58, -66, 116, 132, 14);
      ctx.clip();
      ctx.drawImage(img, -58, -66, 116, 132);
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(58, -66, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#16a34a';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 20px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓', 58, -59);
    ctx.restore();
  });

  // 8. Perforated Ticket Line + Side Notches
  const divY = cardY + 1105;
  ctx.save();
  ctx.setLineDash([14, 12]);
  ctx.strokeStyle = '#dfcbbd';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cardX + 26, divY);
  ctx.lineTo(cardX + cardW - 26, divY);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#482621';
  ctx.beginPath();
  ctx.arc(cardX, divY, 22, 0, Math.PI * 2);
  ctx.arc(cardX + cardW, divY, 22, 0, Math.PI * 2);
  ctx.fill();

  // 9. Stats Pills Row
  const statW = (cardW - 128) / 3;
  const statY = divY + 34;
  const stats = [
    { label: 'WAKTU', value: `${seconds} dtk` },
    { label: 'LANGKAH', value: `${props.moves}x` },
    { label: 'NYAWA', value: `${props.livesLeft}/${props.totalLives}` },
  ];
  stats.forEach((st, idx) => {
    const sx = cardX + 44 + idx * (statW + 20);
    fillRoundedRect(ctx, sx, statY, statW, 100, 20, '#ffffff', { color: '#eadad0', width: 2.5 });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#938278';
    ctx.font = '800 18px Inter, system-ui, sans-serif';
    ctx.fillText(st.label, sx + statW / 2, statY + 38);
    ctx.fillStyle = '#2b1717';
    ctx.font = '900 32px Inter, system-ui, sans-serif';
    ctx.fillText(st.value, sx + statW / 2, statY + 80);
  });

  // 10. Invite Call-to-Action Footer inside Card
  const footY = statY + 124;
  fillRoundedRect(ctx, cardX + 44, footY, cardW - 88, 122, 24, '#2b1717');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd3a8';
  ctx.font = '800 22px Inter, system-ui, sans-serif';
  ctx.fillText('BERANI ADU INGATAN? REBUT VOUCHERNYA!', W / 2, footY + 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px Inter, system-ui, sans-serif';
  ctx.fillText(`svargadimsum.com/game  •  ${props.brandIg}`, W / 2, footY + 90);

  // Bottom IG Safe Zone Hint
  ctx.fillStyle = 'rgba(255, 250, 245, 0.72)';
  ctx.font = '700 24px Inter, system-ui, sans-serif';
  ctx.fillText('Klaim & main gratis setiap hari — mention kami di Story!', W / 2, 1748);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Gagal membuat gambar PNG'));
    }, 'image/png');
  });
}

export default function VictoryShareCard(props: VictoryShareCardProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 30 });
  const [exporting, setExporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const persona = useMemo(
    () => getVictoryPersona(props.moves, props.pairs, props.durationSeconds, props.livesLeft),
    [props.moves, props.pairs, props.durationSeconds, props.livesLeft],
  );
  const playerHandle = formatPlayerHandle(props.playerInstagram);
  const seconds = Math.max(1, Math.round(props.durationSeconds * 10) / 10);
  const previewCards = props.matchedCards.slice(0, 4);
  const tilts = ['-7deg', '-2deg', '2deg', '7deg'];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 14,
      ry: (x - 0.5) * 16,
      gx: Math.round(x * 100),
      gy: Math.round(y * 100),
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 30 });

  const downloadBlob = (blob: Blob) => {
    const slugName = (props.playerName || 'pemenang')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'pemenang';
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `svarga-winner-${slugName}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleDownloadStory = async () => {
    if (exporting) return;
    setExporting(true);
    setStatusMsg('');
    try {
      const blob = await renderVictoryStoryBlob(props);
      downloadBlob(blob);
      setStatusMsg(`Kartu Story IG tersimpan! Upload & tag ${props.brandIg} ya.`);
    } catch {
      setStatusMsg('Gagal membuat gambar. Kamu bisa screenshot kartu di atas.');
    } finally {
      setExporting(false);
    }
  };

  const handleShareInstagram = async () => {
    if (exporting) return;
    setExporting(true);
    setStatusMsg('');
    const caption = buildInstagramCaption({
      playerName: props.playerName,
      moves: props.moves,
      durationSeconds: props.durationSeconds,
      brandIg: props.brandIg,
    });

    try {
      const blob = await renderVictoryStoryBlob(props);
      const file = new File([blob], 'svarga-winner-story.png', { type: 'image/png' });

      if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Pemenang Svarga Memory Game!',
          text: caption,
        });
        setStatusMsg('Kartu siap diposting! Jangan lupa tag kami ya.');
      } else {
        downloadBlob(blob);
        try {
          await navigator.clipboard.writeText(caption);
          setStatusMsg(`Gambar diunduh & caption disalin! Upload ke Story IG dan tag ${props.brandIg}.`);
        } catch {
          setStatusMsg(`Gambar diunduh! Upload ke Story IG dan tag ${props.brandIg}.`);
        }
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        setStatusMsg('Share dibatalkan atau gagal. Gunakan tombol Simpan PNG di atas.');
      }
    } finally {
      setExporting(false);
    }
  };

  const handleCopyCaption = async () => {
    const caption = buildInstagramCaption({
      playerName: props.playerName,
      moves: props.moves,
      durationSeconds: props.durationSeconds,
      brandIg: props.brandIg,
    });
    try {
      await navigator.clipboard.writeText(caption);
      setStatusMsg(`Caption tantangan disalin! Siap ditempel ke Instagram.`);
    } catch {
      setStatusMsg('Gagal menyalin caption otomatis.');
    }
  };

  return (
    <div className="victory-egg-section">
      <div className="victory-egg-header">
        <span className="victory-egg-kicker">
          <i className="fas fa-gift" aria-hidden="true" />
          Easter Egg Terbuka
        </span>
        <h4>Kartu Pemenang Untuk Story Instagram</h4>
        <p>
          Geser atau sentuh kartunya untuk efek 3D! Kode vouchermu tetap aman disembunyikan agar bebas dipamerin ke teman-teman.
        </p>
      </div>

      <div className="victory-3d-stage">
        <div
          className="victory-3d-card"
          onPointerMove={handlePointerMove}
          onPointerLeave={resetTilt}
          style={{
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          }}
        >
          <div
            className="victory-3d-sheen"
            style={{ '--gx': `${tilt.gx}%`, '--gy': `${tilt.gy}%` } as React.CSSProperties}
            aria-hidden="true"
          />

          <div className="victory-ticket-body">
            <div className="victory-ticket-top">
              <span>
                <i className="fas fa-star" aria-hidden="true" />
                SECRET PASS
              </span>
              <span>SVARGA MEMORY GAME</span>
            </div>

            <div className="victory-mascot-scene">
              <div className="victory-mascot-wrap">
                <svg className="victory-crown-svg" viewBox="0 0 64 42" aria-hidden="true">
                  <path
                    d="M6 36 L2 10 L20 22 L32 4 L44 22 L62 10 L58 36 Z"
                    fill="#f59e0b"
                    stroke="#2b1717"
                    strokeWidth="4"
                    strokeLinejoin="round"
                  />
                </svg>
                <img src="/img/maskot2.png" alt="Maskot Svarga Dimsum" className="victory-mascot-img" />
              </div>
              <div className="victory-bubble">{persona.bubble}</div>
            </div>

            <span className="victory-rank-badge">{persona.badge}</span>
            <h5 className="victory-rank-title">{persona.title}</h5>
            <p className="victory-rank-sub">{persona.subtitle}</p>

            <div className="victory-winner-plate">
              <span className="victory-winner-label">Pemenang Resmi</span>
              <strong className="victory-winner-name">{props.playerName || 'Pemain Svarga'}</strong>
              {(playerHandle || props.playerCity?.trim()) && (
                <div className="victory-winner-tags">
                  {playerHandle && <span className="victory-winner-tag">{playerHandle}</span>}
                  {props.playerCity?.trim() && (
                    <span className="victory-winner-tag">{props.playerCity.trim()}</span>
                  )}
                </div>
              )}
            </div>

            {previewCards.length > 0 && (
              <div className="victory-mini-board" aria-label="Kartu dimsum yang berhasil dicocokkan">
                {previewCards.map((card, idx) => (
                  <div
                    key={card.id}
                    className="victory-mini-card"
                    style={{ '--tilt': tilts[idx] ?? '0deg' } as React.CSSProperties}
                  >
                    <img src={card.image} alt={card.label} />
                    <span className="victory-mini-check" aria-hidden="true">
                      <i className="fas fa-check" />
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="victory-ticket-divider" aria-hidden="true" />

            <div className="victory-stats-row">
              <div className="victory-stat-pill">
                <span>Waktu</span>
                <strong>{seconds} dtk</strong>
              </div>
              <div className="victory-stat-pill">
                <span>Langkah</span>
                <strong>{props.moves}x</strong>
              </div>
              <div className="victory-stat-pill">
                <span>Nyawa</span>
                <strong>{props.livesLeft}/{props.totalLives}</strong>
              </div>
            </div>

            <div className="victory-challenge-foot">
              <p>BERANI ADU INGATAN? IKUT MAIN DI:</p>
              <strong>svargadimsum.com/game</strong>
              <span>Tag {props.brandIg} setelah menang!</span>
            </div>
          </div>
        </div>
      </div>

      <div className="victory-share-actions">
        <button
          type="button"
          className="victory-btn victory-btn-ig"
          disabled={exporting}
          onClick={() => void handleDownloadStory()}
        >
          <i className="fas fa-download" aria-hidden="true" />
          {exporting ? 'Membuat Gambar...' : 'Simpan Kartu Story IG (PNG)'}
        </button>

        <button
          type="button"
          className="victory-btn victory-btn-share"
          disabled={exporting}
          onClick={() => void handleShareInstagram()}
        >
          <i className="fab fa-instagram" aria-hidden="true" />
          Bagikan ke IG
        </button>

        <button
          type="button"
          className="victory-btn victory-btn-caption"
          onClick={() => void handleCopyCaption()}
        >
          <i className="fas fa-quote-right" aria-hidden="true" />
          Salin Caption
        </button>
      </div>

      <div className="victory-share-status" role="status" aria-live="polite">
        {statusMsg}
      </div>
    </div>
  );
}
