// Episode 2 scene layouts ("Online ke? Anak fokus tak?"). Registered by createFilm through cfg.layout_module.
// Same rules as episode 1: characters and paper props step at 12 fps (stepT), camera, text, cards and logo move
// every frame; essential text stays inside the safe zone; the logo is only ever the supplied file, square.
// Pushes are anchored near the top (fy 260) and headlines are kept narrower than the zone, so nothing essential
// drifts out of x 72-940 / y 200-1536 while the camera moves.

export default function ep2Scenes(h) {
  const { C, rigs, P, W, SZ, CX, SAFE_W, byId, txt, fit, block, T, at, fig, logo, layer, noProps, cue, voEnd, bob, floatY, popAt,
    clamp, lerp, inOut, outCubic, stepT, popK, popS, slideK, piece, compose, measure, FONT, star } = h;
  const S = {};
  const NAVY = C.navy;
  const st = (c, w) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
  const disc = (cx, cy, r) => piece(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="#E3F2EF"/>`);
  const rows = (x0, x1, ys, w = 8) => ys.map((y) => `<path d="M${x0},${y} L${x1},${y}" ${st('#C8D0DE', w)}/>`).join('');
  const HEADLINE_W = 800;
  const pushCam = (lt, D, a, b) => ({ s: lerp(a, b, inOut(lt / D)), fx: CX, fy: 260 });

  // ---------- paper cursor arrow (Klik's cursor, flying to a tile or an item) ----------
  const ARROW = `<path d="M0,0 L0,46 L11.5,35 L19.5,52.5 L28,48.5 L20,31.5 L35,31.5 Z" fill="${C.white_card}" stroke="${NAVY}" stroke-width="3.6" stroke-linejoin="round"/>`;
  const ring = (x, y, k, r = 70) => (k > 0 && k < 1
    ? `<circle cx="${x}" cy="${y}" r="${12 + k * r}" ${st(C.gold, 8 * (1 - k) + 2)} opacity="${1 - k * 0.6}"/>` : '');
  // Klik's antenna tip, in scene coordinates, for a Klik drawn at (kx, ky) at scale ks with a float offset
  const tip = (kx, ky, ks, fy = 0) => [kx + 20 * ks, ky + (fy - 545) * ks];

  // a laptop (local coords, screen tiles at (14,16)+...): tiles = [{k, lift, ul}]
  const heads = new Map();
  const headSvg = (who, ex) => {
    const key = who + ex;
    if (!heads.has(key)) heads.set(key, compose(who === 'girl' ? rigs.girl : rigs.boy, { expr: ex }, { only: 'head' }).svg);
    return heads.get(key);
  };
  const FACES = [['boy', 'happy'], ['girl', 'neutral'], ['boy', 'excited'], ['girl', 'happy'], ['boy', 'neutral'], ['girl', 'happy']];
  const tileXY = (i) => [32 + (i % 3) * 118, 30 + Math.floor(i / 3) * 112];
  const tileCentre = (i) => { const [x, y] = tileXY(i); return [14 + x + 54, 16 + y + 51]; };
  function laptop(tiles) {
    const g = tiles.map((t, i) => {
      if (!t || t.k <= 0) return '';
      const [x, y] = tileXY(i), [who, ex] = FACES[i];
      const sc = t.k * (1 + (t.lift || 0));
      return `<g transform="translate(${x + 54} ${y + 51}) scale(${sc}) translate(${-x - 54} ${-y - 51})">` +
        `<rect x="${x}" y="${y}" width="108" height="102" rx="10" fill="${i % 2 ? '#E3F2EF' : C.cream}"/>` +
        `<g transform="translate(${x + 54} ${y + 100 + 330 * 0.27}) scale(0.27)">${headSvg(who, ex)}</g>` +
        (t.ul > 0 ? `<rect x="${x + 54 - 40 * t.ul}" y="${y + 94}" width="${80 * t.ul}" height="7" rx="3.5" fill="${C.gold}"/>` : '') + `</g>`;
    }).join('');
    return piece(`<rect x="0" y="0" width="420" height="290" rx="20" fill="${NAVY}"/>`) +
      piece(`<rect x="14" y="16" width="392" height="258" rx="10" fill="${C.klik_screen}"/>`, { small: true }) +
      `<g transform="translate(14 16)"><clipPath id="scr2"><rect x="0" y="0" width="392" height="258" rx="10"/></clipPath><g clip-path="url(#scr2)">${g}</g></g>` +
      piece(`<path d="M-30,290 L450,290 L470,326 Q472,334 462,334 L-42,334 Q-52,334 -50,326 Z" fill="${C.kurung_line}"/>`);
  }

  // ======================= 1. hook =======================
  const ball = () => piece(`<circle r="40" fill="${C.teal}"/>`) + `<path d="M-38,-8 Q0,-30 38,-8" ${st(C.cream, 9)}/><path d="M-30,24 Q0,6 30,24" ${st(NAVY, 7)}/>`;
  const kite = () => piece(`<path d="M0,-58 L40,0 L0,70 L-40,0 Z" fill="${C.baju_teal_deep}"/>`) +
    `<path d="M0,-58 L0,70 M-40,0 L40,0" ${st(NAVY, 4)}/><path d="M0,70 C-18,100 18,120 0,150 C-12,170 10,184 4,206" ${st(NAVY, 4)}/>` +
    [[-10, 112], [6, 150], [-3, 190]].map(([x, y]) => `<path d="M${x},${y} l-14,-9 l0,18 z M${x},${y} l14,-9 l0,18 z" fill="${C.terracotta}"/>`).join('');
  const car = (spin) => piece(`<rect x="-52" y="-30" width="104" height="34" rx="9" fill="${NAVY}"/><path d="M-28,-30 L-18,-56 L24,-56 L34,-30 Z" fill="${C.teal}"/>`) +
    [-30, 30].map((x) => `<g transform="translate(${x} 8) rotate(${spin})"><circle r="15" fill="${C.cream}" stroke="${NAVY}" stroke-width="4"/><path d="M0,-12 L0,12 M-12,0 L12,0" ${st(NAVY, 3)}/></g>`).join('');

  S['e2-hook'] = (lt, D) => {
    const id = 'e2-hook', ts = stepT(lt);
    const t = { h1: cue(id, 'headline_1') - 0.08, ball: cue(id, 'distract_ball') - 0.2, h2: cue(id, 'headline_2') - 0.08, kite: cue(id, 'distract_kite') - 0.2, q: cue(id, 'qmark') };
    t.car = t.ball + 1.05;
    const enter = (t0, d = 0.5) => outCubic(stepT(lt - t0) / d);
    // distractions drift in from the edges and bob (stepped)
    const kB = enter(t.ball), kK = enter(t.kite), kC = enter(t.car);
    const bobY = (ph, a) => Math.round(Math.sin(ts * 3.2 + ph) * a);
    const items = [
      kB > 0 ? at(ball(), lerp(-90, 150, kB), 800 + bobY(0, 12), 1, Math.round(ts * 40) % 360) : '',
      kK > 0 ? at(kite(), lerp(1170, 925, kK), 690 + bobY(2, 10), 1, Math.round(Math.sin(ts * 2.4) * 8)) : '',
      kC > 0 ? at(car(Math.round(ts * 90) % 360), lerp(-150, 180, kC), 1212, 1, 0) : '',
    ].join('');
    // the girl's eyes follow whatever drifts in; at "fokus" she frowns (confused brows)
    const lookX = lt < t.ball ? 0 : lt < t.kite ? -4 : lt < t.q ? 4 : 0;
    const pose = noProps(P.girl.neutral);
    pose.expr = lt >= t.q ? 'confused' : 'neutral';
    pose.off = { eyeL: [lookX, 0], eyeR: [-lookX, 0], hips: [0, bob(ts)] };
    pose.rot = { head: lookX * 0.9 + (lt >= t.q ? -5 : 2) };
    const kq = popK(lt, t.q, 0.3);
    const qm = kq > 0 ? at(piece(h.qmark(true)), 800, 640 + (Math.floor(ts * 2) % 2 ? 4 : -3), 2.0 * kq, 12) : '';
    const desk = piece(`<rect x="90" y="1240" width="900" height="190" rx="14" fill="${C.kraft}"/>`) +
      piece(`<rect x="70" y="1418" width="940" height="34" rx="10" fill="${C.kraft_deep}"/>`) +
      piece(`<rect x="110" y="1452" width="860" height="300" rx="8" fill="${C.kraft_deep}"/>`) +
      piece(`<rect x="370" y="1500" width="340" height="110" rx="10" fill="${C.kraft}"/>`) + piece(`<rect x="505" y="1546" width="70" height="16" rx="8" fill="${NAVY}"/>`);
    const lid = piece(`<rect x="380" y="1040" width="320" height="205" rx="16" fill="${NAVY}"/>`) +
      piece(`<rect x="410" y="1130" width="260" height="10" rx="5" fill="${C.teal}"/>`, { small: true }) + piece(`<rect x="350" y="1240" width="380" height="16" rx="8" fill="${C.kurung_line}"/>`);
    const world = layer(disc(560, 900, 330)) +
      layer(piece(`<rect x="378" y="1010" width="324" height="300" rx="34" fill="${C.kraft_deep}"/>`)) +
      fig(rigs.girl, pose, 540, 1590, 1.6) + layer(desk + lid) + layer(items) + layer(qm);
    const l1 = block(txt(id, 'headline', 0), CX, 290, { max: 84, min: 64, maxW: HEADLINE_W });
    const y2 = 290 + 150;
    const l2 = block(txt(id, 'headline', 1), CX, y2, { max: 112, min: 112, maxW: HEADLINE_W });
    const last = l2.lines[l2.lines.length - 1];
    const ulw = measure(last, FONT(800, l2.size)) * outCubic((lt - (t.q + 0.1)) / 0.4);
    const k1 = slideK(lt, t.h1), k2 = popS(lt, t.h2);
    const ui = (k1 > 0 ? `<g transform="translate(0 ${(1 - k1) * -70})">${l1.svg}</g>` : '') +
      popAt(k2, CX, y2 - 40, l2.svg) +
      (ulw > 1 ? piece(`<rect x="${CX - ulw / 2}" y="${y2 + l2.h - l2.size * 1.08 + 28}" width="${ulw}" height="12" rx="6" fill="${C.gold}"/>`, { small: true }) : '');
    return { cam: pushCam(lt, D, 1.0, 1.08), world, ui,
      events: [{ t: 0, type: 'rustle', d: D + 0.3 }, { t: t.h1, type: 'slide', v: 0.6 }, { t: t.ball, type: 'slide', v: 0.35 },
        { t: t.h2, type: 'pop', v: 0.5, p: 1.2 }, { t: t.kite, type: 'slide', v: 0.35 }, { t: t.car, type: 'slide', v: 0.3 }, { t: t.q, type: 'pop', v: 0.7 }] };
  };

  // ======================= 2. six to eight pupils =======================
  S['e2-class'] = (lt, D) => {
    const id = 'e2-class';
    const tL = cue(id, 'logo'), tLap = cue(id, 'laptop') - 0.2, tS = cue(id, 'stat');
    const tT = [1, 2, 3, 4, 5, 6].map((n) => cue(id, `tile_${n}`));
    const LS = 1.8, lx = CX - 210 * LS, ly = 470;
    const kl = outCubic(stepT(lt - tLap) / 0.45);
    const tiles = tT.map((t0) => ({ k: popK(lt, t0, 0.25) }));
    const world = lt >= tLap ? layer(at(laptop(tiles), lerp(1250, lx, kl), ly, LS)) : '';
    const lsz = 224, lyy = 214;
    const cw = 700, ch = 250, cx0 = CX - cw / 2, cy0 = 1120;
    const m = txt(id, 'stat').match(/^(\S+)\s+(.*)$/);
    const r = fit(m[2], { max: 56, min: 44, maxW: cw - 60, weight: 800 });
    const card = piece(`<rect x="${cx0}" y="${cy0}" width="${cw}" height="${ch}" rx="24" fill="${C.white_card}" stroke="${NAVY}" stroke-width="3"/>`) +
      T(m[1], CX, cy0 + 138, { size: 132, lift: false }) + T(m[2], CX, cy0 + 214, { size: r.size, lift: false });
    const ui = popAt(popS(lt, tL), CX, lyy + lsz / 2, logo(CX - lsz / 2, lyy, lsz)) + popAt(popS(lt, tS, 0.3), CX, cy0 + ch / 2, card);
    return { cam: pushCam(lt, D, 1.0, 1.04), world, ui,
      events: [{ t: tL, type: 'pop', v: 0.5, p: 1.3 }, { t: tLap, type: 'slide', v: 0.4 },
        ...tT.map((t) => ({ t, type: 'click', v: 0.4 })), { t: tS, type: 'thud', v: 0.55, p: 1.1 }] };
  };

  // ======================= 3. small group: Klik's cursor visits every tile =======================
  S['e2-attention'] = (lt, D) => {
    const id = 'e2-attention', ts = stepT(lt);
    const tH = cue(id, 'headline') - 0.08;
    const tC = [1, 2, 3, 4, 5, 6].map((n) => cue(id, `click_${n}`));
    const LS = 1.7, lx = CX - 210 * LS, ly = 830;
    const ks = 0.9, kx = CX, ky = 985, fy = floatY(ts, 6);
    const [tx0, ty0] = tip(kx, ky, ks, fy);
    const target = (i) => { const [cx, cy] = tileCentre(i); return [lx + LS * cx + 14, ly + LS * cy + 6]; };
    // arrow path: leaves the antenna tip 0.35 s before the first click, hops tile to tile, returns after the last
    const legs = [{ t: tC[0] - 0.4, p: [tx0, ty0] }, ...tC.map((t, i) => ({ t: t - 0.04, p: target(i) })), { t: tC[5] + 0.75, p: [tx0, ty0] }];
    let ap = null;
    if (lt >= legs[0].t && lt <= legs[legs.length - 1].t) {
      let j = 0; while (j < legs.length - 2 && stepT(lt) > legs[j + 1].t) j++;
      const a = legs[j], b = legs[j + 1];
      const k = clamp((stepT(lt) - Math.max(a.t, j === 0 ? a.t : tC[j - 1] + 0.12)) / Math.max(0.12, b.t - Math.max(a.t, j === 0 ? a.t : tC[j - 1] + 0.12)));
      ap = [lerp(a.p[0], b.p[0], outCubic(k)), lerp(a.p[1], b.p[1], outCubic(k))];
    }
    const clicking = tC.some((t) => lt >= t && lt < t + 0.22);
    const done = lt >= tC[5] + 0.75;
    const tiles = [0, 1, 2, 3, 4, 5].map((i) => {
      const dt = lt - tC[i];
      return { k: 1, lift: dt >= 0 ? 0.09 * Math.max(0, 1 - stepT(dt) / 0.45) : 0, ul: clamp(stepT(dt) / 0.3) };
    });
    const klik = noProps(P.klik.neutral);
    klik.expr = done ? 'happy' : clicking ? 'tap' : 'neutral';
    klik.off = { float: [0, fy] };
    if (ap) klik.hide = ['cursor'];
    const arrowSvg = ap ? at(piece(ARROW), ap[0], ap[1], 1.35, -10) : '';
    const ripples = tC.map((t, i) => { const [x, y] = target(i); return ring(x, y, clamp(stepT(lt - t) / 0.4), 60); }).join('');
    const world = layer(at(laptop(tiles), lx, ly, LS)) + fig(rigs.klik, klik, kx, ky, ks) + layer(ripples + arrowSvg);
    const l1 = block(txt(id, 'headline'), CX, 330, { max: 92, min: 64, maxW: HEADLINE_W });
    const k1 = slideK(lt, tH);
    const ui = k1 > 0 ? `<g transform="translate(0 ${(1 - k1) * -60})">${l1.svg}</g>` : '';
    return { cam: pushCam(lt, D, 1.0, 1.05), world, ui,
      events: [{ t: tH, type: 'slide', v: 0.5 }, ...tC.map((t) => ({ t, type: 'click', v: 0.7 })), { t: tC[5] + 0.3, type: 'pop', v: 0.4, p: 1.3 }] };
  };

  // ======================= 4. the digital module =======================
  S['e2-module'] = (lt, D) => {
    const id = 'e2-module', ts = stepT(lt);
    const tCard = cue(id, 'card') - 0.05;
    const tR = [1, 2, 3, 4].map((n) => cue(id, `row_${n}`));
    const rowEnd = (i) => tR[i] + 0.4;
    const f = tR.map((t0) => clamp(stepT(lt - t0) / 0.4));
    const NBS = 1.7, rowY = (i) => -26 + i * 17;
    const active = f.findLastIndex((v) => v > 0);
    const finished = lt >= rowEnd(3) + 0.1;
    const tabletSvg = `<g transform="scale(${NBS})">` + piece(`<rect x="-72" y="-52" width="144" height="104" rx="10" fill="${NAVY}"/>`) +
      piece(`<rect x="-65" y="-45" width="130" height="90" rx="5" fill="#E3F2EF"/>`, { small: true }) +
      [0, 1, 2, 3].map((i) => {
        const y = rowY(i), x1 = -40 + 92 * f[i];
        return `<path d="M-40,${y} L52,${y}" ${st('#C8D0DE', 4)}/>` + (f[i] > 0 ? `<path d="M-40,${y} L${x1},${y}" ${st(C.teal, 4)}/>` : '') +
          `<circle cx="-52" cy="${y}" r="6" fill="${C.cream}" stroke="${NAVY}" stroke-width="1.6"/>` +
          (f[i] >= 1 ? `<path d="M-55,${y} l2.4,3 l5,-6" ${st(i === 3 ? C.gold : NAVY, i === 3 ? 2.4 : 1.8)}/>` : '');
      }).join('') + `</g>`;
    const pose = noProps(P.boy.writing);
    pose.expr = finished ? 'happy' : 'focused';
    const edge = active < 0 ? -40 : -40 + 92 * f[active], ay = active < 0 ? rowY(0) : rowY(active);
    const away = finished ? clamp(stepT(lt - rowEnd(3) - 0.1) / 0.3) : 0;
    const tipX = lerp(edge * NBS, 90 * NBS, away), tipY = -262 + lerp(ay * NBS, 30 * NBS, away);
    const jig = !finished && active >= 0 && f[active] < 1 && Math.floor(ts * 12) % 2 ? 3 : 0;
    pose.reach = { armL: { to: [tipX - 22, tipY - 24 + jig], bend: 'out', hand: -40 }, armR: { to: [128, -252], bend: 'out', hand: -70 } };
    pose.var = { handL: 'grip', handR: 'fist' };
    pose.z = { armLoR: 34, handR: 34.5 };
    if (finished) { const u = stepT(lt - rowEnd(3) - 0.1); pose.off = { hips: [0, u < 0.25 ? -10 : 0] }; }
    pose.props = [{ use: { svg: tabletSvg, fx: 'none' }, parent: 'torso', at: [0, -262], z: 35 },
      { use: 'pencil', parent: 'torso', at: [tipX, tipY], rot: -135, scale: 0.85, z: 38.5 }];
    const bs = 1.5;
    const world = layer(disc(520, 1130, 340)) + fig(rigs.boy, pose, 520, 1560, bs);
    const cardH = 150, cw = SAFE_W, label = txt(id, 'label');
    const kc = slideK(lt, tCard, 0.42);
    const r = fit(label, { max: 50, min: 44, maxW: cw - 210, weight: 700 });
    const card = `<g transform="translate(${lerp(W + 40, SZ.x0, kc)} 222)">` +
      piece(`<rect x="0" y="0" width="${cw}" height="${cardH}" rx="22" fill="${C.white_card}" stroke="${NAVY}" stroke-width="3"/>`) +
      at(piece(`<rect x="-46" y="-58" width="92" height="116" rx="12" fill="${NAVY}"/><rect x="-38" y="-48" width="76" height="92" rx="6" fill="#E3F2EF"/>`) + rows(-26, 26, [-26, -8, 10, 28], 5), 90, cardH / 2) +
      T(label, 170, cardH / 2 + r.size * 0.36, { size: r.size, weight: 700, anchor: 'start', lift: false }) + `</g>`;
    return { cam: pushCam(lt, D, 1.0, 1.05), world, ui: kc > 0 ? card : '',
      events: [{ t: tCard, type: 'slide', v: 0.45 }, { t: tR[0], type: 'scratch', d: rowEnd(3) - tR[0], v: 0.7 },
        ...tR.map((t) => ({ t: t + 0.4, type: 'tick', v: 0.4 })), { t: rowEnd(3), type: 'ding', v: 0.7 }] };
  };

  // ======================= 5. the diagnostic test =======================
  S['e2-diagnostic'] = (lt, D) => {
    const id = 'e2-diagnostic', ts = stepT(lt);
    const tCard = cue(id, 'card') - 0.05, tP = cue(id, 'paper') - 0.15, tClick = cue(id, 'click') + 0.1, tCircle = cue(id, 'circle');
    const px = CX - 280, py = 470, ROW = 3;
    const rowCy = (i) => 190 + i * 118 + 14;
    const paper = piece(`<path d="M0,0 L500,0 L560,60 L560,820 L0,820 Z" fill="${C.white_card}" stroke="${NAVY}" stroke-width="3"/>`) +
      piece(`<path d="M500,0 L500,60 L560,60 Z" fill="${C.hijab_fold}"/>`, { small: true }) +
      `<path d="M50,52 L300,52" ${st(NAVY, 14)}/>` + rows(50, 420, [100], 8) +
      [0, 1, 2, 3, 4].map((i) => { const y = 190 + i * 118;
        return `<circle cx="72" cy="${y + 14}" r="16" fill="${C.cream}" stroke="${NAVY}" stroke-width="3"/>` + rows(112, 500, [y], 10) + rows(112, 400, [y + 30], 10); }).join('');
    const kp = outCubic(stepT(lt - tP) / 0.5);
    const kk = 0.9, kx = 850, ky = 1500, fy = floatY(ts, 6);
    const kin = outCubic(stepT(lt - 0.15) / 0.5);
    const [tx0, ty0] = tip(lerp(1250, kx, kin), ky, kk, fy);
    const tgt = [px + 520, py + rowCy(ROW)];
    const flying = lt >= tClick - 0.45 && lt <= tClick + 1.2;
    let ap = null;
    if (flying) {
      const out = clamp(stepT(lt - (tClick - 0.45)) / 0.4), back = clamp(stepT(lt - (tCircle + 0.7)) / 0.4);
      const px0 = lerp(tx0, tgt[0], outCubic(out)), py0 = lerp(ty0, tgt[1], outCubic(out));
      ap = [lerp(px0, tx0, outCubic(back)), lerp(py0, ty0, outCubic(back))];
    }
    const clicking = lt >= tClick && lt < tClick + 0.22;
    const ck = clamp((stepT(lt - tCircle)) / 0.55);
    const circle = ck > 0 ? `<g transform="translate(${px + 280} ${py + rowCy(ROW)}) rotate(-2)"><ellipse rx="272" ry="62" pathLength="100" stroke-dasharray="${100 * ck} 100" ${st(C.gold, 10)}/></g>` : '';
    const klik = noProps(P.klik.neutral);
    klik.expr = lt >= tCircle + 0.9 ? 'happy' : clicking ? 'tap' : 'neutral';
    klik.off = { float: [0, fy] };
    if (ap && lt < tCircle + 1.1) klik.hide = ['cursor'];
    const world = layer(kp > 0 ? at(paper, lerp(1250, px, kp), py) : '') + fig(rigs.klik, klik, lerp(1250, kx, kin), ky, kk) +
      layer(ring(tgt[0], tgt[1], clamp(stepT(lt - tClick) / 0.4), 60) + (kp >= 1 ? circle : '') + (ap ? at(piece(ARROW), ap[0], ap[1], 1.35, -10) : ''));
    const cardH = 150, cw = SAFE_W, label = txt(id, 'label'), kc = slideK(lt, tCard, 0.42);
    const r = fit(label, { max: 50, min: 44, maxW: cw - 210, weight: 700 });
    const card = `<g transform="translate(${lerp(W + 40, SZ.x0, kc)} 222)">` +
      piece(`<rect x="0" y="0" width="${cw}" height="${cardH}" rx="22" fill="${C.white_card}" stroke="${NAVY}" stroke-width="3"/>`) +
      at(piece(`<path d="M-40,-58 L26,-58 L42,-42 L42,58 L-40,58 Z" fill="${C.white_card}" stroke="${NAVY}" stroke-width="3"/>`) + rows(-28, 28, [-30, -12, 6, 24], 5), 90, cardH / 2) +
      T(label, 170, cardH / 2 + r.size * 0.36, { size: r.size, weight: 700, anchor: 'start', lift: false }) + `</g>`;
    return { cam: pushCam(lt, D, 1.0, 1.05), world, ui: kc > 0 ? card : '',
      events: [{ t: tCard, type: 'slide', v: 0.45 }, { t: tP, type: 'slide', v: 0.45 }, { t: tClick, type: 'click', v: 0.8 },
        { t: tCircle, type: 'scratch', d: 0.55, v: 0.7 }, { t: tCircle + 0.55, type: 'pop', v: 0.4, p: 1.2 }] };
  };

  // ======================= 6. the progress report =======================
  S['e2-report'] = (lt, D) => {
    const id = 'e2-report', ts = stepT(lt);
    const tK = 0.2, tR = cue(id, 'report') - 0.15, tCard = cue(id, 'card') - 0.05, tB = cue(id, 'bars'), tTick = cue(id, 'tick') + 0.1;
    const bars = [0.62, 0.82, 0.5, 0.92].map((v, j) => v * clamp(stepT(lt - tB - 0.3 - j * 0.14) / 0.5));
    const kr = outCubic(stepT(lt - tR) / 0.5);
    const rx = CX - 270, ry = 430;
    const colours = [C.baju_teal_deep, C.teal, NAVY, C.kurung_line];
    const kt = popK(lt, tTick, 0.3);
    const report = piece(`<rect x="0" y="0" width="540" height="640" rx="26" fill="${C.white_card}" stroke="${NAVY}" stroke-width="3"/>`) +
      piece(`<path d="M0,26 Q0,0 26,0 L514,0 Q540,0 540,26 L540,96 L0,96 Z" fill="${C.teal}"/>`, { small: true }) +
      `<path d="M40,48 L260,48" ${st(C.cream, 14)}/>` +
      piece(`<circle cx="86" cy="190" r="44" fill="${C.cream}" stroke="${NAVY}" stroke-width="3"/>`, { small: true }) + rows(150, 440, [172, 206], 10) +
      [0, 1, 2, 3].map((j) => { const y = 300 + j * 76;
        return rows(40, 500, [y], 6) + `<rect x="40" y="${y - 14}" width="${460 * bars[j]}" height="28" rx="14" fill="${colours[j]}"/>`; }).join('') +
      (kt > 0 ? `<g transform="translate(470 590) scale(${kt})">` + piece(`<circle r="62" fill="${NAVY}"/>`) + `<path d="M-28,2 l20,22 l40,-46" ${st(C.gold, 15)}/></g>` : '');
    const bs = 0.72, hop = (u) => (u % 0.5 < 0.25 ? -12 : 0);
    const kids = (lt >= tK ? 1 : 0);
    const kb = outCubic(stepT(lt - tK) / 0.4);
    const boy = { ...P.boy.excited, off: { hips: [0, lt >= tTick ? hop(stepT(lt - tTick)) : bob(ts)] } };
    const girl = { ...P.girl.excited, off: { hips: [0, lt >= tTick ? hop(stepT(lt - tTick) + 0.25) : bob(ts + 0.5)] } };
    const world = layer(kr > 0 ? at(report, lerp(1250, rx, kr), ry) : '') +
      (kids ? fig(rigs.boy, boy, 290, lerp(1800, 1515, kb), bs) + fig(rigs.girl, girl, 722, lerp(1800, 1515, kb), bs) : '');
    const cardH = 150, cw = SAFE_W, label = txt(id, 'label'), kc = slideK(lt, tCard, 0.42);
    const r = fit(label, { max: 50, min: 44, maxW: cw - 210, weight: 700 });
    const card = `<g transform="translate(${lerp(W + 40, SZ.x0, kc)} 222)">` +
      piece(`<rect x="0" y="0" width="${cw}" height="${cardH}" rx="22" fill="${C.white_card}" stroke="${NAVY}" stroke-width="3"/>`) +
      at(piece(`<rect x="-44" y="-58" width="88" height="116" rx="8" fill="${C.white_card}" stroke="${NAVY}" stroke-width="3"/>`) +
        [0, 1, 2].map((j) => piece(`<rect x="${-30 + j * 24}" y="${40 - (30 + j * 24)}" width="16" height="${30 + j * 24}" fill="${[C.baju_teal_deep, C.teal, NAVY][j]}"/>`, { small: true })).join(''), 90, cardH / 2) +
      T(label, 170, cardH / 2 + r.size * 0.36, { size: r.size, weight: 700, anchor: 'start', lift: false }) + `</g>`;
    return { cam: pushCam(lt, D, 1.0, 1.04), world, ui: kc > 0 ? card : '',
      events: [{ t: tK, type: 'pop', v: 0.4 }, { t: tR, type: 'slide', v: 0.45 }, { t: tCard, type: 'slide', v: 0.4 },
        ...[0, 1, 2, 3].map((j) => ({ t: tB + 0.3 + j * 0.14 + 0.5, type: 'tick', v: 0.3 })), { t: tTick, type: 'ding', v: 0.8 }] };
  };

  // ======================= 7. end card (the same card as episode 1, without a subhead) =======================
  S['e2-payoff'] = (lt, D) => {
    const id = 'e2-payoff';
    const still = voEnd(id) + 0.02;                     // from here the end card holds completely still
    const lc = Math.min(lt, still), ts = stepT(lc);
    const kk = outCubic(stepT(lc - 0.15) / 0.5);
    const boy = noProps(P.boy.books), girl = noProps(P.girl.books), kl0 = noProps(P.klik.whatsapp);
    boy.off = { hips: [0, bob(ts)] }; girl.off = { hips: [0, bob(ts + 0.5)] };
    kl0.off = { ...(kl0.off || {}), float: [0, (P.klik.whatsapp.off?.float?.[1] || 0) + floatY(ts, 7)] };
    const world = layer(disc(540, 1010, 340)) + fig(rigs.boy, boy, 250, 1290, 0.98) + fig(rigs.girl, girl, 500, 1290, 0.98) +
      (kk > 0 ? fig(rigs.klik, kl0, lerp(1180, 790, kk), 1300, 0.98) : '');
    const lsz = 304, ly = 216, hy = ly + lsz + 76;
    const hd = block(txt(id, 'headline'), CX, hy, { max: 92, min: 64 });
    const wa = txt(id, 'contact', 0), web = txt(id, 'contact', 1);
    const card = piece(`<rect x="${SZ.x0 + 10}" y="1338" width="${SAFE_W - 20}" height="188" rx="26" fill="${C.white_card}" stroke="${NAVY}" stroke-width="3"/>`) +
      T(wa, CX, 1418, { size: fit(wa, { max: 60, min: 44, maxW: SAFE_W - 80 }).size, lift: false }) +
      T(web, CX, 1486, { size: fit(web, { max: 48, min: 44, maxW: SAFE_W - 80, weight: 700 }).size, weight: 700, lift: false });
    const tH = cue(id, 'headline') - 0.08, tC = cue(id, 'contact') - 0.12;
    const kL = popS(lc, 0.08, 0.36), kh = popS(lc, tH), kc = slideK(lc, tC, 0.5);
    const ui = popAt(kL, CX, ly + lsz / 2, logo(CX - lsz / 2, ly, lsz)) + popAt(kh, CX, hy - 24, hd.svg) +
      (kc > 0 ? `<g transform="translate(0 ${(1 - kc) * 260})">${card}</g>` : '');
    return { cam: { s: lerp(1.03, 1, inOut(lc / still)), fx: 540, fy: 1000 }, world, ui,
      events: [{ t: 0.08, type: 'pop', v: 0.45, p: 1.3 }, { t: tH, type: 'pop', v: 0.4, p: 1.15 }, { t: tC, type: 'slide', v: 0.45 }] };
  };

  return S;
}
