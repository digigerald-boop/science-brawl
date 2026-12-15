(function (global) {
  'use strict';
  if (!global.BrawlModules) return;

  function genSciLabQ(k, { rnd }) {
    if (k === 'light_color') {
      const targets = [
        { name: '黃色光', rgb: [1, 1, 0], ansLabel: '開啟 紅光(R) ＋ 綠光(G)', why: '色光三原色中，紅光與綠光混合會產生明亮的「黃色光」喔！' },
        { name: '青色光（藍綠色）', rgb: [0, 1, 1], ansLabel: '開啟 綠光(G) ＋ 藍光(B)', why: '綠光與藍光混合會產生「青色光（Cyan）」！' },
        { name: '洋紅色光（品紅／紫紅）', rgb: [1, 0, 1], ansLabel: '開啟 紅光(R) ＋ 藍光(B)', why: '紅光與藍光混合會產生「洋紅色光（Magenta）」！' },
        { name: '白色光', rgb: [1, 1, 1], ansLabel: '同時開啟 紅(R) ＋ 綠(G) ＋ 藍(B)', why: '紅、綠、藍三種色光等量混合在一起，就會變成「白色光」喔！' }
      ];
      const t = rnd(targets);
      return {
        type: 'lab',
        d: {
          lab: 'rgb',
          q: `【互動實驗室】請開關下方的紅、綠、藍三盞色光燈，親手調出「${t.name}」！`,
          target: t.rgb,
          ansLabel: t.ansLabel,
          why: t.why
        }
      };
    }
    if (k === 'fire_safe') {
      const cases = [
        { q: '【互動滅火實驗】發生森林大火時，消防隊員在火勢前方砍伐樹木、開闢「防火線」。請問這招是移除燃燒三要素中的哪一個？', target: 'fuel', ansLabel: '移除「可燃物」', why: '砍掉樹木開闢防火線，是讓火失去可以繼續燒的「可燃物」！' },
        { q: '【互動滅火實驗】炒菜時油鍋不小心起火，媽媽立刻「蓋上鍋蓋」把火悶熄。請問這招是移除燃燒三要素中的哪一個？', target: 'o2', ansLabel: '移除「助燃物（氧氣）」', why: '蓋上鍋蓋能隔絕外界空氣，讓火失去「助燃物（氧氣）」而熄滅！' },
        { q: '【互動滅火實驗】紙箱堆起火燃燒，消防員架設水線「大量灑水降溫」。請問這招是移除燃燒三要素中的哪一個？', target: 'temp', ansLabel: '移除「達到燃點（降低溫度）」', why: '灑水會吸收大量熱能，讓溫度降到「燃點」以下，火就會熄滅！' },
        { q: '【互動滅火實驗】烤肉結束後，大家用「厚厚的砂土蓋住火炭」防止復燃。請問這招是移除燃燒三要素中的哪一個？', target: 'o2', ansLabel: '移除「助燃物（氧氣）」', why: '用砂土覆蓋可以阻斷空氣進入，隔絕「助燃物（氧氣）」！' },
        { q: '【互動滅火實驗】瓦斯爐起火時，第一時間「關掉瓦斯總開關」。請問這招是移除燃燒三要素中的哪一個？', target: 'fuel', ansLabel: '移除「可燃物」', why: '關閉瓦斯開關能切斷燃料來源，也就是移除了「可燃物」！' }
      ];
      const c = rnd(cases);
      return {
        type: 'lab',
        d: { lab: 'fire', q: c.q, target: c.target, ansLabel: c.ansLabel, why: c.why }
      };
    }
    return null;
  }

  global.BrawlModules.registerGenerator({
    id: 'sci_lab_g5_s1',
    match: (bankName, k) => bankName === 'g5_s1_science' && (k === 'light_color' || k === 'fire_safe'),
    chance: 0.35,
    generate: genSciLabQ
  });

  global.BrawlModules.registerType('lab', {
    getText: (q) => q.d.q,
    formatBook: (e) => ({
      q: '🧪 ' + e.d.q,
      ans: `實驗正解：<b>${e.d.ansLabel}</b>`
    }),
    render: (ctx) => {
      const { $, area, q, setReveal, isFinished, finish, fail } = ctx;
      const d = q.d;
      setReveal(`實驗正解：<b>${d.ansLabel}</b>。${d.why}`);
      area.append($(`<div class="q">${d.q}</div>`));

      if (d.lab === 'rgb') {
        const st = [0, 0, 0];
        const stage = $('<div style="background:#09061c;border:3px solid var(--edge);border-radius:14px;padding:16px;text-align:center;display:grid;gap:12px;justify-items:center"></div>');
        const bulb = $('<div style="width:110px;height:110px;border-radius:50%;border:4px solid #fff;background:#111;display:grid;place-items:center;font-size:15px;font-weight:900;transition:all .2s;box-shadow:none">🌑 關燈中</div>');
        const btnRow = $('<div class="row" style="justify-content:center"></div>');
        const labels = [['🔴 紅光 (R)', '#ff3b30'], ['🟢 綠光 (G)', '#3ce858'], ['🔵 藍光 (B)', '#3b9eff']];
        const updateBulb = () => {
          const [r, g, b] = st;
          const col = `rgb(${r ? 255 : 0},${g ? 255 : 0},${b ? 255 : 0})`;
          const names = { '000': '🌑 關燈中', '100': '🔴 紅光', '010': '🟢 綠光', '001': '🔵 藍光', '110': '🟡 黃光', '011': '🩵 青光', '101': '🩷 洋紅光', '111': '⚪ 白光' };
          const key = `${r}${g}${b}`;
          bulb.style.background = key === '000' ? '#111' : col;
          bulb.style.color = (key === '110' || key === '011' || key === '111' || key === '010') ? '#09061c' : '#fff';
          bulb.style.boxShadow = key === '000' ? 'none' : `0 0 28px ${col}`;
          bulb.textContent = names[key];
        };
        labels.forEach(([txt, hex], idx) => {
          const tb = $(`<button type="button" class="choice" style="min-width:110px;text-align:center;opacity:.6">${txt}：關</button>`);
          tb.addEventListener('click', () => {
            if (isFinished()) return;
            st[idx] = st[idx] ? 0 : 1;
            tb.style.background = st[idx] ? hex : '#4d4bd6';
            tb.style.color = (st[idx] && idx === 1) ? '#09061c' : '#fff';
            tb.style.opacity = st[idx] ? '1' : '.6';
            tb.textContent = `${txt}：${st[idx] ? '開' : '關'}`;
            updateBulb();
          });
          btnRow.append(tb);
        });
        const subBtn = $('<button type="button" class="btn go" style="width:100%">✔ 送出混色實驗結果</button>');
        subBtn.addEventListener('click', () => {
          if (isFinished()) return;
          subBtn.disabled = true;
          const ok = st[0] === d.target[0] && st[1] === d.target[1] && st[2] === d.target[2];
          if (ok) finish(`${d.ansLabel}！${d.why}`);
          else fail(`實驗正解是「<b>${d.ansLabel}</b>」。${d.why}`);
        });
        stage.append(bulb, btnRow, subBtn);
        area.append(stage);
      } else {
        let removed = null;
        const stage = $('<div style="background:#09061c;border:3px solid var(--edge);border-radius:14px;padding:16px;text-align:center;display:grid;gap:12px"></div>');
        const fireBox = $('<div style="font-size:44px;line-height:1.2">🔥🔥🔥<div style="font-size:13px;color:#ff8a65">請點擊下方「要移除」的燃燒要素來滅火！</div></div>');
        const opts = [
          { id: 'fuel', label: '🪵 可燃物' },
          { id: 'o2',   label: '💨 助燃物（氧氣）' },
          { id: 'temp', label: '🌡️ 達到燃點（溫度）' }
        ];
        const cardRow = $('<div class="choices"></div>');
        const subBtn = $('<button type="button" class="btn go" disabled>請先點選要移除的要素</button>');
        opts.forEach(o => {
          const cbBtn = $(`<button type="button" class="choice" style="text-align:center">${o.label}</button>`);
          cbBtn.addEventListener('click', () => {
            if (isFinished()) return;
            removed = o.id;
            [...cardRow.querySelectorAll('.choice')].forEach(x => { x.style.opacity = '1'; x.style.borderColor = 'var(--edge)'; x.style.textDecoration = 'none'; });
            cbBtn.style.opacity = '0.45';
            cbBtn.style.borderColor = '#ff5e7e';
            cbBtn.style.textDecoration = 'line-through';
            fireBox.innerHTML = `💨✨<div style="font-size:14px;color:#6bf57e">已嘗試移除「${o.label}」！</div>`;
            subBtn.disabled = false;
            subBtn.textContent = `✔ 確認移除「${o.label}」來滅火`;
          });
          cardRow.append(cbBtn);
        });
        subBtn.addEventListener('click', () => {
          if (isFinished() || !removed) return;
          subBtn.disabled = true;
          if (removed === d.target) finish(`${d.ansLabel}！${d.why}`);
          else fail(`實驗正解是「<b>${d.ansLabel}</b>」。${d.why}`);
        });
        stage.append(fireBox, cardRow, subBtn);
        area.append(stage);
      }
    }
  });
})(window);
