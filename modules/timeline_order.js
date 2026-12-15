(function (global) {
  'use strict';
  if (!global.BrawlModules) return;

  global.BrawlModules.injectStyle('timeline_order', `
    .order-list { display: grid; gap: 8px; }
    .order-card {
      display: flex; align-items: center; gap: 10px;
      background: #3d3bb5; border: 3px solid var(--edge); border-radius: 14px;
      padding: 10px 12px; box-shadow: 0 4px 0 var(--edge); cursor: grab;
      transition: transform .12s, border-color .15s, background .15s;
      user-select: none; touch-action: manipulation;
    }
    .order-card:active { cursor: grabbing; }
    .order-card.dragging { opacity: .45; transform: scale(.98); }
    .order-card.drag-over { border-color: var(--gold); background: #4d4bd6; }
    .order-card.right { background: #2f6e3b; border-color: #3ce858; cursor: default; }
    .order-card.wrong { background: #7a2d26; border-color: #ff4d6d; cursor: default; }
    .order-handle { font-size: 18px; color: var(--dim); flex: none; }
    .order-num {
      width: 28px; height: 28px; border-radius: 50%; background: var(--gold); color: #09061c;
      font-family: var(--font-display); font-size: 15px; font-weight: 900;
      display: grid; place-items: center; flex: none; border: 2px solid var(--edge);
    }
    .order-txt { flex: 1; font-size: 16px; line-height: 1.4; text-align: left; }
    .order-btns { display: flex; flex-direction: column; gap: 3px; flex: none; }
    .order-mv {
      background: #252759; border: 2px solid var(--edge); border-radius: 6px;
      color: #fff; font-size: 12px; padding: 2px 7px; line-height: 1.1; cursor: pointer;
    }
    .order-mv:hover:not(:disabled) { background: var(--gold); color: #09061c; }
    .order-mv:disabled { opacity: .3; cursor: not-allowed; }
  `);

  global.BrawlModules.registerType('order', {
    getText: (q) => q.d.q,
    formatBook: (e) => ({
      q: '⏳ ' + e.d.q,
      ans: `正確順序：<b>${(e.d.items || []).join(' → ')}</b>`
    }),
    render: (ctx) => {
      const { $, shuffle, area, q, setReveal, isFinished, finish, fail } = ctx;
      const d = q.d;
      const ansList = d.items;
      const ansText = ansList.map((t, i) => `${i + 1}. ${t}`).join(' → ');
      const revHtml = `正確時間軸順序：<div style="margin:4px 0;color:#ffe659"><b>${ansText}</b></div>${d.why}`;
      setReveal(revHtml);

      area.append($(`<div class="q">${d.q}</div>`));
      area.append($('<p class="note">⏳ 請「<b>拖曳卡片</b>」或點右側「<b>▲ / ▼</b>」將事件由早到晚（1 → ' + ansList.length + '）排好，再按下確認！</p>'));

      let cur = shuffle(ansList);
      if (ansList.length > 1 && cur.every((x, i) => x === ansList[i])) {
        [cur[0], cur[1]] = [cur[1], cur[0]];
      }

      const listEl = $('<div class="order-list"></div>');
      let dragIdx = null;

      const renderOrder = (locked = false) => {
        listEl.replaceChildren();
        cur.forEach((text, idx) => {
          let cls = 'order-card';
          if (locked) cls += (text === ansList[idx] ? ' right' : ' wrong');
          const card = $(`<div class="${cls}" draggable="${!locked}">
            <span class="order-handle" aria-hidden="true">☰</span>
            <span class="order-num">${idx + 1}</span>
            <span class="order-txt"></span>
            <div class="order-btns">
              <button type="button" class="order-mv" data-dir="-1" title="往上移" ${locked || idx === 0 ? 'disabled' : ''}>▲</button>
              <button type="button" class="order-mv" data-dir="1" title="往下移" ${locked || idx === cur.length - 1 ? 'disabled' : ''}>▼</button>
            </div>
          </div>`);
          card.querySelector('.order-txt').textContent = text;

          if (!locked) {
            card.addEventListener('dragstart', (ev) => {
              dragIdx = idx;
              card.classList.add('dragging');
              if (ev.dataTransfer) { ev.dataTransfer.effectAllowed = 'move'; ev.dataTransfer.setData('text/plain', String(idx)); }
            });
            card.addEventListener('dragover', (ev) => {
              ev.preventDefault();
              if (dragIdx !== null && dragIdx !== idx) card.classList.add('drag-over');
            });
            card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
            card.addEventListener('drop', (ev) => {
              ev.preventDefault();
              card.classList.remove('drag-over');
              if (dragIdx === null || dragIdx === idx) return;
              const [moved] = cur.splice(dragIdx, 1);
              cur.splice(idx, 0, moved);
              dragIdx = null;
              renderOrder(false);
            });
            card.addEventListener('dragend', () => {
              dragIdx = null;
              card.classList.remove('dragging');
            });
            card.querySelectorAll('.order-mv').forEach(mvBtn => {
              mvBtn.addEventListener('click', (ev) => {
                ev.stopPropagation();
                if (isFinished()) return;
                const dir = Number(mvBtn.dataset.dir);
                const ni = idx + dir;
                if (ni < 0 || ni >= cur.length) return;
                [cur[idx], cur[ni]] = [cur[ni], cur[idx]];
                renderOrder(false);
              });
            });
          }
          listEl.append(card);
        });
      };

      renderOrder(false);
      const subBtn = $('<button type="button" class="btn go" style="width:100%">✔ 確認時間軸順序</button>');
      subBtn.addEventListener('click', () => {
        if (isFinished()) return;
        subBtn.disabled = true;
        renderOrder(true);
        const allOk = cur.every((x, i) => x === ansList[i]);
        if (allOk) finish(`時間軸完全正確！${d.why}`);
        else fail(`順序不對喔！${revHtml}`);
      });
      area.append(listEl, subBtn);
    }
  });
})(window);
