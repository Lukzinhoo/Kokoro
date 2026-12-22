/**
 * Gera os retratos ilustrados dos perfis fictícios (assets/images/demo-avatars).
 * Personagens originais, desenhados em SVG; nenhuma pessoa real.
 * Uso: node scripts/demo-portraits.js   (requer o pacote `playwright`)
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const OUT = path.join(__dirname, '../assets/images/demo-avatars');

const SKIN = {
  a: ['#FBE0D0', '#EDBBA3'],
  b: ['#F3CBA9', '#DDA27B'],
  c: ['#D9A077', '#BC7E55'],
  d: ['#A9714B', '#895637'],
  e: ['#7C4E34', '#613923'],
};

// id: [pele, corte, cor do cabelo, cor dos olhos, roupa, cor da roupa, cenário, extras]
const P = {
  yuki: ['a', 'long', '#E9DDF0', '#8B6FD6', 'knit', '#F4EDF7', 'sakura', 'flower'],
  ren: ['b', 'spiky', '#2B2740', '#C2566B', 'jacket', '#30294F', 'city', ''],
  aoi: ['a', 'bob', '#5B7FC7', '#4A78C9', 'overall', '#F1B9C9', 'day', 'clip'],
  kaito: ['b', 'swept', '#23202E', '#6C6A8C', 'turtle', '#25222F', 'moon', 'glasses'],
  hina: ['b', 'twin', '#E58A6B', '#B0593C', 'hoodie', '#7D5BD0', 'neon', 'phones'],
  sora: ['c', 'messy', '#7A5235', '#5E8C6A', 'shirt', '#E9EEF5', 'day', ''],
  daiki: ['b', 'crop', '#1E1C24', '#4E5D7A', 'jacket', '#4A5568', 'city', 'beard'],
  mei: ['a', 'long', '#F08FB0', '#C04A7E', 'jacket', '#1F1B2B', 'neon', 'earring'],
  luna: ['c', 'wavy', '#3A2540', '#8A5BC4', 'knit', '#B79BE0', 'moon', 'earring'],
  theo: ['b', 'messy', '#A4714A', '#4B7FB0', 'shirt', '#41699A', 'night', 'glasses'],
  mika: ['b', 'pony', '#D9A441', '#A8741B', 'jacket', '#C2415B', 'sunset', 'earring'],
  rafael: ['d', 'crop', '#1C1716', '#4A3324', 'hoodie', '#1F8A66', 'day', ''],
  clarinha: ['a', 'bob', '#9A5B3C', '#7A8F45', 'knit', '#F3D9B8', 'sakura', 'glasses'],
  kenji: ['b', 'bun', '#25202A', '#5B4636', 'turtle', '#7B2B33', 'night', 'beard'],
  bia: ['c', 'pony', '#7C3AAE', '#B04FC0', 'hoodie', '#2A2440', 'neon', 'phones'],
  gabriel: ['b', 'wavyShort', '#5A3A26', '#6B4A2C', 'jacket', '#8A5A2B', 'sunset', ''],
  yuna: ['a', 'long', '#2A2838', '#5D63B8', 'turtle', '#3C3F78', 'moon', 'clip'],
  pedro: ['c', 'crop', '#2A1D18', '#5A3D28', 'hoodie', '#E7ECEF', 'day', ''],
  sakura: ['b', 'wavy', '#C9577F', '#93384F', 'shirt', '#FFF4F6', 'sakura', 'earring'],
  igor: ['a', 'swept', '#8C8FA3', '#4C6FAE', 'jacket', '#24324F', 'night', 'beard'],
  nina: ['e', 'curly', '#241920', '#5A3426', 'jacket', '#C084E8', 'neon', 'phones'],
  lucas: ['c', 'messy', '#3B2820', '#6B4B2E', 'knit', '#C9793C', 'sunset', 'glasses'],
  ayumi: ['a', 'bob', '#241F2E', '#7A3F55', 'dress', '#6B1F3B', 'city', 'earring'],
  enzo: ['b', 'spiky', '#C4452F', '#C2702E', 'jacket', '#262230', 'sunset', ''],
  marina: ['d', 'curly', '#5A2F1F', '#6B4326', 'dress', '#F2B441', 'day', 'flower'],
  felipe: ['c', 'wavyShort', '#1F1A1C', '#3F5E58', 'knit', '#2E6B63', 'city', 'beard'],
  gabi: ['b', 'pony', '#E2B65A', '#6E8B3D', 'overall', '#FDF3DC', 'sunset', ''],
  caio: ['e', 'crop', '#17131A', '#4B2F23', 'hoodie', '#6D3FC0', 'neon', ''],
  livia: ['b', 'wavy', '#7A4327', '#3F7D5A', 'knit', '#3F8A68', 'day', 'glasses'],
  otavio: ['a', 'swept', '#6A4A35', '#6B5030', 'shirt', '#E8D3A6', 'sunset', 'glasses'],
  dandara: ['e', 'afro', '#2A1A1E', '#5B2F2A', 'dress', '#E0457B', 'sakura', 'earring'],
  heitor: ['d', 'swept', '#2B272B', '#4A3A30', 'turtle', '#D9DCE3', 'night', 'beard'],
  julia: ['b', 'twin', '#4A2A30', '#8A3E4C', 'knit', '#F6A8B8', 'sakura', 'clip'],
  miguel: ['c', 'messy', '#1F1B22', '#7A4A24', 'hoodie', '#E06A2B', 'sunset', ''],
  alice: ['a', 'wavy', '#C9CCE8', '#5A62C0', 'dress', '#2C2F66', 'moon', 'earring'],
  dante: ['a', 'long2', '#1D1820', '#A83244', 'jacket', '#3A1420', 'night', 'earring'],
};

const mix = (hex, to, t) => {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [p(hex), p(to)];
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
};
const dark = (h, t = 0.3) => mix(h, '#140A22', t);
const light = (h, t = 0.3) => mix(h, '#FFFFFF', t);

function rng(seed) {
  let s = [...seed].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

const SCENES = {
  sakura: ['#FCD5E3', '#D98DB8', '#8C5BA6'],
  city: ['#4A5C8C', '#6E5A93', '#2A2447'],
  day: ['#BFE3F5', '#8FC1E3', '#6C8FC4'],
  moon: ['#2B2A5E', '#4B3E86', '#1B1738'],
  neon: ['#3A1C66', '#8A2C86', '#241344'],
  night: ['#1F2B4D', '#374676', '#151B33'],
  sunset: ['#FFC98A', '#F08A7A', '#7E4B8C'],
};

function scene(kind, r) {
  const [a, b, c] = SCENES[kind];
  let o = `<linearGradient id="bg" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><rect width="600" height="800" fill="url(#bg)"/>`;
  const dots = (n, colors, min, max, op) => {
    for (let i = 0; i < n; i++) o += `<circle cx="${r() * 600}" cy="${r() * 640}" r="${min + r() * (max - min)}" fill="${colors[i % colors.length]}" opacity="${op * (0.5 + r() * 0.5)}"/>`;
  };
  if (kind === 'city' || kind === 'neon' || kind === 'night') {
    for (let i = 0, x = -20; x < 620; i++) {
      const w = 60 + r() * 70, h = 260 + r() * 300;
      o += `<rect x="${x}" y="${800 - h}" width="${w}" height="${h}" fill="${dark(c, 0.25 + r() * 0.3)}" opacity=".85"/>`;
      x += w + 4;
    }
    o += '<g filter="url(#soft)">';
    dots(26, kind === 'neon' ? ['#FF6FB5', '#7BE0FF', '#C58BFF'] : ['#FFD59A', '#FFF0C9', '#9FC0FF'], 8, 30, 0.5);
    o += '</g>';
  }
  if (kind === 'moon') {
    o += '<circle cx="455" cy="150" r="120" fill="#F5E9FF" opacity=".16"/><circle cx="455" cy="150" r="78" fill="#FBF3E4"/>';
    dots(45, ['#FFFFFF'], 1, 3, 0.8);
  }
  if (kind === 'sunset') o += '<circle cx="150" cy="260" r="100" fill="#FFF0C4" opacity=".75" filter="url(#soft)"/>';
  if (kind === 'day' || kind === 'sunset') {
    for (let i = 0; i < 5; i++) {
      const x = r() * 600, y = 90 + r() * 330;
      o += `<g fill="#fff" opacity=".45" filter="url(#soft)"><ellipse cx="${x}" cy="${y}" rx="95" ry="26"/><ellipse cx="${x + 30}" cy="${y - 22}" rx="50" ry="28"/></g>`;
    }
  }
  if (kind === 'sakura') {
    o += '<g filter="url(#soft)">';
    dots(34, ['#FFE9F1', '#F7A9C8', '#EE8FB6'], 14, 44, 0.55);
    o += '</g>';
    for (let i = 0; i < 16; i++) o += `<path d="M0 0C10-14 26-8 24 6C14 14 4 10 0 0Z" fill="#FFF0F5" opacity=".85" transform="translate(${r() * 600} ${r() * 760}) rotate(${r() * 360}) scale(${0.6 + r() * 0.7})"/>`;
  }
  return o;
}

function hairBack(cut, c) {
  const f = `fill="url(#hb)"`;
  const blobs = (list) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" ${f}/>`).join('');
  switch (cut) {
    case 'long':
      return `<path ${f} d="M192 300C176 160 424 160 408 300C420 400 452 520 440 680C400 700 200 700 160 680C148 520 180 400 192 300Z"/>`;
    case 'long2':
      return `<path ${f} d="M194 300C182 168 418 168 406 300C414 400 424 480 410 580C380 610 356 560 350 520H250C244 560 220 610 190 580C176 480 186 400 194 300Z"/>`;
    case 'wavy':
      return `<path ${f} d="M192 296C170 160 430 160 408 296C450 340 412 400 444 440C474 490 424 530 448 590C450 650 390 660 370 620H230C210 660 150 650 152 590C176 530 126 490 156 440C188 400 150 340 192 296Z"/>`;
    case 'bob':
      return `<path ${f} d="M194 300C172 156 428 156 406 300C424 370 432 430 418 488C396 512 360 500 350 470H250C240 500 204 512 182 488C168 430 176 370 194 300Z"/>`;
    case 'pony':
      return `<path ${f} d="M372 214C470 170 520 270 494 390C484 460 506 510 478 570C440 540 420 470 424 400C426 320 410 270 372 214Z"/><path ${f} d="M194 320C176 160 424 160 406 320L400 390H200Z"/>`;
    case 'twin':
      return `<path ${f} d="M204 250C120 230 88 330 112 430C122 500 96 550 128 610C176 570 190 490 180 410C178 350 190 300 204 250Z"/><path ${f} d="M396 250C480 230 512 330 488 430C478 500 504 550 472 610C424 570 410 490 420 410C422 350 410 300 396 250Z"/><path ${f} d="M194 320C176 160 424 160 406 320L400 380H200Z"/>`;
    case 'curly':
      return blobs([[212, 236, 58], [270, 196, 62], [336, 196, 62], [390, 238, 58], [416, 304, 56], [424, 378, 54], [420, 446, 48], [184, 304, 56], [176, 378, 54], [180, 446, 48], [300, 260, 110]]);
    case 'afro':
      return blobs([[300, 250, 150], [196, 220, 66], [250, 150, 70], [350, 150, 70], [404, 220, 66], [430, 300, 62], [170, 300, 62], [190, 370, 48], [410, 370, 48]]);
    case 'bun':
      return `<circle cx="300" cy="150" r="42" ${f}/><path ${f} d="M200 330C180 170 420 170 400 330Z"/>`;
    default:
      return `<path ${f} d="M200 360C170 170 430 170 400 360L388 390H212Z"/>`;
  }
}

function hairFront(cut, c) {
  const f = 'fill="url(#hf)"';
  const line = `fill="none" stroke="${dark(c, 0.28)}" stroke-width="2.5" stroke-linecap="round" opacity=".55"`;
  switch (cut) {
    case 'long':
    case 'twin':
      return `<path ${f} d="M194 372C172 230 216 166 300 166C384 166 428 230 406 372C398 350 392 322 388 300C380 312 368 318 358 320C358 308 354 296 350 288C340 308 322 318 304 320C306 308 304 298 300 290C288 310 268 318 248 318C250 308 248 300 244 292C234 310 222 314 212 306C206 330 202 352 194 372Z"/><path ${line} d="M300 176C284 210 272 246 266 290M322 180C330 214 336 246 338 284"/>`;
    case 'bob':
      return `<path ${f} d="M192 420C166 236 214 164 300 164C386 164 434 236 408 420C398 392 392 340 386 296C350 318 262 316 214 298C208 340 202 392 192 420Z"/><path ${line} d="M262 178C246 220 240 260 240 300M338 178C352 220 358 256 358 298M300 172V302"/>`;
    case 'wavy':
    case 'long2':
      return `<path ${f} d="M190 410C164 234 214 164 304 166C392 168 436 236 410 410C402 372 392 336 378 306C352 292 322 262 306 218C290 264 256 296 222 308C208 338 198 372 190 410Z"/><path ${line} d="M306 178C286 214 254 250 216 274M312 180C330 222 360 254 390 276"/>`;
    case 'pony':
      return `<path ${f} d="M196 380C174 232 214 166 300 166C388 166 426 232 404 376C398 336 390 308 374 290C330 296 276 276 262 232C256 268 236 296 214 306C206 330 202 356 196 380Z"/><path ${line} d="M270 186C300 230 344 262 388 276"/>`;
    case 'curly':
      return [[226, 262, 34], [262, 236, 36], [304, 230, 36], [346, 238, 36], [380, 266, 32], [208, 304, 24], [394, 306, 24]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" ${f}/><path ${line} d="M${x - r * 0.5} ${y}a${r * 0.5} ${r * 0.5} 0 0 1 ${r} 0"/>`).join('');
    case 'afro':
      return `<path ${f} d="M200 326C196 240 240 222 300 222C360 222 404 240 400 326C392 292 368 268 300 266C232 268 208 292 200 326Z"/>`;
    case 'spiky':
      return `<path ${f} d="M200 350C188 316 184 292 188 268L164 262L192 232L176 200L218 196L222 158L262 172L290 134L320 166L362 146L370 186L414 186L402 222L434 248L410 266C416 294 412 320 400 350C396 326 392 308 386 292L362 318L352 286L320 324L306 284L272 322L260 286L230 314L218 290C210 308 204 328 200 350Z"/><path ${line} d="M290 170L284 250M340 180L330 256M240 190L246 256"/>`;
    case 'messy':
      return `<path ${f} d="M198 352C182 300 180 258 204 224C200 206 214 190 236 192C246 164 284 154 306 168C334 150 372 162 380 190C408 194 420 222 410 246C420 282 412 320 402 352C398 326 394 306 388 294C376 312 356 318 340 310C344 300 344 292 340 284C322 312 288 322 262 312C268 302 268 294 264 286C250 306 232 312 216 302C206 318 202 334 198 352Z"/><path ${line} d="M300 176C286 206 274 240 270 280M350 184C356 214 354 244 348 278M236 204C230 232 228 256 230 284"/>`;
    case 'wavyShort':
      return `<path ${f} d="M200 350C180 300 184 246 206 226C200 196 236 176 260 186C276 160 324 158 340 180C372 168 408 194 398 226C420 252 416 312 400 350C396 316 386 290 366 276C346 292 326 282 316 264C300 288 270 286 258 268C240 290 216 296 210 306Z"/><path ${line} d="M262 196C250 220 270 236 258 262M330 188C346 214 322 232 336 262"/>`;
    case 'swept':
      return `<path ${f} d="M200 350C184 290 186 232 222 206C262 170 350 158 388 200C420 228 416 300 400 350C398 316 392 292 380 274C330 282 268 268 240 238C240 268 222 292 208 304Z"/><path ${line} d="M246 214C286 248 336 262 384 260M268 196C308 226 350 238 392 238"/>`;
    case 'bun':
      return `<path ${f} d="M200 340C184 228 226 178 300 178C374 178 416 228 400 340C396 296 372 262 300 254C228 262 204 296 200 340Z"/><path ${line} d="M300 184V250M262 190C250 212 242 236 240 262M338 190C350 212 358 236 360 262"/>`;
    default: // crop
      return `<path ${f} d="M202 340C190 250 220 194 300 192C380 194 410 250 398 340C394 308 388 288 378 272C330 260 270 260 222 272C212 288 206 308 202 340Z"/>`;
  }
}

function clothes(kind, c, skin) {
  const body = 'M72 800C76 672 118 610 214 578C248 566 262 556 264 540H336C338 556 352 566 386 578C482 610 524 672 528 800Z';
  const d = dark(c, 0.22), l = light(c, 0.22);
  const base = `<path d="${body}" fill="url(#cl)"/>`;
  const neckline = (p) => `<path d="${p}" fill="url(#sk)"/>`;
  const folds = `<path d="M150 800C152 740 160 700 176 668M450 800C448 740 440 700 424 668" stroke="${d}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/>`;
  switch (kind) {
    case 'jacket':
      return `${base}<path d="M244 566L300 720L356 566C340 580 320 588 300 588C280 588 260 580 244 566Z" fill="#F6F1F7"/>${neckline('M264 540H336C338 560 342 566 346 572C330 604 270 604 254 572C258 566 262 560 264 540Z')}<path d="M240 562L188 600L236 660L222 690L300 800L262 640ZM360 562L412 600L364 660L378 690L300 800L338 640Z" fill="${l}"/><path d="M240 562L262 640L300 800L338 640L360 562" stroke="${d}" stroke-width="4" fill="none"/>${folds}`;
    case 'hoodie':
      return `${base}<path d="M236 560C190 580 196 640 300 668C404 640 410 580 364 560C372 600 340 622 300 624C260 622 228 600 236 560Z" fill="${l}"/><path d="M236 560C228 600 260 622 300 624C340 622 372 600 364 560" fill="none" stroke="${d}" stroke-width="4"/>${neckline('M264 540H336C338 556 346 562 354 568C346 600 320 612 300 612C280 612 254 600 246 568C254 562 262 556 264 540Z')}<path d="M268 652V730M332 652V730" stroke="${light(c, 0.7)}" stroke-width="6" stroke-linecap="round"/>${folds}`;
    case 'turtle':
      return `${base}<path d="M256 508C280 522 320 522 344 508L350 582C320 600 280 600 250 582Z" fill="${l}"/><path d="M250 582C280 600 320 600 350 582" stroke="${d}" stroke-width="4" fill="none"/>${folds}`;
    case 'shirt':
      return `${base}${neckline('M264 540H336C338 556 344 564 352 570L300 650L248 570C256 564 262 556 264 540Z')}<path d="M252 556L222 590L268 650L300 640ZM348 556L378 590L332 650L300 640Z" fill="${l}" stroke="${d}" stroke-width="3" stroke-linejoin="round"/><path d="M300 650V800" stroke="${d}" stroke-width="3"/><circle cx="310" cy="700" r="4" fill="${d}"/><circle cx="310" cy="760" r="4" fill="${d}"/>${folds}`;
    case 'overall':
      return `<path d="${body}" fill="#FBF7FA"/>${neckline('M264 540H336C338 556 350 564 362 570C350 612 250 612 238 570C250 564 262 556 264 540Z')}<path d="M196 800V690H404V800Z" fill="url(#cl)"/><path d="M178 592L222 700M422 592L378 700" stroke="${c}" stroke-width="26"/><circle cx="222" cy="704" r="9" fill="#F7DFA0"/><circle cx="378" cy="704" r="9" fill="#F7DFA0"/>`;
    case 'dress':
      return `<path d="${body}" fill="url(#sk)"/><path d="M92 800C96 720 130 680 176 672C230 662 262 690 300 706C338 690 370 662 424 672C470 680 504 720 508 800Z" fill="url(#cl)"/><path d="M192 676L214 580M408 676L386 580" stroke="${c}" stroke-width="12"/><path d="M262 590C280 604 320 604 338 590" stroke="${SKIN[skin][1]}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    default: // knit
      return `${base}${neckline('M264 540H336C338 556 350 564 364 570C350 616 250 616 236 570C250 564 262 556 264 540Z')}<path d="M236 570C250 616 350 616 364 570" stroke="${l}" stroke-width="16" fill="none" stroke-linecap="round"/><g stroke="${d}" stroke-width="3" opacity=".35">${Array.from({ length: 9 }, (_, i) => `<path d="M${140 + i * 40} ${660 + Math.abs(4 - i) * 6}V800"/>`).join('')}</g>`;
  }
}

function face(skin, eye, hair, fem, extras) {
  const [s, sh] = SKIN[skin];
  const brow = dark(hair, 0.35);
  const lash = '#241726';
  const eyeAt = (x, m) => {
    const h = fem ? 1 : 0.8;
    return `<g transform="translate(${x} 356) scale(${m} ${h})">
      <path d="M-25 4C-20-15 10-19 25 0C18 15-14 17-25 4Z" fill="#FFFDFD"/>
      <clipPath id="e${m}"><path d="M-25 4C-20-15 10-19 25 0C18 15-14 17-25 4Z"/></clipPath>
      <g clip-path="url(#e${m})"><ellipse cx="0" cy="0" rx="13" ry="${16 / Math.sqrt(h)}" fill="url(#ir)"/><ellipse cx="0" cy="-1" rx="6" ry="8" fill="#1B1020"/><path d="M-26-20H26V-8C10-16-14-13-26 2Z" fill="${lash}" opacity=".22"/></g>
      <circle cx="${m * -4}" cy="-6" r="4.2" fill="#fff"/><circle cx="${m * 5}" cy="6" r="2" fill="#fff" opacity=".8"/>
      <path d="M-26 5C-20-17 10-21 ${fem ? '31-3' : '26 0'}" fill="none" stroke="${lash}" stroke-width="${fem ? 6 : 5}" stroke-linecap="round"/>
      ${fem ? `<path d="M22-9L32-16" stroke="${lash}" stroke-width="4" stroke-linecap="round"/>` : ''}
      <path d="M-12-23C0-28 14-26 22-18" fill="none" stroke="${sh}" stroke-width="2.5" stroke-linecap="round"/>
    </g><path d="M${x - m * 24} ${fem ? 318 : 322}C${x - m * 6} ${fem ? 306 : 311} ${x + m * 14} ${fem ? 307 : 311} ${x + m * 29} ${fem ? 319 : 323}" fill="none" stroke="${brow}" stroke-width="${fem ? 5 : 8}" stroke-linecap="round"/>`;
  };
  const shape = fem
    ? 'M212 320C208 396 232 436 268 462C288 476 312 476 332 462C368 436 392 396 388 320C388 230 212 230 212 320Z'
    : 'M210 320C208 392 222 434 260 466C284 484 316 484 340 466C378 434 392 392 390 320C390 230 210 230 210 320Z';
  const neck = `<path d="M262 440H338V552C326 584 274 584 262 552Z" fill="url(#sk)"/><path d="M262 462C284 492 316 492 338 462V494C318 524 282 524 262 494Z" fill="${sh}" opacity=".75"/>`;
  let o = `<g fill="${s}"><ellipse cx="208" cy="364" rx="15" ry="25"/><ellipse cx="392" cy="364" rx="15" ry="25"/></g><path d="M203 356C210 360 211 370 207 378M397 356C390 360 389 370 393 378" stroke="${sh}" stroke-width="3" fill="none"/>`;
  o += `<path d="${shape}" fill="url(#fc)"/>`;
  if (extras === 'beard') o += `<path d="M211 372C214 424 230 446 262 468C284 484 316 484 338 468C370 446 386 424 389 372C380 408 360 420 338 416C320 408 280 408 262 416C240 420 220 408 211 372Z" fill="${dark(hair, 0.15)}" opacity=".62"/>`;
  o += `<g fill="#F0607C" opacity="${fem ? 0.2 : 0.1}" filter="url(#blur)"><ellipse cx="238" cy="398" rx="22" ry="12"/><ellipse cx="362" cy="398" rx="22" ry="12"/></g>`;
  o += eyeAt(256, -1) + eyeAt(344, 1);
  o += `<path d="M302 378C308 390 308 398 298 400" fill="none" stroke="${sh}" stroke-width="4" stroke-linecap="round"/>`;
  o += fem
    ? `<path d="M276 424C290 436 312 436 326 423C316 446 286 446 276 424Z" fill="#C8455F"/><path d="M274 423C290 434 312 434 328 422" stroke="#8E2A40" stroke-width="3" fill="none" stroke-linecap="round"/>`
    : `<path d="M274 430C290 440 312 440 328 427" stroke="${mix(sh, '#6B2430', 0.6)}" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M290 449C298 452 304 452 310 449" stroke="${sh}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  return { neck, head: o };
}

function extra(kind) {
  const g = 'fill="none" stroke="#2A2130" stroke-width="5"';
  if (kind === 'glasses') return `<g ${g}><rect x="216" y="330" width="74" height="56" rx="24" fill="#fff" fill-opacity=".12"/><rect x="310" y="330" width="74" height="56" rx="24" fill="#fff" fill-opacity=".12"/><path d="M290 352C296 346 304 346 310 352"/></g>`;
  if (kind === 'earring') return '<g fill="#F7D88A"><circle cx="205" cy="396" r="6"/><path d="M205 402L199 424H211Z"/><circle cx="395" cy="396" r="6"/><path d="M395 402L389 424H401Z"/></g>';
  if (kind === 'clip') return '<g transform="rotate(-24 376 262)"><rect x="352" y="256" width="46" height="11" rx="5" fill="#FFE08A"/><rect x="354" y="274" width="42" height="10" rx="5" fill="#FF8FB5"/></g>';
  if (kind === 'flower') return `<g transform="translate(386 248)">${[0, 72, 144, 216, 288].map((a) => `<ellipse cy="-17" rx="13" ry="17" fill="#FF9CC0" stroke="#F5749F" stroke-width="2" transform="rotate(${a})"/>`).join('')}<circle r="8" fill="#FFE08A"/></g>`;
  if (kind === 'phones') return '<path d="M190 344C176 130 424 130 410 344" fill="none" stroke="#F4F0FA" stroke-width="16"/><g fill="#F4F0FA"><rect x="170" y="322" width="38" height="78" rx="18"/><rect x="392" y="322" width="38" height="78" rx="18"/></g><g fill="#FF5C93"><rect x="176" y="338" width="12" height="46" rx="6"/><rect x="412" y="338" width="12" height="46" rx="6"/></g>';
  return '';
}

const FEM = new Set(['long', 'bob', 'twin', 'wavy', 'pony', 'curly', 'afro']);

const cycle = (list, current, step) =>
  list[(list.indexOf(current) + step) % list.length];

/** Três fotos por perfil: muda cenário, roupa e enquadramento. */
const FRAMES = [
  'scale(1.12)',
  'rotate(-4) scale(-1.36 1.36)',
  'translate(34 0) scale(1.14)',
];
const WEARS = ['knit', 'jacket', 'shirt', 'hoodie', 'turtle'];
const WEAR_COLORS = ['#3C4A78', '#E8E2EC', '#8C3B5E', '#2F6F6A', '#C98A3F', '#29243A'];

