// Procedural canvas art: layered backdrops plus a painter for every prop kind
// in the 12 themes. The twin panel is the same scene with the active difference
// mutations applied to their props (colour, missing, extra, moved, resized,
// flipped, pattern, glow) — that is the whole visual contract of the game.
import { makeRng } from './rng.js';

const OUT = 'rgba(28,20,44,0.38)';
function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); c.strokeStyle = OUT; c.lineWidth = Math.max(1, r * 0.07); c.stroke(); }
function ell(c, x, y, rx, ry, fill, rot = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fillStyle = fill; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); }
function rect(c, x, y, w, h, fill, r = 2) { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); }
function tri(c, x1, y1, x2, y2, x3, y3, fill) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath(); c.fillStyle = fill; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1; c.stroke(); }
function line(c, x1, y1, x2, y2, col, w = 2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); }
function star(c, x, y, r, fill) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath(); c.fillStyle = fill; c.fill(); c.strokeStyle = OUT; c.stroke(); }

// Each painter draws centred at (0,0) in a box roughly 2u wide, u = prop unit.
const PAINTERS = {
  boat(c, u, col, acc) { tri(c, -u, u * .3, u, u * .3, u * .65, u * .85, col); rect(c, -u, u * .18, 2 * u, u * .2, acc); line(c, 0, u * .3, 0, -u * 1.05, '#6b4a2f', u * .12); tri(c, 0, -u * 1.05, 0, u * .15, u * .8, '#ffffff'); tri(c, 0, -u * .9, 0, u * .15, -u * .6, acc); },
  lighthouse(c, u, col, acc) { tri(c, -u * .45, u, u * .45, u, u * .28, -u * .7, '#ffffff'); rect(c, -u * .38, -u * .25, u * .76, u * .34, col); rect(c, -u * .33, u * .35, u * .66, u * .34, col); rect(c, -u * .3, -u * 1.05, u * .6, u * .38, acc); tri(c, -u * .42, -u * 1.05, u * .42, -u * 1.05, 0, -u * 1.4, col); circ(c, 0, -u * .86, u * .16, '#ffe98a'); },
  crate(c, u, col, acc) { rect(c, -u * .8, -u * .6, u * 1.6, u * 1.4, col, 3); line(c, -u * .8, -u * .6, u * .8, u * .8, acc, u * .14); line(c, u * .8, -u * .6, -u * .8, u * .8, acc, u * .14); rect(c, -u * .8, -u * .6, u * 1.6, u * .28, acc); },
  buoy(c, u, col, acc) { tri(c, -u * .7, u * .8, u * .7, u * .8, 0, -u * .5, col); rect(c, -u * .45, -u * .05, u * .9, u * .3, '#ffffff'); circ(c, 0, -u * .72, u * .24, acc); ell(c, 0, u * .92, u * .95, u * .2, 'rgba(255,255,255,0.55)'); },
  gull(c, u, col, acc) { ell(c, 0, 0, u * .75, u * .42, '#ffffff'); circ(c, u * .62, -u * .3, u * .32, '#ffffff'); tri(c, u * .88, -u * .3, u * 1.25, -u * .16, u * .86, -u * .05, acc); ell(c, -u * .1, -u * .18, u * .55, u * .3, col, -0.5); circ(c, u * .7, -u * .36, u * .07, '#222'); },
  barrel(c, u, col, acc) { ell(c, 0, 0, u * .68, u * .95, col); rect(c, -u * .7, -u * .55, u * 1.4, u * .2, acc); rect(c, -u * .72, u * .35, u * 1.44, u * .2, acc); ell(c, 0, -u * .95, u * .55, u * .18, acc); },
  stall(c, u, col, acc) { rect(c, -u * .9, -u * .1, u * 1.8, u * .95, '#8a5a3b'); for (let i = 0; i < 4; i++) rect(c, -u + i * u * .5, -u * .95, u * .5, u * .55, i % 2 ? '#ffffff' : col, 1); line(c, -u * .85, -u * .4, -u * .85, u * .85, '#6b4a2f', u * .12); line(c, u * .85, -u * .4, u * .85, u * .85, '#6b4a2f', u * .12); circ(c, -u * .45, u * .25, u * .24, acc); circ(c, 0, u * .2, u * .26, col); circ(c, u * .45, u * .25, u * .24, acc); },
  lantern(c, u, col, acc) { line(c, 0, -u * 1.25, 0, -u * .8, '#333', 2); ell(c, 0, 0, u * .68, u * .85, col); ell(c, 0, 0, u * .34, u * .85, 'rgba(255,255,255,0.35)'); rect(c, -u * .3, -u * .92, u * .6, u * .2, acc); rect(c, -u * .3, u * .78, u * .6, u * .2, acc); line(c, 0, u * .98, 0, u * 1.3, acc, u * .14); },
  cart(c, u, col, acc) { rect(c, -u * .95, -u * .55, u * 1.9, u * .95, col, 4); rect(c, -u * .95, -u * .55, u * 1.9, u * .3, acc); circ(c, -u * .6, u * .62, u * .3, '#3a3a44'); circ(c, u * .6, u * .62, u * .3, '#3a3a44'); circ(c, -u * .45, -u * .75, u * .3, acc); circ(c, u * .15, -u * .85, u * .34, col); circ(c, u * .65, -u * .72, u * .28, '#ffffff'); },
  sign(c, u, col, acc) { line(c, 0, -u * .2, 0, u, '#6b4a2f', u * .18); rect(c, -u * .95, -u * 1.05, u * 1.9, u * .85, col, 5); star(c, -u * .5, -u * .62, u * .26, '#ffffff'); rect(c, -u * .08, -u * .78, u * .8, u * .16, '#ffffff'); rect(c, -u * .08, -u * .5, u * .55, u * .16, acc); },
  stool(c, u, col, acc) { ell(c, 0, -u * .45, u * .85, u * .3, col); line(c, -u * .6, -u * .3, -u * .75, u * .9, acc, u * .16); line(c, u * .6, -u * .3, u * .75, u * .9, acc, u * .16); line(c, -u * .68, u * .35, u * .68, u * .35, acc, u * .12); },
  umbrella(c, u, col, acc) { c.beginPath(); c.arc(0, u * .1, u * 1.05, Math.PI, 0); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.stroke(); tri(c, 0, -u * .95, -u * .5, u * .1, u * .5, u * .1, 'rgba(255,255,255,0.5)'); line(c, 0, -u * .95, 0, u * .95, '#5a4632', u * .12); c.beginPath(); c.arc(u * .22, u * .95, u * .22, 0, Math.PI); c.strokeStyle = acc; c.lineWidth = u * .12; c.stroke(); },
  tree(c, u, col, acc, v) { rect(c, -u * .14, u * .25, u * .28, u * .8, '#6b4a2f'); if (v % 2) { tri(c, -u * .85, u * .35, u * .85, u * .35, 0, -u * .75, col); tri(c, -u * .65, -u * .15, u * .65, -u * .15, 0, -u * 1.25, col); } else { circ(c, 0, -u * .55, u * .72, col); circ(c, -u * .55, -u * .1, u * .5, col); circ(c, u * .55, -u * .1, u * .5, col); circ(c, -u * .3, -u * .6, u * .13, acc); circ(c, u * .35, -u * .3, u * .13, acc); circ(c, 0, -u * .05, u * .13, acc); } },
  mushroom(c, u, col, acc) { rect(c, -u * .28, -u * .05, u * .56, u * .95, '#f5ead6', u * .2); c.beginPath(); c.arc(0, -u * .05, u * .95, Math.PI, 0); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.stroke(); circ(c, -u * .45, -u * .45, u * .17, '#ffffff'); circ(c, u * .3, -u * .65, u * .2, '#ffffff'); circ(c, u * .55, -u * .25, u * .13, acc); },
  owl(c, u, col, acc) { ell(c, 0, 0, u * .65, u * .85, col); ell(c, 0, u * .35, u * .42, u * .48, '#f5ead6'); circ(c, -u * .28, -u * .35, u * .24, '#ffffff'); circ(c, u * .28, -u * .35, u * .24, '#ffffff'); circ(c, -u * .28, -u * .35, u * .1, '#222'); circ(c, u * .28, -u * .35, u * .1, '#222'); tri(c, -u * .12, -u * .12, u * .12, -u * .12, 0, u * .08, acc); tri(c, -u * .6, -u * .75, -u * .25, -u * .8, -u * .5, -u * .4, col); tri(c, u * .6, -u * .75, u * .25, -u * .8, u * .5, -u * .4, col); },
  fern(c, u, col, acc) { for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, u * .9); c.quadraticCurveTo(i * u * .45, -u * .2, i * u * .55, -u * (0.75 - Math.abs(i) * 0.14)); c.strokeStyle = i % 2 ? acc : col; c.lineWidth = u * .16; c.lineCap = 'round'; c.stroke(); } },
  stone(c, u, col, acc) { ell(c, 0, u * .35, u * .9, u * .6, col); ell(c, -u * .25, u * .1, u * .45, u * .3, 'rgba(255,255,255,0.4)'); circ(c, u * .45, u * .3, u * .14, acc); },
  butterfly(c, u, col, acc) { ell(c, -u * .5, -u * .35, u * .52, u * .38, col, -0.6); ell(c, u * .5, -u * .35, u * .52, u * .38, col, 0.6); ell(c, -u * .42, u * .35, u * .42, u * .3, acc, 0.5); ell(c, u * .42, u * .35, u * .42, u * .3, acc, -0.5); ell(c, 0, 0, u * .14, u * .6, '#33303e'); line(c, 0, -u * .55, -u * .4, -u * .95, '#33303e', 2); line(c, 0, -u * .55, u * .4, -u * .95, '#33303e', 2); },
  rocket(c, u, col, acc) { ell(c, 0, -u * .25, u * .48, u * .95, '#f2f4fa'); tri(c, -u * .45, -u * .85, u * .45, -u * .85, 0, -u * 1.4, col); circ(c, 0, -u * .45, u * .24, acc); tri(c, -u * .45, u * .25, -u * .95, u * .95, -u * .4, u * .8, col); tri(c, u * .45, u * .25, u * .95, u * .95, u * .4, u * .8, col); tri(c, -u * .25, u * .75, u * .25, u * .75, 0, u * 1.35, '#ffb347'); },
  satellite(c, u, col, acc) { rect(c, -u * .35, -u * .45, u * .7, u * .9, col, 4); rect(c, -u * 1.25, -u * .32, u * .8, u * .64, acc, 2); rect(c, u * .45, -u * .32, u * .8, u * .64, acc, 2); line(c, -u * .85, -u * .32, -u * .85, u * .32, '#ffffff', 2); line(c, u * .85, -u * .32, u * .85, u * .32, '#ffffff', 2); circ(c, 0, 0, u * .18, '#ffffff'); line(c, 0, -u * .45, u * .4, -u * .95, col, 2); circ(c, u * .44, -u * 1, u * .12, '#ff5964'); },
  astronaut(c, u, col, acc) { circ(c, 0, -u * .55, u * .48, '#f2f4fa'); ell(c, 0, -u * .55, u * .34, u * .3, acc); rect(c, -u * .42, -u * .05, u * .84, u * .85, '#f2f4fa', u * .25); rect(c, -u * .25, u * .12, u * .5, u * .35, col, 3); line(c, -u * .42, u * .1, -u * .85, u * .55, '#f2f4fa', u * .3); line(c, u * .42, u * .1, u * .85, -u * .25, '#f2f4fa', u * .3); line(c, -u * .22, u * .8, -u * .3, u * 1.2, '#f2f4fa', u * .32); line(c, u * .22, u * .8, u * .38, u * 1.15, '#f2f4fa', u * .32); },
  planet(c, u, col, acc) { circ(c, 0, 0, u * .72, col); ell(c, -u * .25, -u * .2, u * .3, u * .18, 'rgba(255,255,255,0.45)'); circ(c, u * .3, u * .3, u * .16, acc); c.beginPath(); c.ellipse(0, u * .12, u * 1.2, u * .3, -0.28, 0, 7); c.strokeStyle = acc; c.lineWidth = u * .16; c.stroke(); },
  antenna(c, u, col, acc) { line(c, 0, u, 0, -u * .5, col, u * .14); line(c, -u * .55, u, 0, -u * .2, col, u * .1); line(c, u * .55, u, 0, -u * .2, col, u * .1); c.beginPath(); c.arc(u * .15, -u * .72, u * .62, -2.4, 0.6); c.strokeStyle = acc; c.lineWidth = u * .14; c.stroke(); circ(c, 0, -u * .55, u * .15, '#ff5964'); },
  capsule(c, u, col, acc) { ell(c, 0, 0, u * .75, u * .95, col); ell(c, 0, -u * .35, u * .45, u * .4, acc); rect(c, -u * .6, u * .55, u * 1.2, u * .3, '#3a3a44'); circ(c, 0, u * .25, u * .15, '#ffffff'); },
  cake(c, u, col, acc) { rect(c, -u * .9, u * .15, u * 1.8, u * .75, col, 4); rect(c, -u * .65, -u * .45, u * 1.3, u * .62, acc, 4); ell(c, 0, -u * .45, u * .65, u * .18, '#ffffff'); circ(c, -u * .4, -u * .72, u * .17, '#d1495b'); circ(c, 0, -u * .82, u * .19, '#d1495b'); circ(c, u * .4, -u * .72, u * .17, '#d1495b'); ell(c, 0, u * .95, u * 1.05, u * .16, '#e8e2d4'); },
  bread(c, u, col, acc) { ell(c, 0, u * .1, u * .95, u * .62, col); line(c, -u * .5, -u * .3, -u * .25, -u * .05, acc, u * .12); line(c, -u * .05, -u * .42, u * .2, -u * .15, acc, u * .12); line(c, u * .4, -u * .3, u * .62, -u * .05, acc, u * .12); },
  cupcake(c, u, col, acc) { tri(c, -u * .65, -u * .05, u * .65, -u * .05, u * .42, u * .95, acc); circ(c, 0, -u * .35, u * .58, col); circ(c, -u * .35, -u * .12, u * .36, col); circ(c, u * .35, -u * .12, u * .36, col); circ(c, 0, -u * .95, u * .2, '#d1495b'); line(c, 0, -u * 1.1, u * .18, -u * 1.3, '#2d6a4f', 2); },
  jar(c, u, col, acc) { rect(c, -u * .58, -u * .55, u * 1.16, u * 1.5, 'rgba(255,255,255,0.75)', u * .2); rect(c, -u * .5, -u * .1, u, u * .95, col, u * .15); rect(c, -u * .62, -u * .85, u * 1.24, u * .32, acc, 3); circ(c, -u * .22, u * .3, u * .16, 'rgba(255,255,255,0.6)'); circ(c, u * .25, u * .55, u * .13, 'rgba(255,255,255,0.6)'); },
  teapot(c, u, col, acc) { ell(c, 0, u * .15, u * .8, u * .65, col); tri(c, u * .7, -u * .1, u * 1.2, -u * .45, u * .78, u * .35, col); c.beginPath(); c.arc(-u * .85, u * .1, u * .38, Math.PI * .5, Math.PI * 1.6); c.strokeStyle = acc; c.lineWidth = u * .16; c.stroke(); circ(c, 0, -u * .58, u * .17, acc); rect(c, -u * .35, -u * .55, u * .7, u * .16, acc); },
  croissant(c, u, col, acc) { c.beginPath(); c.arc(0, u * .45, u * .95, Math.PI * 1.08, Math.PI * 1.92); c.arc(0, u * .1, u * .62, Math.PI * 1.92, Math.PI * 1.08, true); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.stroke(); line(c, -u * .45, -u * .28, -u * .3, u * .25, acc, u * .12); line(c, u * .45, -u * .28, u * .3, u * .25, acc, u * .12); },
  fish(c, u, col, acc) { ell(c, -u * .1, 0, u * .78, u * .48, col); tri(c, u * .55, 0, u * 1.1, -u * .55, u * 1.1, u * .55, acc); tri(c, -u * .15, -u * .42, u * .25, -u * .42, 0, -u * .8, acc); circ(c, -u * .5, -u * .1, u * .11, '#ffffff'); circ(c, -u * .5, -u * .1, u * .055, '#222'); line(c, -u * .18, -u * .4, -u * .18, u * .4, 'rgba(255,255,255,0.65)', u * .13); },
  coral(c, u, col, acc) { line(c, 0, u * .95, 0, -u * .3, col, u * .3); line(c, 0, u * .2, -u * .6, -u * .55, col, u * .24); line(c, 0, -u * .05, u * .62, -u * .8, acc, u * .24); line(c, -u * .6, -u * .55, -u * .85, -u * 1.05, col, u * .18); line(c, u * .62, -u * .8, u * .5, -u * 1.25, acc, u * .18); circ(c, -u * .85, -u * 1.08, u * .15, acc); circ(c, u * .5, -u * 1.28, u * .15, col); circ(c, 0, -u * .38, u * .16, acc); },
  turtle(c, u, col, acc) { ell(c, 0, u * .1, u * .85, u * .6, col); ell(c, 0, u * .05, u * .55, u * .4, acc); circ(c, u * .95, -u * .15, u * .3, col); circ(c, u * 1.03, -u * .22, u * .06, '#222'); ell(c, -u * .65, u * .72, u * .34, u * .18, col, 0.5); ell(c, u * .6, u * .72, u * .34, u * .18, col, -0.5); },
  jellyfish(c, u, col, acc) { c.beginPath(); c.arc(0, -u * .15, u * .72, Math.PI, 0); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.stroke(); for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * u * .3, -u * .12); c.quadraticCurveTo(i * u * .3 + u * .22, u * .45, i * u * .3, u * 1.05); c.strokeStyle = i % 2 ? acc : col; c.lineWidth = u * .13; c.stroke(); } circ(c, -u * .28, -u * .5, u * .1, '#ffffff'); circ(c, u * .28, -u * .5, u * .1, '#ffffff'); },
  shell(c, u, col, acc) { c.beginPath(); c.arc(0, u * .55, u * .9, Math.PI, 0); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.stroke(); for (let i = -2; i <= 2; i++) line(c, 0, u * .55, i * u * .42, -u * .3 + Math.abs(i) * u * .12, acc, u * .09); ell(c, 0, u * .6, u * .35, u * .18, acc); },
  seaweed(c, u, col, acc) { for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * u * .42, u); c.bezierCurveTo(i * u * .42 - u * .4, u * .3, i * u * .42 + u * .4, -u * .3, i * u * .42, -u * 1.05); c.strokeStyle = i ? col : acc; c.lineWidth = u * .24; c.lineCap = 'round'; c.stroke(); } },
  bookshelf(c, u, col, acc) { rect(c, -u * .85, -u * 1.05, u * 1.7, u * 2.05, '#6b4a2f', 3); for (let s = 0; s < 3; s++) { const y = -u * .92 + s * u * .66; for (let i = 0; i < 5; i++) rect(c, -u * .72 + i * u * .3, y + (i % 2) * u * .05, u * .24, u * .52 - (i % 2) * u * .05, [col, acc, '#e9d8a6', col, acc][(i + s) % 5], 1); rect(c, -u * .85, y + u * .52, u * 1.7, u * .09, '#4a3423'); } },
  book(c, u, col, acc) { rect(c, -u * .62, -u * .85, u * 1.24, u * 1.7, col, 4); rect(c, -u * .62, -u * .85, u * .26, u * 1.7, acc); rect(c, -u * .15, -u * .5, u * .55, u * .16, '#ffffff'); rect(c, -u * .15, -u * .18, u * .4, u * .13, 'rgba(255,255,255,0.7)'); star(c, u * .12, u * .42, u * .24, '#ffe98a'); },
  globe(c, u, col, acc) { circ(c, 0, -u * .3, u * .72, acc); ell(c, -u * .3, -u * .5, u * .34, u * .24, col, 0.5); ell(c, u * .32, -u * .05, u * .3, u * .36, col, -0.4); c.beginPath(); c.arc(0, -u * .3, u * .85, -0.6, 2.2); c.strokeStyle = '#8a6a3b'; c.lineWidth = u * .1; c.stroke(); line(c, 0, u * .48, 0, u * .85, '#8a6a3b', u * .14); ell(c, 0, u * .92, u * .55, u * .14, '#8a6a3b'); },
  lamp(c, u, col, acc) { tri(c, -u * .7, -u * .25, u * .7, -u * .25, u * .38, -u * 1.05, col); rect(c, -u * .12, -u * .25, u * .24, u * .95, acc); ell(c, 0, u * .78, u * .55, u * .16, acc); circ(c, 0, -u * .32, u * .2, '#ffe98a'); },
  ladder(c, u, col, acc) { line(c, -u * .5, -u * 1.1, -u * .62, u, col, u * .16); line(c, u * .5, -u * 1.1, u * .62, u, col, u * .16); for (let i = 0; i < 5; i++) line(c, -u * .52 - i * u * .025, -u * .8 + i * u * .42, u * .52 + i * u * .025, -u * .8 + i * u * .42, acc, u * .12); },
  scroll(c, u, col, acc) { rect(c, -u * .7, -u * .75, u * 1.4, u * 1.5, '#f5ead6', 4); ell(c, 0, -u * .75, u * .7, u * .18, col); ell(c, 0, u * .75, u * .7, u * .18, col); line(c, -u * .45, -u * .3, u * .45, -u * .3, acc, u * .1); line(c, -u * .45, 0, u * .3, 0, acc, u * .1); line(c, -u * .45, u * .3, u * .45, u * .3, acc, u * .1); },
  flower(c, u, col, acc) { line(c, 0, u * .95, 0, u * .1, '#2d6a4f', u * .14); ell(c, -u * .32, u * .55, u * .34, u * .16, '#40916c', -0.6); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ell(c, Math.cos(a) * u * .42, -u * .35 + Math.sin(a) * u * .42, u * .34, u * .24, col, a); } circ(c, 0, -u * .35, u * .27, acc); },
  bee(c, u, col, acc) { ell(c, 0, u * .1, u * .68, u * .52, '#ffd93d'); rect(c, -u * .3, -u * .4, u * .24, u * 1.0, '#33303e'); rect(c, u * .18, -u * .38, u * .24, u * .95, '#33303e'); ell(c, -u * .25, -u * .55, u * .48, u * .26, 'rgba(255,255,255,0.8)', -0.5); ell(c, u * .35, -u * .6, u * .42, u * .23, 'rgba(255,255,255,0.8)', 0.5); circ(c, -u * .55, 0, u * .09, '#222'); },
  fountain(c, u, col, acc) { ell(c, 0, u * .7, u * 1.05, u * .34, acc); ell(c, 0, u * .62, u * .88, u * .26, '#7bd3ea'); rect(c, -u * .14, -u * .55, u * .28, u * 1.2, col); ell(c, 0, -u * .5, u * .55, u * .2, acc); for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(0, -u * 1.05); c.quadraticCurveTo(i * u * .42, -u * .75, i * u * .5, -u * .42); c.strokeStyle = '#a8e0f0'; c.lineWidth = u * .09; c.stroke(); } circ(c, 0, -u * 1.1, u * .14, col); },
  bench(c, u, col, acc) { rect(c, -u * .95, -u * .65, u * 1.9, u * .24, col); rect(c, -u * .95, -u * .28, u * 1.9, u * .22, col); rect(c, -u * .95, u * .18, u * 1.9, u * .26, acc); line(c, -u * .75, u * .44, -u * .75, u * .95, '#3a3a44', u * .16); line(c, u * .75, u * .44, u * .75, u * .95, '#3a3a44', u * .16); },
  train(c, u, col, acc) { rect(c, -u * 1.15, -u * .75, u * 2.3, u * 1.25, col, u * .18); rect(c, -u * 1.15, -u * .75, u * 2.3, u * .32, acc, u * .15); for (let i = 0; i < 4; i++) rect(c, -u * .95 + i * u * .52, -u * .28, u * .38, u * .42, '#dff3fb', 3); circ(c, -u * .7, u * .68, u * .26, '#2c2c34'); circ(c, u * .7, u * .68, u * .26, '#2c2c34'); circ(c, u * .95, u * .28, u * .13, '#ffe98a'); },
  clock(c, u, col, acc) { circ(c, 0, -u * .15, u * .85, '#ffffff'); circ(c, 0, -u * .15, u * .95, 'rgba(0,0,0,0)'); c.beginPath(); c.arc(0, -u * .15, u * .85, 0, 7); c.strokeStyle = col; c.lineWidth = u * .18; c.stroke(); line(c, 0, -u * .15, 0, -u * .72, '#333', u * .11); line(c, 0, -u * .15, u * .48, u * .08, acc, u * .11); circ(c, 0, -u * .15, u * .1, col); line(c, -u * .45, u * .62, -u * .6, u * 1.05, col, u * .14); line(c, u * .45, u * .62, u * .6, u * 1.05, col, u * .14); },
  suitcase(c, u, col, acc) { rect(c, -u * .85, -u * .55, u * 1.7, u * 1.35, col, u * .16); rect(c, -u * .85, -u * .05, u * 1.7, u * .2, acc); rect(c, -u * .32, -u * .95, u * .64, u * .42, 'rgba(0,0,0,0)', u * .18); c.beginPath(); c.roundRect(-u * .32, -u * .95, u * .64, u * .42, u * .18); c.strokeStyle = acc; c.lineWidth = u * .13; c.stroke(); star(c, u * .45, u * .42, u * .2, '#ffffff'); circ(c, -u * .5, u * .45, u * .15, '#ffffff'); },
  kite(c, u, col, acc) { tri(c, 0, -u * 1.15, u * .75, -u * .2, 0, u * .55, col); tri(c, 0, -u * 1.15, -u * .75, -u * .2, 0, u * .55, acc); line(c, 0, u * .55, u * .3, u * 1.3, '#ffffff', 2); tri(c, u * .12, u * .85, u * .42, u * .8, u * .28, u * 1.05, col); tri(c, u * .2, u * 1.15, u * .5, u * 1.1, u * .36, u * 1.35, acc); },
  drum(c, u, col, acc) { rect(c, -u * .8, -u * .45, u * 1.6, u * 1.15, col, 4); ell(c, 0, -u * .45, u * .8, u * .26, '#f5ead6'); line(c, -u * .8, -u * .1, u * .8, u * .45, acc, u * .09); line(c, u * .8, -u * .1, -u * .8, u * .45, acc, u * .09); line(c, -u * .95, -u * 1.15, -u * .3, -u * .55, '#8a5a3b', u * .11); line(c, u * .95, -u * 1.15, u * .3, -u * .55, '#8a5a3b', u * .11); circ(c, -u * .98, -u * 1.18, u * .14, acc); circ(c, u * .98, -u * 1.18, u * .14, acc); },
  firework(c, u, col, acc) { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; line(c, Math.cos(a) * u * .25, Math.sin(a) * u * .25 - u * .2, Math.cos(a) * u * 1.05, Math.sin(a) * u * 1.05 - u * .2, i % 2 ? acc : col, u * .11); circ(c, Math.cos(a) * u * 1.12, Math.sin(a) * u * 1.12 - u * .2, u * .1, '#ffffff'); } circ(c, 0, -u * .2, u * .18, '#ffe98a'); },
  banner(c, u, col, acc) { line(c, -u * 1.1, -u * .95, u * 1.1, -u * .95, '#5a4632', u * .1); for (let i = 0; i < 4; i++) tri(c, -u * 1.05 + i * u * .55, -u * .95, -u * .55 + i * u * .55, -u * .95, -u * .8 + i * u * .55, -u * .15, i % 2 ? acc : col); rect(c, -u * .75, u * .05, u * 1.5, u * .8, col, 4); star(c, 0, u * .45, u * .3, '#ffffff'); },
  gear(c, u, col, acc) { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.save(); c.rotate(a); rect(c, -u * .16, -u * 1.05, u * .32, u * .45, col, 2); c.restore(); } circ(c, 0, 0, u * .72, col); circ(c, 0, 0, u * .34, acc); circ(c, 0, 0, u * .16, '#f2f4fa'); },
  robot(c, u, col, acc) { rect(c, -u * .62, -u * .95, u * 1.24, u * .95, col, u * .2); circ(c, -u * .3, -u * .55, u * .16, '#ffffff'); circ(c, u * .3, -u * .55, u * .16, '#ffffff'); circ(c, -u * .3, -u * .55, u * .07, '#222'); circ(c, u * .3, -u * .55, u * .07, '#222'); rect(c, -u * .3, -u * .25, u * .6, u * .13, acc, 3); rect(c, -u * .5, u * .05, u, u * .75, acc, u * .15); circ(c, 0, u * .42, u * .18, '#ffe98a'); line(c, 0, -u * .95, 0, -u * 1.3, col, u * .1); circ(c, 0, -u * 1.38, u * .14, '#ff5964'); line(c, -u * .5, u * .2, -u * .9, u * .65, col, u * .22); line(c, u * .5, u * .2, u * .9, -u * .15, col, u * .22); },
  toolbox(c, u, col, acc) { rect(c, -u * .95, -u * .25, u * 1.9, u * 1.05, col, 4); rect(c, -u * .95, -u * .25, u * 1.9, u * .3, acc); c.beginPath(); c.arc(0, -u * .25, u * .45, Math.PI, 0); c.strokeStyle = acc; c.lineWidth = u * .14; c.stroke(); rect(c, -u * .16, u * .18, u * .32, u * .3, '#ffe98a', 2); },
  bulb(c, u, col, acc) { circ(c, 0, -u * .3, u * .68, '#ffe98a'); rect(c, -u * .26, u * .32, u * .52, u * .42, acc, 3); line(c, -u * .26, u * .48, u * .26, u * .48, '#5a5a66', 2); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.4; line(c, Math.cos(a) * u * .85, -u * .3 + Math.sin(a) * u * .85, Math.cos(a) * u * 1.1, -u * .3 + Math.sin(a) * u * 1.1, col, u * .09); } },
  wrench(c, u, col, acc) { c.save(); c.rotate(0.7); rect(c, -u * .17, -u * .35, u * .34, u * 1.45, col, u * .15); c.beginPath(); c.arc(0, -u * .62, u * .48, 0.7, 5.6); c.strokeStyle = acc; c.lineWidth = u * .34; c.stroke(); circ(c, 0, u * .92, u * .13, '#f2f4fa'); c.restore(); },
  palm(c, u, col, acc) { c.beginPath(); c.moveTo(0, u); c.quadraticCurveTo(u * .25, 0, u * .12, -u * .75); c.strokeStyle = '#8a5a3b'; c.lineWidth = u * .26; c.lineCap = 'round'; c.stroke(); for (let i = 0; i < 6; i++) { const a = Math.PI * (0.08 + i * 0.17); c.beginPath(); c.moveTo(u * .12, -u * .78); c.quadraticCurveTo(u * .12 + Math.cos(a) * u * .85, -u * .78 - Math.sin(a) * u * .7, u * .12 + Math.cos(a) * u * 1.25, -u * .78 - Math.sin(a) * u * .35 + u * .3); c.strokeStyle = i % 2 ? acc : col; c.lineWidth = u * .17; c.stroke(); } circ(c, -u * .05, -u * .62, u * .17, '#6b4a2f'); circ(c, u * .3, -u * .58, u * .15, '#6b4a2f'); },
  bucket(c, u, col, acc) { tri(c, -u * .75, -u * .45, u * .75, -u * .45, u * .55, u * .9, col); tri(c, -u * .75, -u * .45, -u * .55, u * .9, u * .55, u * .9, col); rect(c, -u * .78, -u * .62, u * 1.56, u * .24, acc, 3); c.beginPath(); c.arc(0, -u * .55, u * .62, Math.PI, 0); c.strokeStyle = acc; c.lineWidth = u * .1; c.stroke(); star(c, 0, u * .25, u * .28, '#ffffff'); },
  crab(c, u, col, acc) { ell(c, 0, u * .15, u * .72, u * .5, col); circ(c, -u * .95, -u * .45, u * .34, col); circ(c, u * .95, -u * .45, u * .34, col); line(c, -u * .6, -u * .05, -u * .9, -u * .35, col, u * .18); line(c, u * .6, -u * .05, u * .9, -u * .35, col, u * .18); for (let i = 0; i < 3; i++) { line(c, -u * .65, u * .35 + i * u * .18, -u * 1.05, u * .55 + i * u * .2, acc, u * .11); line(c, u * .65, u * .35 + i * u * .18, u * 1.05, u * .55 + i * u * .2, acc, u * .11); } circ(c, -u * .22, -u * .42, u * .11, '#ffffff'); circ(c, u * .22, -u * .42, u * .11, '#ffffff'); circ(c, -u * .22, -u * .42, u * .05, '#222'); circ(c, u * .22, -u * .42, u * .05, '#222'); },
};
export const PROP_KINDS = Object.keys(PAINTERS);

