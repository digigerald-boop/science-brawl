(function (global) {
  'use strict';
  if (!global.BrawlModules) return;
  const rnd = a => a[Math.floor(Math.random() * a.length)];

  /* ===== 數學科無限程式出題引擎（含 SVG 圖形動態繪製 ＋ 常見迷思錯誤選項） ===== */
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }
  function lcm(a, b) { return Math.abs(a * b) / gcd(a, b); }
  function fmtFrac(num, den) {
    if (den < 0) { num = -num; den = -den; }
    if (num === 0) return '0';
    const g = gcd(num, den);
    num /= g; den /= g;
    if (den === 1) return `${num}`;
    if (Math.abs(num) > den) {
      const whole = Math.trunc(num / den);
      const rem = Math.abs(num % den);
      return rem === 0 ? `${whole}` : `${whole} 又 ${rem}/${den}`;
    }
    return `${num}/${den}`;
  }
  function svgBox(inner, w = 300, h = 160) {
    return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" style="width:100%;max-width:340px;height:auto;display:block;margin:0 auto;background:#140c42;border:2.5px solid #ffd400;border-radius:12px;padding:4px">${inner}</svg>`;
  }
  function uniqueOpts(right, candidates) {
    const out = [right];
    for (const c of candidates) {
      if (c && !out.includes(c)) out.push(c);
      if (out.length === 4) break;
    }
    let bump = 1;
    while (out.length < 4) {
      let fallback;
      const mNumUnit = /^(\d+)(\s*.*)$/.exec(right);
      const mMixed = /^(\d+)\s*又\s*(\d+)\/(\d+)$/.exec(right);
      const mFrac = /^(\d+)\/(\d+)$/.exec(right);
      if (mMixed) {
        const w = Number(mMixed[1]), n = Number(mMixed[2]), d = Number(mMixed[3]);
        fallback = fmtFrac(w * d + n + bump, d);
      } else if (mFrac) {
        const n = Number(mFrac[1]), d = Number(mFrac[2]);
        fallback = fmtFrac(n + bump, d);
      } else if (mNumUnit) {
        const val = Number(mNumUnit[1]) + bump * 2;
        fallback = `${val}${mNumUnit[2]}`;
      } else {
        fallback = `${right} `;
      }
      if (!out.includes(fallback)) out.push(fallback);
      bump++;
    }
    return out;
  }

  function genMathQ(k) {
    const rInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

    if (k === 'fraction_add') {
      const denPairs = [[2,3],[3,4],[2,5],[3,5],[4,5],[3,8],[5,6],[4,9],[6,8],[5,12],[4,6],[3,10]];
      const [b, d] = rnd(denPairs);
      const mode = rInt(1, 3);
      if (mode === 1) {
        // 異分母加法：故意放入「分子分母直接相加」、「忘記通分」、「只通分一邊」
        const a = rInt(1, b - 1), c = rInt(1, d - 1);
        const L = lcm(b, d);
        const right = fmtFrac(a * (L / b) + c * (L / d), L);
        const errDirect = fmtFrac(a + c, b + d); // 分子分母直接相加
        const errNoCommon = fmtFrac(a + c, Math.max(b, d)); // 忘記通分
        const errHalfScale = fmtFrac(a * (L / b) + c, L); // 只通分第一個分數
        return {
          type: 'mc',
          d: [`計算異分母分數加法「${a}/${b} ＋ ${c}/${d}」的結果（化為最簡分數）是多少？`, uniqueOpts(right, [errDirect, errNoCommon, errHalfScale])]
        };
      } else if (mode === 2) {
        // 異分母減法
        let a = rInt(1, b - 1), c = rInt(1, d - 1);
        if (a * d < c * b) { [a, b, c, d] = [c, d, a, b]; }
        if (a * d === c * b) a = Math.min(b - 1, a + 1);
        const L = lcm(b, d);
        const right = fmtFrac(a * (L / b) - c * (L / d), L);
        const errDirect = fmtFrac(Math.abs(a - c) || 1, Math.abs(b - d) || (b + d)); // 分子分母直接相減
        const errNoCommon = fmtFrac(Math.abs(a - c) || 1, Math.max(b, d)); // 忘記通分
        const errAddInstead = fmtFrac(a * (L / b) + c * (L / d), L); // 粗心看成加法
        return {
          type: 'mc',
          d: [`計算異分母分數減法「${a}/${b} － ${c}/${d}」的結果（化為最簡分數）是多少？`, uniqueOpts(right, [errDirect, errNoCommon, errAddInstead])]
        };
      } else {
        // 帶分數借位減法（陷阱：借位忘記整數減 1、或直接用大減小）
        const L = lcm(b, d);
        let a = 1, c = d - 1;
        if (a * (L / b) >= c * (L / d)) { a = 1; c = d - 1; }
        const w1 = rInt(4, 7), w2 = rInt(1, w1 - 2);
        const num1 = w1 * L + a * (L / b);
        const num2 = w2 * L + c * (L / d);
        const right = fmtFrac(num1 - num2, L);
        const errNoBorrow = `${w1 - w2} 又 ${fmtFrac(c * (L / d) - a * (L / b), L)}`; // 忘記借位直接反減
        const errAddInt = `${w1 + w2} 又 ${fmtFrac(Math.abs(num1 - num2) % L || 1, L)}`; // 整數部分誤相加
        const errDirect = `${w1 - w2} 又 ${fmtFrac(Math.abs(a - c) || 1, b + d)}`; // 分子分母直接加減
        return {
          type: 'mc',
          d: [`計算帶分數減法「${w1} 又 ${a}/${b} － ${w2} 又 ${c}/${d}」的答案是多少？（注意通分與借位）`, uniqueOpts(right, [errNoBorrow, errAddInt, errDirect])]
        };
      }
    }

    if (k === 'symmetry') {
      const subMode = rInt(1, 2);
      if (subMode === 1) {
        const shapes = [
          { name: '正三角形', axes: 3, svg: '<polygon points="150,22 225,132 75,132" fill="rgba(60,232,88,0.22)" stroke="#3ce858" stroke-width="2.5"/>', wrong: ['1 條', '6 條', '0 條'] },
          { name: '正方形', axes: 4, svg: '<rect x="95" y="25" width="110" height="110" fill="rgba(79,195,247,0.22)" stroke="#4fc3f7" stroke-width="2.5"/>', wrong: ['2 條', '8 條', '1 條'] },
          { name: '正五邊形', axes: 5, svg: '<polygon points="150,20 212,65 188,136 112,136 88,65" fill="rgba(186,104,200,0.22)" stroke="#ba68c8" stroke-width="2.5"/>', wrong: ['10 條', '1 條', '0 條'] },
          { name: '正六邊形', axes: 6, svg: '<polygon points="150,20 206,52 206,112 150,144 94,112 94,52" fill="rgba(255,213,79,0.22)" stroke="#ffd54f" stroke-width="2.5"/>', wrong: ['3 條', '12 條', '4 條'] },
          { name: '平行四邊形（非菱形、非長方形）', axes: 0, svg: '<polygon points="85,35 235,35 205,125 55,125" fill="rgba(255,94,126,0.22)" stroke="#ff5e7e" stroke-width="2.5"/>', wrong: ['2 條', '1 條', '4 條'] },
          { name: '長方形（非正方形）', axes: 2, svg: '<rect x="65" y="40" width="170" height="80" fill="rgba(77,208,225,0.22)" stroke="#4dd0e1" stroke-width="2.5"/>', wrong: ['4 條', '1 條', '0 條'] }
        ];
        const pick = rnd(shapes);
        return {
          type: 'mc',
          d: [`觀察下圖的「${pick.name}」，請問它總共有幾條對稱軸？`, uniqueOpts(`${pick.axes} 條`, pick.wrong), svgBox(pick.svg)]
        };
      } else {
        const half = rInt(3, 14);
        const full = half * 2;
        const svg = svgBox(`
          <line x1="150" y1="12" x2="150" y2="142" stroke="#ff5e7e" stroke-width="2.5" stroke-dasharray="5,4"/>
          <text x="150" y="154" fill="#ff5e7e" font-size="12" font-weight="bold" text-anchor="middle">對稱軸 L</text>
          <line x1="65" y1="76" x2="235" y2="76" stroke="#ffd400" stroke-width="2.2"/>
          <circle cx="65" cy="76" r="5" fill="#3ce858"/>
          <circle cx="235" cy="76" r="5" fill="#3ce858"/>
          <text x="65" y="60" fill="#3ce858" font-size="13" font-weight="bold" text-anchor="middle">對稱點 P</text>
          <text x="235" y="60" fill="#3ce858" font-size="13" font-weight="bold" text-anchor="middle">對稱點 Q</text>
          <text x="108" y="96" fill="#fff" font-size="13" font-weight="bold" text-anchor="middle">${half} cm</text>
          <text x="192" y="96" fill="#ffd400" font-size="13" font-weight="bold" text-anchor="middle">? cm</text>
        `);
        return {
          type: 'mc',
          d: [`下圖是一個線對稱圖形，點 P 與點 Q 互為對稱點。已知點 P 到對稱軸 L 的垂直距離是 ${half} 公分，請問線段 PQ 的總長度是多少公分？`,
            uniqueOpts(`${full} 公分`, [`${half} 公分`, `${half + 2} 公分`, `${half * 3} 公分`]), svg]
        };
      }
    }

    if (k === 'arithmetic') {
      const mode = rInt(1, 2);
      if (mode === 1) {
        // 先乘除後加減陷阱：A + B × C - D
        const a = rInt(15, 60), b = rInt(4, 12), c = rInt(3, 9), d = rInt(5, 25);
        const right = a + b * c - d;
        const errLeftToRight = (a + b) * c - d; // 由左往右算，忘記先乘除後加減！
        const errAddD = a + b * c + d; // 減號看成加號
        const errGroupRight = a + b * (c - 1);
        return {
          type: 'mc',
          d: [`計算四則混合算式「${a} ＋ ${b} × ${c} － ${d}」的正確答案是多少？（注意運算順序）`,
            uniqueOpts(`${right}`, [`${errLeftToRight}`, `${errAddD}`, `${errGroupRight}`])]
        };
      } else {
        // 乘法分配律：A × K + B × K（其中 A + B = 100）
        const a = rInt(23, 77);
        const b = 100 - a;
        const mult = rnd([19, 24, 36, 45, 63, 78, 84]);
        const right = 100 * mult;
        return {
          type: 'mc',
          d: [`善用乘法分配律計算「${a} × ${mult} ＋ ${b} × ${mult}」的答案是多少？`,
            uniqueOpts(`${right}`, [`${90 * mult}`, `${110 * mult}`, `${right + mult}`])]
        };
      }
    }

    if (k === 'area') {
      const shapeType = rInt(1, 3);
      if (shapeType === 1) {
        // 三角形面積（故意標出斜邊 s，陷阱：忘了除以 2、誤把斜邊當高）
        const b = rInt(4, 12) * 2;
        const h = rInt(5, 14);
        const s = h + rInt(2, 5);
        const right = (b * h) / 2;
        const svg = svgBox(`
          <polygon points="115,24 235,118 55,118" fill="rgba(60,232,88,0.22)" stroke="#3ce858" stroke-width="2.5"/>
          <line x1="115" y1="24" x2="115" y2="118" stroke="#ff5e7e" stroke-width="2.2" stroke-dasharray="4,4"/>
          <polyline points="115,108 125,108 125,118" fill="none" stroke="#ff5e7e" stroke-width="1.8"/>
          <text x="145" y="138" fill="#ffd400" font-size="13" font-weight="bold" text-anchor="middle">底 ＝ ${b} cm</text>
          <text x="122" y="78" fill="#ff8a65" font-size="12" font-weight="bold">高 ${h} cm</text>
          <text x="200" y="66" fill="#b8c2ff" font-size="11" font-weight="bold">斜邊 ${s} cm</text>
        `);
        return {
          type: 'mc',
          d: [`觀察下圖的三角形（底 ${b} 公分、高 ${h} 公分、斜邊 ${s} 公分），請問它的面積是多少平方公分？`,
            uniqueOpts(`${right} 平方公分`, [
              `${b * h} 平方公分`,
              `${Math.round((b * s) / 2)} 平方公分`,
              `${b + h + s} 平方公分`
            ]), svg]
        };
      } else if (shapeType === 2) {
        // 梯形面積（陷阱：忘了除以 2、誤用斜腰當高）
        const top = rInt(4, 10), bot = top + rInt(4, 10);
        const h = rInt(3, 8) * 2;
        const s = h + rInt(2, 4);
        const right = ((top + bot) * h) / 2;
        const svg = svgBox(`
          <polygon points="105,28 185,28 235,118 65,118" fill="rgba(255,213,79,0.22)" stroke="#ffd54f" stroke-width="2.5"/>
          <line x1="105" y1="28" x2="105" y2="118" stroke="#ff5e7e" stroke-width="2.2" stroke-dasharray="4,4"/>
          <polyline points="105,108 115,108 115,118" fill="none" stroke="#ff5e7e" stroke-width="1.8"/>
          <text x="145" y="20" fill="#fff" font-size="12" font-weight="bold" text-anchor="middle">上底 ${top} cm</text>
          <text x="150" y="138" fill="#ffd400" font-size="12" font-weight="bold" text-anchor="middle">下底 ${bot} cm</text>
          <text x="112" y="78" fill="#ff8a65" font-size="12" font-weight="bold">高 ${h} cm</text>
          <text x="216" y="72" fill="#b8c2ff" font-size="11" font-weight="bold">斜腰 ${s} cm</text>
        `);
        return {
          type: 'mc',
          d: [`觀察下圖的梯形（上底 ${top} 公分、下底 ${bot} 公分、高 ${h} 公分），請問它的面積是多少平方公分？`,
            uniqueOpts(`${right} 平方公分`, [
              `${(top + bot) * h} 平方公分`,
              `${Math.round(((top + bot) * s) / 2)} 平方公分`,
              `${Math.round((top * bot * h) / 2)} 平方公分`
            ]), svg]
        };
      } else {
        // 平行四邊形面積（陷阱：多除以 2、誤把斜邊當高）
        const b = rInt(7, 16), h = rInt(5, 12), s = h + rInt(2, 5);
        const right = b * h;
        const svg = svgBox(`
          <polygon points="82,28 238,28 198,118 42,118" fill="rgba(77,208,225,0.22)" stroke="#4dd0e1" stroke-width="2.5"/>
          <line x1="82" y1="28" x2="82" y2="118" stroke="#ff5e7e" stroke-width="2.2" stroke-dasharray="4,4"/>
          <polyline points="82,108 92,108 92,118" fill="none" stroke="#ff5e7e" stroke-width="1.8"/>
          <text x="120" y="138" fill="#ffd400" font-size="13" font-weight="bold" text-anchor="middle">底 ＝ ${b} cm</text>
          <text x="90" y="78" fill="#ff8a65" font-size="12" font-weight="bold">高 ${h} cm</text>
          <text x="224" y="78" fill="#b8c2ff" font-size="11" font-weight="bold">斜邊 ${s} cm</text>
        `);
        return {
          type: 'mc',
          d: [`觀察下圖的平行四邊形（底 ${b} 公分、高 ${h} 公分、斜邊 ${s} 公分），請問它的面積是多少平方公分？`,
            uniqueOpts(`${right} 平方公分`, [
              `${Math.round((b * h) / 2)} 平方公分`,
              `${b * s} 平方公分`,
              `${(b + s) * 2} 平方公分`
            ]), svg]
        };
      }
    }

    // k === 'solids'（柱體、錐體和球：看圖辨識面、頂點、邊數量）
    const isPrism = Math.random() < 0.55;
    const solidList = isPrism ? [
      { n: 3, name: '三角柱', svg: '<polygon points="110,25 190,25 150,52" fill="rgba(79,195,247,0.28)" stroke="#4fc3f7" stroke-width="2.2"/><polygon points="110,100 190,100 150,127" fill="rgba(79,195,247,0.14)" stroke="#4fc3f7" stroke-width="2.2"/><line x1="110" y1="25" x2="110" y2="100" stroke="#4fc3f7" stroke-width="2.2"/><line x1="190" y1="25" x2="190" y2="100" stroke="#4fc3f7" stroke-width="2.2"/><line x1="150" y1="52" x2="150" y2="127" stroke="#4fc3f7" stroke-width="2.2"/>' },
      { n: 4, name: '四角柱（長方體）', svg: '<rect x="90" y="45" width="90" height="75" fill="rgba(79,195,247,0.2)" stroke="#4fc3f7" stroke-width="2.2"/><polygon points="90,45 125,22 215,22 180,45" fill="rgba(255,212,0,0.22)" stroke="#4fc3f7" stroke-width="2.2"/><polygon points="180,45 215,22 215,97 180,120" fill="rgba(79,195,247,0.14)" stroke="#4fc3f7" stroke-width="2.2"/><line x1="125" y1="22" x2="125" y2="97" stroke="#4fc3f7" stroke-width="1.5" stroke-dasharray="4,4"/><line x1="90" y1="120" x2="125" y2="97" stroke="#4fc3f7" stroke-width="1.5" stroke-dasharray="4,4"/><line x1="125" y1="97" x2="215" y2="97" stroke="#4fc3f7" stroke-width="1.5" stroke-dasharray="4,4"/>' },
      { n: 5, name: '五角柱', svg: '<polygon points="150,18 205,36 185,58 115,58 95,36" fill="rgba(79,195,247,0.28)" stroke="#4fc3f7" stroke-width="2"/><polygon points="150,92 205,110 185,132 115,132 95,110" fill="rgba(79,195,247,0.14)" stroke="#4fc3f7" stroke-width="2"/><line x1="95" y1="36" x2="95" y2="110" stroke="#4fc3f7" stroke-width="2"/><line x1="115" y1="58" x2="115" y2="132" stroke="#4fc3f7" stroke-width="2"/><line x1="185" y1="58" x2="185" y2="132" stroke="#4fc3f7" stroke-width="2"/><line x1="205" y1="36" x2="205" y2="110" stroke="#4fc3f7" stroke-width="2"/><line x1="150" y1="18" x2="150" y2="92" stroke="#4fc3f7" stroke-width="1.4" stroke-dasharray="4,4"/>' },
      { n: 6, name: '六角柱', svg: '<polygon points="115,20 185,20 212,38 185,56 115,56 88,38" fill="rgba(79,195,247,0.28)" stroke="#4fc3f7" stroke-width="2"/><polygon points="115,94 185,94 212,112 185,130 115,130 88,112" fill="rgba(79,195,247,0.14)" stroke="#4fc3f7" stroke-width="2"/><line x1="88" y1="38" x2="88" y2="112" stroke="#4fc3f7" stroke-width="2"/><line x1="115" y1="56" x2="115" y2="130" stroke="#4fc3f7" stroke-width="2"/><line x1="185" y1="56" x2="185" y2="130" stroke="#4fc3f7" stroke-width="2"/><line x1="212" y1="38" x2="212" y2="112" stroke="#4fc3f7" stroke-width="2"/>' }
    ] : [
      { n: 3, name: '三角錐', svg: '<polygon points="150,20 90,115 210,115" fill="rgba(186,104,200,0.2)" stroke="#ba68c8" stroke-width="2.2"/><line x1="150" y1="20" x2="155" y2="92" stroke="#ba68c8" stroke-width="1.5" stroke-dasharray="4,4"/><line x1="90" y1="115" x2="155" y2="92" stroke="#ba68c8" stroke-width="1.5" stroke-dasharray="4,4"/><line x1="210" y1="115" x2="155" y2="92" stroke="#ba68c8" stroke-width="1.5" stroke-dasharray="4,4"/>' },
      { n: 4, name: '四角錐', svg: '<polygon points="150,18 85,115 175,128 215,95" fill="rgba(186,104,200,0.2)" stroke="#ba68c8" stroke-width="2.2"/><line x1="150" y1="18" x2="175" y2="128" stroke="#ba68c8" stroke-width="2.2"/><line x1="150" y1="18" x2="125" y2="85" stroke="#ba68c8" stroke-width="1.5" stroke-dasharray="4,4"/><line x1="85" y1="115" x2="125" y2="85" stroke="#ba68c8" stroke-width="1.5" stroke-dasharray="4,4"/><line x1="215" y1="95" x2="125" y2="85" stroke="#ba68c8" stroke-width="1.5" stroke-dasharray="4,4"/>' },
      { n: 5, name: '五角錐', svg: '<polygon points="150,18 90,95 115,125 185,125 210,95" fill="rgba(186,104,200,0.2)" stroke="#ba68c8" stroke-width="2.2"/><line x1="150" y1="18" x2="115" y2="125" stroke="#ba68c8" stroke-width="2.2"/><line x1="150" y1="18" x2="185" y2="125" stroke="#ba68c8" stroke-width="2.2"/><line x1="90" y1="95" x2="120" y2="78" stroke="#ba68c8" stroke-width="1.5" stroke-dasharray="4,4"/><line x1="120" y1="78" x2="180" y2="78" stroke="#ba68c8" stroke-width="1.5" stroke-dasharray="4,4"/><line x1="180" y1="78" x2="210" y2="95" stroke="#ba68c8" stroke-width="1.5" stroke-dasharray="4,4"/>' },
      { n: 6, name: '六角錐', svg: '<polygon points="150,18 86,96 112,126 188,126 214,96" fill="rgba(186,104,200,0.2)" stroke="#ba68c8" stroke-width="2.2"/><line x1="150" y1="18" x2="112" y2="126" stroke="#ba68c8" stroke-width="2.2"/><line x1="150" y1="18" x2="188" y2="126" stroke="#ba68c8" stroke-width="2.2"/><line x1="86" y1="96" x2="112" y2="76" stroke="#ba68c8" stroke-width="1.5" stroke-dasharray="4,4"/><line x1="112" y1="76" x2="188" y2="76" stroke="#ba68c8" stroke-width="1.5" stroke-dasharray="4,4"/><line x1="188" y1="76" x2="214" y2="96" stroke="#ba68c8" stroke-width="1.5" stroke-dasharray="4,4"/>' }
    ];
    const item = rnd(solidList);
    const n = item.n;
    const faces = isPrism ? n + 2 : n + 1;
    const verts = isPrism ? n * 2 : n + 1;
    const edges = isPrism ? n * 3 : n * 2;
    const askProp = rInt(1, 3);
    const svg = svgBox(item.svg + `<text x="150" y="150" fill="#ffd400" font-size="13" font-weight="bold" text-anchor="middle">${item.name}</text>`);
    if (askProp === 1) {
      return {
        type: 'mc',
        d: [`觀察下圖的立體形體「${item.name}」，請問它一共有幾個「面」？`,
          uniqueOpts(`${faces} 個面`, [`${isPrism ? n + 1 : n + 2} 個面`, `${n} 個面`, `${verts} 個面`]), svg]
      };
    } else if (askProp === 2) {
      return {
        type: 'mc',
        d: [`觀察下圖的立體形體「${item.name}」，請問它一共有幾個「頂點」？`,
          uniqueOpts(`${verts} 個頂點`, [`${isPrism ? n + 1 : n * 2} 個頂點`, `${faces} 個頂點`, `${edges} 個頂點`]), svg]
      };
    } else {
      return {
        type: 'mc',
        d: [`觀察下圖的立體形體「${item.name}」，請問它一共有幾條「邊」？`,
          uniqueOpts(`${edges} 條邊`, [`${isPrism ? n * 2 : n * 3} 條邊`, `${verts} 條邊`, `${n + 2} 條邊`]), svg]
      };
    }
  }




  global.BrawlModules.registerGenerator({
    id: 'math_g5_s1',
    match: (bankName) => bankName === 'g5_s1_math',
    chance: 0.75,
    generate: (k) => genMathQ(k)
  });
})(window);