function look(id, variant) {
  const [skin, cut, hair, eye, wear, wc, sc, ex] = P[id];
  if (variant === 0) return P[id];
  const n = Object.keys(P).indexOf(id) + variant * 2;
  const next = WEARS.filter((w) => w !== wear)[n % 4];
  const extra = ex === 'phones' && variant === 2 ? '' : ex;
  return [skin, cut, hair, eye, next, WEAR_COLORS.filter((c) => c !== wc)[n % 5], cycle(Object.keys(SCENES), sc, variant * 2), extra];
}

function portrait(id, variant) {
  const [skin, cut, hair, eye, wear, wc, sc, ex] = look(id, variant);
  const [s, sh] = SKIN[skin];
  const r = rng(id + (variant || ''));
  const { neck, head } = face(skin, eye, hair, FEM.has(cut), ex);
  const grad = (n, a, b, dir = 'x2="0" y2="1"') => `<linearGradient id="${n}" ${dir}><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="730" viewBox="0 70 600 730"><defs>
  <filter id="soft"><feGaussianBlur stdDeviation="7"/></filter><filter id="blur"><feGaussianBlur stdDeviation="6"/></filter>
  ${grad('hf', light(hair, 0.16), dark(hair, 0.1))}${grad('hb', dark(hair, 0.16), dark(hair, 0.42))}
  ${grad('cl', wc, dark(wc, 0.3))}${grad('sk', s, s)}${grad('fc', s, mix(s, sh, 0.35))}${grad('ir', dark(eye, 0.45), light(eye, 0.35))}
  <linearGradient id="rim" x2="1" y2=".3"><stop stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  ${scene(sc, r)}
  <g transform="translate(300 ${variant === 1 ? 424 : 400}) ${FRAMES[variant]} translate(-300 -372)">${hairBack(cut, hair)}
  ${neck}<g transform="translate(0 -36)">${clothes(wear, wc, skin)}</g>${head}
  ${hairFront(cut, hair)}<path d="M236 214C262 194 300 190 330 196" stroke="#fff" stroke-width="9" stroke-linecap="round" fill="none" opacity=".28"/>${extra(ex)}</g>
  <rect width="600" height="800" fill="url(#rim)"/></svg>`;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 600, height: 730 } });
  for (const id of Object.keys(P)) {
    for (let variant = 0; variant < FRAMES.length; variant++) {
      const name = variant === 0 ? `demo-${id}` : `demo-${id}-${variant + 1}`;
      await page.setContent(`<style>*{margin:0}svg{display:block}</style>${portrait(id, variant)}`);
      await page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 84 });
    }
  }
  await browser.close();
})();
