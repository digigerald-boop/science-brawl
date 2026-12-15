(function (global) {
  'use strict';
  if (!global.BrawlModules) return;

  global.BrawlModules.injectStyle('tw_map', `
    .tw-map-wrap { background: #0d1638; border: 3px solid var(--gold); border-radius: 14px; padding: 10px; display: grid; gap: 8px; justify-items: center; }
    .tw-map-svg { width: 100%; max-width: 320px; height: auto; display: block; user-select: none; }
    .map-pin { cursor: pointer; transition: transform .15s, filter .15s; }
    .map-pin:hover:not(.locked) { filter: brightness(1.25); }
    .map-pin.locked { cursor: default; }
    .map-legend-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; width: 100%; font-size: 13px; }
    .map-legend-item { background: rgba(10,6,28,.65); border: 2px solid var(--edge); border-radius: 8px; padding: 5px 8px; display: flex; align-items: center; gap: 6px; }
    .map-legend-item.is-right { border-color: #3ce858; background: #1e4d2b; color: #a8ff60; }
    .map-legend-item.is-wrong { border-color: #ff4d6d; background: #5a1f24; color: #ffb3a8; }
  `);

  global.BrawlModules.registerType('map', {
    getText: (q) => q.d.q,
    formatBook: (e) => {
      const tp = (e.d.pins || []).find(p => p.id === e.d.target);
      return {
        q: '🗺️ ' + e.d.q,
        ans: `正確地點：<b>${tp ? tp.label : ''}</b>`
      };
    },
    render: (ctx) => {
      const { $, area, q, setReveal, isFinished, finish, fail } = ctx;
      const d = q.d;
      const targetPin = d.pins.find(p => p.id === d.target) || d.pins[0];
      setReveal(`正確位置是 <b>${targetPin.code}：${targetPin.label}</b>。${d.why}`);
      area.append($(`<div class="q">${d.q}</div>`));
      area.append($('<p class="note">🗺️ 請直接點擊下方臺灣地圖上的 <b>A / B / C / D</b> 圓點作答！</p>'));

      let routeSvg = d.customRouteSvg || '';
      if (!routeSvg && d.route === 'zheng') {
        routeSvg = `
          <defs><marker id="arr-z" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 Z" fill="#ffd400"/></marker></defs>
          <path d="M12,150 Q24,178 34,190" fill="none" stroke="#ffd400" stroke-width="2.5" stroke-dasharray="5,3" marker-end="url(#arr-z)"/>
          <path d="M46,200 Q68,214 82,220" fill="none" stroke="#ffd400" stroke-width="2.5" stroke-dasharray="5,3" marker-end="url(#arr-z)"/>
          <text x="14" y="142" fill="#ffd400" font-size="10" font-weight="bold">金門出發</text>
        `;
      } else if (!routeSvg && d.route === 'dutch_north') {
        routeSvg = `
          <defs><marker id="arr-d" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,1 L9,5 L0,9 Z" fill="#ff8a65"/></marker></defs>
          <path d="M84,218 Q55,120 150,42 Q170,32 182,36" fill="none" stroke="#ff8a65" stroke-width="2.5" stroke-dasharray="5,4" marker-end="url(#arr-d)"/>
          <text x="48" y="116" fill="#ff8a65" font-size="10" font-weight="bold">1642 荷軍北上</text>
        `;
      }

      const wrap = $('<div class="tw-map-wrap"></div>');
      const svgEl = $(`<svg class="tw-map-svg" viewBox="0 0 280 340" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="280" height="340" rx="10" fill="#0b2545"/>
        <text x="24" y="28" fill="#4fc3f7" font-size="11" font-weight="bold">臺灣海峽</text>
        <text x="220" y="115" fill="#4fc3f7" font-size="11" font-weight="bold">太平洋</text>
        <text x="248" y="28" fill="#b8c2ff" font-size="12" font-weight="bold" text-anchor="middle">N ↑</text>
        <path d="M176,26 L194,32 L214,44 L202,64 L206,84 L196,120 L190,152 L178,198 L166,242 L150,276 L142,306 L130,312 L122,298 L112,272 L96,248 L84,222 L82,190 L88,162 L102,130 L118,96 L130,68 L146,46 L158,34 Z" fill="#2e6f40" stroke="#a8ff60" stroke-width="2.2"/>
        <path d="M188,68 Q166,130 152,205 Q142,255 134,292" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="3" stroke-linecap="round" stroke-dasharray="6,5"/>
        <circle cx="38" cy="196" r="7" fill="#2e6f40" stroke="#a8ff60" stroke-width="1.8"/>
        <circle cx="46" cy="204" r="4" fill="#2e6f40" stroke="#a8ff60" stroke-width="1.5"/>
        <circle cx="204" cy="256" r="4.5" fill="#2e6f40" stroke="#a8ff60" stroke-width="1.5"/>
        <circle cx="222" cy="284" r="6.5" fill="#2e6f40" stroke="#a8ff60" stroke-width="1.8"/>
        ${routeSvg}
      </svg>`);

      const legend = $('<div class="map-legend-grid" hidden></div>');
      const pinEls = {};
      d.pins.forEach(pin => {
        const gPin = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        gPin.setAttribute('class', 'map-pin');
        gPin.setAttribute('role', 'button');
        gPin.setAttribute('tabindex', '0');
        gPin.setAttribute('aria-label', `地圖位置 ${pin.code}`);
        gPin.innerHTML = `
          <circle cx="${pin.x}" cy="${pin.y}" r="14" fill="#ffd400" stroke="#09061c" stroke-width="3"/>
          <text x="${pin.x}" y="${pin.y + 5}" fill="#09061c" font-size="14" font-weight="900" text-anchor="middle">${pin.code}</text>
        `;
        const handleSelect = () => {
          if (isFinished()) return;
          Object.values(pinEls).forEach(el => el.classList.add('locked'));
          const rightCircle = pinEls[d.target].querySelector('circle');
          rightCircle.setAttribute('fill', '#3ce858');
          legend.hidden = false;
          legend.innerHTML = d.pins.map(x => {
            const cls = x.id === d.target ? 'is-right' : (x.id === pin.id ? 'is-wrong' : '');
            return `<div class="map-legend-item ${cls}"><b>${x.code}</b><span>${x.label}</span></div>`;
          }).join('');
          if (pin.id === d.target) {
            finish(`正確位置是 <b>${targetPin.code}（${targetPin.label}）</b>！${d.why}`);
          } else {
            const wrongCircle = gPin.querySelector('circle');
            wrongCircle.setAttribute('fill', '#ff4d6d');
            fail(`你點選的是 ${pin.code}（${pin.label}）。正確位置是 <b>${targetPin.code}（${targetPin.label}）</b>。${d.why}`);
          }
        };
        gPin.addEventListener('click', handleSelect);
        gPin.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); handleSelect(); }
        });
        svgEl.appendChild(gPin);
        pinEls[pin.id] = gPin;
      });

      wrap.append(svgEl, legend);
      area.append(wrap);
    }
  });
})(window);
