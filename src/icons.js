(() => {
  'use strict';

  const dialog = document.querySelector('.icon-show');
  const canvas = dialog.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || !dialog.showModal) return;

  const mix = (a, b, t) => a + (b - a) * t;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  function ease(x) {
    const t = clamp(x);
    return t * t * (3 - 2 * t);
  }

  function bind(selector, duration, still, draw) {
    const button = document.querySelector(selector);
    if (!button) return;
    const icon = button.querySelector('img');
    if (icon.naturalWidth) button.disabled = false;
    else
      icon.addEventListener(
        'load',
        () => {
          button.disabled = false;
        },
        { once: true },
      );
    button.addEventListener('click', (clickEvent) => {
      if (dialog.open) return;
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      const controller = new AbortController();
      const { signal } = controller;
      const rect = icon.getBoundingClientRect();
      dialog.classList.toggle('from-pointer', clickEvent.detail > 0);
      dialog.showModal();
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const dpr = Math.min(devicePixelRatio, 3, 2560 / Math.max(w, h));
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      const scale = Math.min(w / 400, h / 320, 2.6);
      icon.style.visibility = 'hidden';
      let raf, timer;
      function stop() {
        controller.abort();
        cancelAnimationFrame(raf);
        clearTimeout(timer);
        icon.style.removeProperty('visibility');
        dialog.close();
        canvas.width = 0;
      }
      for (const type of ['click', 'cancel']) dialog.addEventListener(type, stop, { signal });
      dialog.addEventListener(
        'keydown',
        (event) => {
          if (event.key === 'Tab') stop();
        },
        { signal },
      );
      const { scrollX, scrollY } = window;
      window.addEventListener(
        'scroll',
        () => {
          if (scrollX !== window.scrollX || scrollY !== window.scrollY) stop();
        },
        { signal },
      );
      for (const type of ['pagehide', 'orientationchange', 'resize']) window.addEventListener(type, stop, { signal });
      document.addEventListener('visibilitychange', stop, { signal });
      motion.addEventListener('change', stop, { signal });

      const start = performance.now();
      function tick(now) {
        const t = motion.matches ? still : Math.max(0, now - start) / 1000;
        if (t >= duration) return stop();
        const phase = Math.min(t, duration - t);
        const amount = ease(phase / 0.55);
        const art = ease((phase - 0.32) / 0.27);
        const size = mix(rect.width / 200, scale, amount);
        const x = mix(rect.left + rect.width / 2, w / 2, amount);
        const y = mix(rect.top + rect.height / 2, h / 2, amount);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.fillStyle = 'rgb(255 255 255 / ' + ease(phase / 0.3) + ')';
        ctx.fillRect(0, 0, w, h);
        ctx.translate(x, y);
        ctx.scale(size, size);
        if (art > 0) {
          ctx.save();
          ctx.globalAlpha = art;
          ctx.beginPath();
          const width = 100 + 96 * art;
          const height = 100 + 54 * art;
          ctx.roundRect(-width, -height, width * 2, height * 2, 18 * art);
          ctx.clip();
          draw(t);
          ctx.restore();
        }
        if (art < 1) {
          ctx.globalAlpha = 1 - art;
          ctx.drawImage(icon, -100, -100, 200, 200);
        }
        ctx.restore();
        if (motion.matches) timer = setTimeout(stop, 1800);
        else raf = requestAnimationFrame(tick);
      }
      tick(start);
    });
  }

  // 頭上の子はひと回りごとに体積が1/6になる。
  const ratio = Math.cbrt(1 / 6);
  const blue = ['#487ebb', '#4074ad', '#080973'];
  const cyan = ['#03bcbc', '#02acad', '#26358b'];
  const green = ['#04bd04', '#00ac0a', '#006019'];
  const colors = [blue, cyan, green];

  function figure(index, x, y, size, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    character(colors[index], 0, size, { center: 0, eye: -150 - y, distance: 1080 });
    ctx.restore();
  }

  function character([front, side, ink], bottom, size, camera) {
    const { center, eye, distance } = camera;
    // 原画の向きは45度。前後も左右も同じ倍率で投影する。
    const halfDiagonal = size * Math.SQRT1_2;
    function point(a, b, z = 0.5) {
      const k = distance / (distance - halfDiagonal * (z - a));
      return [center + halfDiagonal * (a + z) * k, eye + (bottom + size * (b - 1) - eye) * k];
    }
    function face(color, ...points) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const p of points) ctx.lineTo(...point(...p));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    const y = bottom - size;
    ctx.strokeStyle = ink;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.lineWidth = size * 0.032;
    if (eye > y) {
      for (const a of [-1.5, 0.5]) face(side, [a, 0], [a + 1, 0], [a + 1, 0, -0.5], [a, 0, -0.5]);
    }
    if (eye > bottom) face(side, [-0.5, 1], [0.5, 1], [0.5, 1, -0.5], [-0.5, 1, -0.5]);
    const hand = 0.92;
    const reach = 1;
    ctx.lineWidth = size * 0.016;
    face('#918845', [0.5, 0], [0.5, 0, 0.16], [hand, reach, 0.16], [hand, reach]);
    ctx.lineWidth = size * 0.032;
    face(side, [-0.5, 0], [-0.5, 1], [-0.5, 1, -0.5], [-0.5, 0, -0.5]);
    ctx.lineWidth = size * 0.016;
    face('#ffff8a', [-0.5, 0], [-0.5, 0, 0.16], [-hand, reach, 0.16], [-hand, reach]);
    ctx.lineWidth = size * 0.032;
    face(side, [-1.5, -1], [-1.5, 0], [-1.5, 0, -0.5], [-1.5, -1, -0.5]);
    if (eye < y - size) {
      ctx.lineWidth = size * 0.008;
      face(front, [-1.5, -1], [1.5, -1], [1.5, -1, -0.5], [-1.5, -1, -0.5]);
      ctx.lineWidth = size * 0.032;
    }
    face(front, [-1.5, -1], [1.5, -1], [1.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1], [-0.5, 0], [-1.5, 0]);
    ctx.lineWidth = size * 0.014;
    face('#bbbb5d', [-1.5, -0.79], [-1.5, -0.4], [-1.5, -0.4, 0.18], [-1.5, -0.79, 0.18]);
    for (const a of [-0.5, 0.1]) face('#bbbb5d', [a, 1, 0.72], [a + 0.4, 1, 0.72], [a + 0.4, 0.5, 0.72], [a, 0.5, 0.72]);
    for (const a of [-0.79, 0.79]) face(ink, [a - 0.085, -0.74], [a + 0.085, -0.74], [a + 0.085, -0.37], [a - 0.085, -0.37]);
    ctx.lineWidth = size * 0.044;
    ctx.beginPath();
    ctx.moveTo(...point(-0.24, -0.24));
    ctx.quadraticCurveTo(...point(0, -0.01), ...point(0.24, -0.24));
    ctx.stroke();
  }

  function badge(y, t) {
    const open = ease(t / 0.28);
    if (!open) return;
    ctx.save();
    ctx.translate(0, y);
    ctx.scale(open, open);
    ctx.fillStyle = '#15855b';
    ctx.beginPath();
    ctx.roundRect(-55, -23, 110, 46, 23);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AC', 0, 10);
    const spark = ease((t - 0.15) / 0.7);
    for (let i = 0; i < 12; i++) {
      ctx.save();
      const a = (i * Math.PI) / 6;
      const dir = i % 2 ? 1 : -1;
      ctx.translate(dir * (72 + 30 * spark + 17 * Math.cos(a)), 28 * Math.sin(a) * (1 + spark));
      ctx.rotate(a + 2 * t);
      ctx.scale(1 - spark, 1 - spark);
      ctx.fillStyle = ['#e55179', '#188ece', '#ffa00e'][i % 3];
      ctx.fillRect(-3, -5, 6, 10);
      ctx.restore();
    }
    ctx.restore();
  }

  function book(t) {
    // 表紙と各ページを背の周りで順に開く。
    const turn = ease((t - 0.75) / 0.73);
    ctx.save();
    ctx.translate(-53 * (1 - turn), 46);
    ctx.fillStyle = '#cedced';
    ctx.beginPath();
    ctx.ellipse(53 * (1 - turn), 74, 68 + 62 * turn, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    function sheet(width, color, lift = 0) {
      ctx.save();
      ctx.transform(width, -lift, 0, 1, 0, 0);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(48, -21, 106, -8);
      ctx.lineTo(106, 69);
      ctx.quadraticCurveTo(52, 55, 0, 76);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    for (const dir of [1, -1]) {
      if (dir === -1 && turn < 0.5) continue;
      ctx.save();
      ctx.scale(dir === 1 ? 1 : Math.cos(turn * Math.PI), 1);
      for (const [i, color] of ['#194e83', '#4886bd', '#dfebf7', '#b3cfe6', '#fffefd'].entries()) {
        if (i > 0) ctx.translate(0, -2.5);
        sheet(1, color);
      }
      ctx.fillStyle = '#27699e';
      if (dir === 1) {
        // 解説の挿絵
        ctx.strokeStyle = '#718eb4';
        ctx.lineWidth = 2;
        for (const [x, y] of [
          [32, 30],
          [78, 30],
        ]) {
          ctx.beginPath();
          ctx.moveTo(55, 7);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
        for (const [x, y] of [
          [55, 7],
          [32, 30],
          [78, 30],
        ]) {
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, 2 * Math.PI);
          ctx.fill();
        }
      } else {
        ctx.save();
        ctx.scale(-1, 1);
        ctx.font = 'bold 16px system-ui, sans-serif';
        ctx.fillText('解説', -90, 10);
        ctx.restore();
      }
      ctx.strokeStyle = '#b8cde3';
      ctx.lineWidth = 3;
      for (let y = dir === 1 ? 51 : 26; y < 55; y += 9) {
        ctx.beginPath();
        ctx.moveTo(16, y + 2);
        ctx.quadraticCurveTo(48, y - 5, 91, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    for (let i = 2; i >= 0; i--) {
      const a = ease((t - 0.75 - i * 0.18) / 0.73) * Math.PI;
      if (a === Math.PI) continue;
      ctx.save();
      ctx.translate(0, -10);
      const width = Math.cos(a);
      const lift = Math.sin(a) * 0.45;
      sheet(width, i === 0 ? '#215f99' : i === 1 ? '#d8e8fb' : '#edf6ff', lift);
      if (i === 0 && width > 0) {
        ctx.transform(width, -lift, 0, 1, 0, 0);
        ctx.fillStyle = '#fff3b7';
        ctx.font = 'bold 22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('解説', 53, 32);
        ctx.fillRect(21, 43, 64, 2);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function idea(t) {
    const light = ease((t - 2.81) / 0.32);
    if (!light) return;
    ctx.save();
    ctx.translate(128, -63 - light * 20);
    ctx.scale(light, light);
    const glow = ctx.createRadialGradient(0, 0, 14, 0, 0, 57);
    glow.addColorStop(0, '#ffd956');
    glow.addColorStop(1, '#ffe18a00');
    ctx.fillStyle = glow;
    ctx.fillRect(-57, -57, 114, 114);
    ctx.strokeStyle = '#ec980f';
    ctx.lineCap = 'round';
    ctx.lineWidth = 3;
    ctx.fillStyle = '#fff8a6';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0.8, Math.PI - 0.8, true);
    ctx.lineTo(-7, 22);
    ctx.lineTo(7, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#506988';
    ctx.fillRect(-7, 23, 14, 5);
    ctx.fillRect(-4, 29, 8, 4);
    for (let i = -3; i <= 3; i++) {
      const a = (i * Math.PI) / 5;
      const r = 35 + 2 * Math.cos(9 * t);
      ctx.beginPath();
      ctx.moveTo(25 * Math.sin(a), -25 * Math.cos(a));
      ctx.lineTo(r * Math.sin(a), -r * Math.cos(a));
      ctx.stroke();
    }
    ctx.restore();
  }

  function read(t) {
    ctx.fillStyle = '#edf5fd';
    ctx.fillRect(-196, -154, 392, 308);
    const open = ease((t - 0.57) / 0.94);
    const think = ease((t - 1.89) / 0.54);
    const spark = ease((t - 2.7) / 0.37);
    const bow = open + 0.6 * think;
    ctx.fillStyle = '#cbdced';
    for (const [x, y, size] of [
      [-130, 55, 40],
      [0, 44, 84],
      [130, 48, 24],
    ]) {
      ctx.beginPath();
      ctx.ellipse(x, y, size, 0.23 * size, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    figure(0, 0, 30 + bow * 5, 56, 0.035 * bow);
    figure(1, -130, 45 + bow * 5, 56 * ratio, 0.14 * bow);
    ctx.save();
    ctx.scale(-1, 1);
    figure(2, -130, 37 + bow * 5 - 22 * spark, 56 * ratio ** 2, 0.2 * bow * (1 - spark));
    ctx.restore();
    book(t);
    idea(t);
  }

  bind('.profile-icon', 5.09, 3.62, read);

  function snow(t) {
    const sky = ctx.createLinearGradient(0, -154, 0, 110);
    sky.addColorStop(0, '#4790c9');
    sky.addColorStop(1, '#daebff');
    ctx.fillStyle = sky;
    ctx.fillRect(-196, -154, 392, 308);
    ctx.fillStyle = '#f8fcff';
    ctx.beginPath();
    ctx.moveTo(-200, 60);
    ctx.quadraticCurveTo(-120, 28, 16, 72);
    ctx.quadraticCurveTo(158, 44, 200, 65);
    ctx.lineTo(200, 155);
    ctx.lineTo(-200, 155);
    ctx.fill();

    const fall = ease((t - 0.61) / 1.44);
    const shake = clamp((t - 2.06) / 0.61);
    const flight = clamp((t - 2.46) / 0.87);
    const spread = ease((t - 0.55) / 0.57);
    let bottom = 86;
    for (let i = 0; i < 3; i++) {
      const size = 55 * ratio ** i;
      const x = mix(7, [0, -132, 118][i], 1 - (1 - spread) ** 3);
      const y = mix(bottom, 83, spread) - spread * (1 - spread) * [0, 230, 304][i];
      bottom -= size * 2;
      const tilt = Math.sin(shake * Math.PI * 4) * (0.12 + i * 0.05);
      ctx.fillStyle = '#c9dff4';
      ctx.beginPath();
      ctx.ellipse(x, y + size * 0.1, size * 1.4, size * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      figure(i, x, y, size, tilt);

      // 頭に積もった雪は傾きに追従し、振り払った瞬間から放物線を描く。
      for (let j = -4; j <= 4; j++) {
        const ax = size * j * 0.3;
        const ay = -size * 2.03 - ax * 0.08;
        const sign = j < 0 ? -1 : 1;
        const a = flight > 0 ? (0.12 + i * 0.05) * Math.sin((0.4 / 0.61) * Math.PI * 4) : tilt;
        const dx = ax * Math.cos(a) - ay * Math.sin(a);
        const dy = ax * Math.sin(a) + ay * Math.cos(a);
        const distance = (130 + j * j * 4) * sign * flight;
        const rise = (350 + 60 * Math.cos(4 * j + i)) * flight - 480 * flight * flight;
        ctx.beginPath();
        ctx.arc(x + dx + distance, y + dy - rise, (0.165 * size + 3) * fall * (1 - flight), 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
      }
    }
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 78; i++) {
      const speed = 25 + (i % 5) * 11;
      const x = ((i * 151) % 420) - 210 + 9 * Math.sin(i + t);
      const y = ((i * i * 13 + speed * t) % 332) - 166;
      ctx.beginPath();
      ctx.arc(x, y, 1 + (i % 4) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    badge(-94, t - 3.02);
  }

  bind('button.logo-icon', 5.16, 3.68, snow);
})();