// Distant scenery + sky decor, identical in both panels (seeded by scene).
function backdrop(c, w, h, theme, scene) {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, theme.sky[0]); g.addColorStop(0.72, theme.sky[1]); g.addColorStop(0.721, theme.ground); g.addColorStop(1, theme.ground);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  const rng = makeRng(scene.seed ^ 0x9e3779b9);
  const dark = ['stars', 'city', 'deep'].includes(theme.backdrop) && theme.sky[0] < '#888888';
  // sun or moon
  circ(c, w * 0.86, h * 0.13, h * 0.055, dark ? '#f5f0d8' : '#ffd93d');
  if (dark) circ(c, w * 0.845, h * 0.115, h * 0.045, theme.sky[0]);
  // sky decor: clouds / stars / bubbles / birds
  for (let i = 0; i < 26; i++) {
    const x = rng.next() * w, y = rng.next() * h * 0.3, r = 2 + rng.next() * 5;
    if (theme.backdrop === 'stars' || theme.id === 'market' || theme.id === 'festival') star(c, x, y, r * 0.9, 'rgba(255,255,230,0.9)');
    else if (theme.backdrop === 'deep') { c.beginPath(); c.arc(x, y + rng.next() * h * 0.5, r, 0, 7); c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 1.4; c.stroke(); }
    else if (theme.backdrop === 'wall') circ(c, x, y, r * 0.7, 'rgba(255,255,255,0.28)');
    else if (i % 3 === 0) { // puffy three-lobed clouds, sparser than the stars
      ell(c, x, y, r * 3.4, r * 1.5, 'rgba(255,255,255,0.8)');
      ell(c, x - r * 2.2, y + r * 0.5, r * 2.1, r * 1.1, 'rgba(255,255,255,0.7)');
      ell(c, x + r * 2.3, y + r * 0.45, r * 2.3, r * 1.15, 'rgba(255,255,255,0.7)');
      ell(c, x + r * 0.4, y - r * 0.9, r * 1.9, r * 1.25, 'rgba(255,255,255,0.85)');
    }
  }
  // distant layer
  c.fillStyle = theme.far;
  if (theme.backdrop === 'sea') {
    c.globalAlpha = 0.55; c.fillRect(0, h * 0.52, w, h * 0.2); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 2;
    for (let i = 0; i < 22; i++) { const x = rng.next() * w, y = h * (0.54 + rng.next() * 0.17); c.beginPath(); c.arc(x, y, 7 + rng.next() * 9, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
  } else if (theme.backdrop === 'city') {
    for (let x = 0; x < w;) { const bw = w * (0.06 + rng.next() * 0.07), bh = h * (0.2 + rng.next() * 0.26); c.fillRect(x, h * 0.72 - bh, bw, bh);
      c.fillStyle = 'rgba(255,233,138,0.9)'; for (let wy = h * 0.72 - bh + 8; wy < h * 0.7; wy += 13) for (let wx = x + 5; wx < x + bw - 6; wx += 11) if (rng.next() < 0.55) c.fillRect(wx, wy, 5, 7);
      c.fillStyle = theme.far; x += bw + 3; }
  } else if (theme.backdrop === 'hills') {
    for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(w * (0.08 + i * 0.22), h * 0.74, w * 0.17, h * (0.13 + rng.next() * 0.1), 0, Math.PI, 0); c.fill(); }
  } else if (theme.backdrop === 'wall') {
    c.globalAlpha = 0.35; for (let i = 0; i < 4; i++) c.fillRect(0, h * (0.16 + i * 0.15), w, 5);
    for (let i = 0; i < 9; i++) c.fillRect(w * i / 8, 0, 4, h * 0.72); c.globalAlpha = 1;
  } else if (theme.backdrop === 'deep') {
    c.globalAlpha = 0.4; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(w * (0.12 + i * 0.24), 0); c.lineTo(w * (0.22 + i * 0.24), h * 0.72); c.lineTo(w * (0.3 + i * 0.24), h * 0.72); c.lineTo(w * (0.24 + i * 0.24), 0); c.fillStyle = '#bfeaff'; c.fill(); } c.globalAlpha = 1; c.fillStyle = theme.far;
    for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(w * (0.05 + i * 0.18), h * 0.74, w * 0.11, h * 0.07, 0, Math.PI, 0); c.fill(); }
  } else { // stars
    circ(c, w * 0.14, h * 0.16, h * 0.075, '#7a5aa8'); c.beginPath(); c.ellipse(w * 0.14, h * 0.17, h * 0.13, h * 0.032, -0.3, 0, 7); c.strokeStyle = '#c9b8ec'; c.lineWidth = 4; c.stroke();
    c.globalAlpha = 0.6; c.fillRect(0, h * 0.68, w, h * 0.05); c.globalAlpha = 1;
  }
  // ground texture: path speckles, identical both panels
  for (let i = 0; i < 70; i++) {
    const x = rng.next() * w, y = h * (0.74 + rng.next() * 0.25);
    ell(c, x, y, 3 + rng.next() * 9, 1.6 + rng.next() * 2.6, rng.next() < 0.5 ? 'rgba(255,255,255,0.20)' : 'rgba(0,0,0,0.14)');
  }
}

