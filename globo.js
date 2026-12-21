/* Globo com avião. Mapa: Natural Earth (domínio público). */
function criarGlobo(tela) {
  const TERRA = "oAAAHRAA/AAAgOEBYACg4wHgFwD2fADwP/CPxQHH/////9kJnP//P/y/RAj+////+P8xBGD///9nMP7DAQD7//8fAAD/4wAg+///PwwA8P8+AEz///8fBADg//8AYP////8PAADw/08AwP////8PAACA//8AAP7//v//BQAAwP+/AAC81/z//wcAAAD+/wMA4Ogw////AAAAAP7/AQDAqP78//8hAAAA4P8PAAAYxL///78IAAAA4P8PAADwA/j//38wAAAAAPx/AAAA/4T///8fAQAAAAD+NwAAAP//////fwAAAAAA0AcBAAD8//f9//8HAAAAAADwQAAAgP//+/j//wMAAAAAAOBBAAAA///vH/7/BwAAAAAAAEcIAAD4/3//4OcDAAAAAAAA4IcKAAD//98PePgAAAAAAAAAQAUAAMD//98DHPAgAAAAAAAAAAwAAID//38BcMADAAAAAAAAACAcAAD8//8TgAEYDAAAAAAAAAD0BwCA////AQAQgAAAAAAAAAAA/wEA8P3/HwAABAAAAAAAAAAAwP8BAAD8/wMAQGEAAAAAAAAAAPh/AAAA/38AAGAeAgAAAAAAAAD/fwAAwP8PAAAQBwMAAAAAAACA//8AAPD/AQAAjKQPAAAAAAAA8P9/AAD4PwAAAACACwAAAAAAAP7/DwCA/wMAAAAVWAgAAAAAAMD/fwAA+D8AAAAAAIAAAAAAAAD+/wAA4P8AAAAAYAIAAAAAAAD4/wMAwP8zAAAA8AgAAAAAAADg/wMAwP8YAAAA/A8AAAAAAADw/wAA4B8GAADA/wMAAAAAAAD/BwAA/hEAAID/HwAAAAAAAP4DAAD8IQAAgP8/AAAAAAAA/wEAAH8AAADg/wcAAAAAAPAPAADwAQAAAP8fAAAAAADgDwAA4AEAAIDHDwAAAAAA+AEAAAAAAAAIfEAAAAAA4AMAAAAAAAAAcIAAAAAAeAAAAAAAAAAAAAgAAADAAQAAAAAAAAAEBAAAAGAAAAAAAAAAACAAAACAAQAAAAAAAAAAAAAAcAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";
  const rad = Math.PI / 180, ctx = tela.getContext("2d");
  const vet = (lat, lon) => [Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad), Math.cos(lat * rad) * Math.cos(lon * rad)];
  const pontos = [], bin = atob(TERRA);
  for (let lat = 83, i = 0; lat >= -60; lat -= 2.4) {
    const n = Math.round(150 * Math.cos(lat * rad));
    for (let k = 0; k < n; k++, i++) if (bin.charCodeAt(i >> 3) >> (i & 7) & 1) pontos.push(vet(lat, -180 + 360 * (k + .5) / n));
  }
  let L = 0, R = 0, dpr = 1;
  function medir() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const lado = tela.clientWidth;
    if (lado !== L || tela.width !== Math.round(lado * dpr)) { L = lado; R = lado * .37; tela.width = tela.height = Math.round(lado * dpr); }
    return L > 0;
  }
  // Círculo máximo que passa por dois pontos: posição(0) = a, posição(angulo) = b.
  function rota(a, b) {
    const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], s = Math.sqrt(1 - c * c), w = b.map((x, i) => (x - a[i] * c) / s);
    return { angulo: Math.acos(c), em: t => a.map((x, i) => x * Math.cos(t) + w[i] * Math.sin(t)) };
  }
  /* o: lon, lat (centro da vista); rota; de, ate (trecho voado); futuro (fim do tracejado);
        altura(t); marcas (pontos); solta (rota presa à tela, não ao mapa) */
  function desenhar(o) {
    if (!medir()) return;
    const sl = Math.sin(o.lon * rad), cl = Math.cos(o.lon * rad), sa = Math.sin(o.lat * rad), ca = Math.cos(o.lat * rad);
    const girar = v => { const x = v[0] * cl - v[2] * sl, z = v[0] * sl + v[2] * cl; return [x, v[1] * ca - z * sa, v[1] * sa + z * ca]; };
    const c = L / 2, px = v => [c + R * v[0], c - R * v[1]];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, L, L);
    const alt = o.altura || (() => 1);
    const noAr = t => { const p = o.rota.em(t), h = alt(t), q = o.solta ? p : girar(p); return [q[0] * h, q[1] * h, q[2] * h]; };
    const oculto = v => v[2] < 0 && v[0] * v[0] + v[1] * v[1] < 1;
    const passo = .035;
    function trecho(a, b, frente, estilo) {
      const n = Math.max(1, Math.ceil((b - a) / passo));
      for (let i = 0; i < n; i++) {
        const t0 = a + (b - a) * i / n, t1 = a + (b - a) * (i + 1) / n, p = noAr(t0), q = noAr(t1);
        if ((p[2] >= 0) !== frente) continue;
        estilo((i + 1) / n, i); const A = px(p), B = px(q);
        ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
      }
    }
    const rastro = f => { ctx.strokeStyle = `rgba(255,200,87,${o.solta || o.some ? (.05 + .95 * f * f).toFixed(3) : 1})`; ctx.lineWidth = Math.max(1.6, R * .02); ctx.lineCap = "round"; };
    const tracejado = (f, i) => { ctx.strokeStyle = i % 2 ? "transparent" : "rgba(255,255,255,.75)"; ctx.lineWidth = Math.max(1.4, R * .014); ctx.lineCap = "round"; };
    function aviao() {
      const p = noAr(o.ate), q = noAr(o.ate + .02), A = px(p), B = px(q), k = R * .0125 * (.8 + .2 * p[2]);
      ctx.save(); ctx.translate(A[0], A[1]); ctx.rotate(Math.atan2(B[1] - A[1], B[0] - A[0])); ctx.scale(k, k);
      ctx.beginPath();
      ctx.moveTo(12, 0); ctx.quadraticCurveTo(11, -1.9, 7, -1.9); ctx.lineTo(3, -1.9); ctx.lineTo(-3, -11); ctx.lineTo(-5.6, -11); ctx.lineTo(-2.4, -1.9);
      ctx.lineTo(-7, -1.6); ctx.lineTo(-9.4, -4.8); ctx.lineTo(-11.2, -4.8); ctx.lineTo(-9.8, 0);
      ctx.lineTo(-11.2, 4.8); ctx.lineTo(-9.4, 4.8); ctx.lineTo(-7, 1.6); ctx.lineTo(-2.4, 1.9); ctx.lineTo(-5.6, 11); ctx.lineTo(-3, 11); ctx.lineTo(3, 1.9); ctx.lineTo(7, 1.9); ctx.quadraticCurveTo(11, 1.9, 12, 0);
      ctx.closePath(); ctx.lineJoin = "round"; ctx.lineWidth = 2.6; ctx.strokeStyle = "#17306F"; ctx.stroke(); ctx.fillStyle = "#fff"; ctx.fill(); ctx.restore();
    }
    const pos = o.rota && noAr(o.ate);
    if (o.rota) { trecho(o.de, o.ate, false, rastro); if (pos[2] < 0) aviao(); }
    let g = ctx.createRadialGradient(c, c, R * .96, c, c, R * 1.22);
    g.addColorStop(0, "rgba(130,175,255,.38)"); g.addColorStop(1, "rgba(130,175,255,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, R * 1.22, 0, 2 * Math.PI); ctx.moveTo(c + R, c); ctx.arc(c, c, R, 0, 2 * Math.PI, true); ctx.fill();
    g = ctx.createRadialGradient(c - R * .35, c - R * .4, R * .1, c, c, R);
    g.addColorStop(0, "#3D74E0"); g.addColorStop(1, "#1D3F96");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, R, 0, 7); ctx.fill();
    for (const faixa of [[0, .35, .4], [.35, .7, .72], [.7, 2, .95]]) {
      ctx.fillStyle = `rgba(205,224,255,${faixa[2]})`; ctx.beginPath();
      for (const v of pontos) {
        const p = girar(v); if (p[2] <= faixa[0] || p[2] > faixa[1]) continue;
        const r = R * .0145 * (.45 + .55 * p[2]), x = c + R * p[0], y = c - R * p[1];
        ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7);
      }
      ctx.fill();
    }
    if (o.rota) {
      if (o.futuro > o.ate) trecho(o.ate, o.futuro, true, tracejado);
      trecho(o.de, o.ate, true, rastro);
    }
    for (const m of o.marcas || []) {
      const p = girar(m); if (p[2] < 0) continue; const A = px(p);
      ctx.beginPath(); ctx.arc(A[0], A[1], R * .036, 0, 7); ctx.fillStyle = "#FFC857"; ctx.fill(); ctx.lineWidth = R * .016; ctx.strokeStyle = "#17306F"; ctx.stroke();
    }
    if (pos && pos[2] >= 0) aviao();
  }
  return { desenhar, rota, vet };
}