// Draw one prop, applying a mutation when this is the twin panel.
function drawProp(c, w, h, theme, prop, mutation, subtle) {
  if (mutation === 'missing') return;
  let x = prop.x * w, y = prop.y * h, scale = prop.s, flip = prop.flip;
  let colorIdx = prop.color;
  if (mutation === 'moved') { x += w * (0.045 - subtle * 0.02); y -= h * 0.03; }
  if (mutation === 'resized') scale *= 1.55 - subtle * 0.35;
  if (mutation === 'flipped') flip = -flip;
  if (mutation === 'color') colorIdx = (prop.color + 3) % theme.palette.length;
  const u = w * 0.031 * scale;
  const col = theme.palette[colorIdx];
  const acc = theme.palette[(colorIdx + 2) % theme.palette.length];
  const paint = PAINTERS[prop.kind] || PAINTERS.stone;
  // soft ground shadow
  ell(c, x, y + u * 1.02, u * 0.95, u * 0.22, 'rgba(20,16,40,0.20)');
  const once = (ox, oy, s) => {
    c.save(); c.translate(x + ox, y + oy); c.scale(flip * s, s);
    if (mutation === 'glow') { c.shadowColor = '#ffe74c'; c.shadowBlur = 22; }
    paint(c, u, col, acc, prop.variant);
    c.restore();
  };
  if (mutation === 'glow') { c.beginPath(); c.arc(x, y, u * 1.45, 0, 7); c.fillStyle = 'rgba(255,231,76,0.30)'; c.fill(); c.strokeStyle = 'rgba(255,200,40,0.85)'; c.lineWidth = 2.5; c.setLineDash([6, 5]); c.stroke(); c.setLineDash([]); }
  once(0, 0, 1);
  if (mutation === 'extra') once(u * 1.05, u * 0.42, 0.62);
  if (mutation === 'pattern') {
    c.save(); c.beginPath(); c.arc(x, y, u * 0.98, 0, 7); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.78)';
    for (let i = -2; i <= 2; i++) c.fillRect(x - u, y + i * u * 0.42 - u * 0.09, u * 2, u * 0.18);
    c.restore();
    c.beginPath(); c.arc(x, y, u * 0.98, 0, 7); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2; c.stroke();
  }
}

// Draw a full panel. mutations: Map propId -> mutation string (twin panel),
// empty/null for the original. Props paint back-to-front by layer.
export function drawScene(c, w, h, theme, scene, mutations, subtle = 0) {
  backdrop(c, w, h, theme, scene);
  const ordered = scene.props.slice().sort((a, b) => a.layer - b.layer || a.y - b.y);
  for (const prop of ordered) drawProp(c, w, h, theme, prop, mutations ? mutations.get(prop.id) : null, subtle);
  const v = c.createLinearGradient(0, 0, 0, h);
  v.addColorStop(0, 'rgba(255,255,255,0.10)'); v.addColorStop(0.5, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(20,10,40,0.14)');
  c.fillStyle = v; c.fillRect(0, 0, w, h);
}
