/* =========================================================
   翻页数字牌：每个数字由 4 片组成
   静态上半片 / 静态下半片 / 翻转上半页 / 翻转下半页
   ========================================================= */
class FlipDigit {
  constructor(parent, value = '0') {
    const el = document.createElement('div');
    el.className = 'digit';
    el.innerHTML =
      '<div class="half top"><span>0</span></div>' +
      '<div class="half bottom"><span>0</span></div>' +
      '<div class="flap flap-top"><span>0</span></div>' +
      '<div class="flap flap-bottom"><span>0</span></div>';

    this.el = el;
    this.top = el.querySelector('.half.top span');
    this.bottom = el.querySelector('.half.bottom span');
    this.flapTop = el.querySelector('.flap-top span');
    this.flapBottom = el.querySelector('.flap-bottom span');
    this.value = String(value);
    this.timer = null;

    this.top.textContent = this.value;
    this.bottom.textContent = this.value;
    parent.appendChild(el);
  }

  set(v, animate = true) {
    v = String(v);
    if (v === this.value) return;

    if (!animate) {
      this.value = v;
      this.top.textContent = v;
      this.bottom.textContent = v;
      return;
    }

    const old = this.value;
    this.value = v;

    clearTimeout(this.timer);
    this.el.classList.remove('flipping');
    void this.el.offsetWidth; // 强制重排，让动画可重新触发

    // 上页翻走时露出新上半片；下页落下前仍显示旧下半片
    this.top.textContent = v;
    this.bottom.textContent = old;
    this.flapTop.textContent = old;
    this.flapBottom.textContent = v;

    this.el.classList.add('flipping');
    this.timer = setTimeout(() => {
      this.bottom.textContent = v;
      this.el.classList.remove('flipping');
    }, 580);
  }
}

/* ===================== 状态与元素 ===================== */
const titleEl = document.getElementById('title');
const nowEl = document.getElementById('nowTime');
const digitSets = { days: [], hours: [], minutes: [], seconds: [] };

function buildDigits(key, count) {
  const box = document.querySelector('[data-unit="' + key + '"] .digits');
  box.innerHTML = '';
  const list = [];
  for (let i = 0; i < count; i++) list.push(new FlipDigit(box, '0'));
  return list;
}

function pad(n, len) {
  return String(n).padStart(len, '0');
}

/* ===================== 时间计算 ===================== */
// 目标：下一个 1 月 1 日 00:00:00（本地时间），到点后自动顺延到下一年
function getNextNewYear(now) {
  return new Date(now.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
}

let target = getNextNewYear(new Date());
let celebrating = false;
let celebrateTimer = null;

function updateTargetLabels() {
  const y = target.getFullYear();
  titleEl.classList.remove('celebrate');
  titleEl.innerHTML = '距离 <b id="targetYear">' + y + '</b> 新年还有';
}

// 只显示 时:分:秒
function updateNowTime(now) {
  const p = n => String(n).padStart(2, '0');
  nowEl.textContent = p(now.getHours()) + ':' + p(now.getMinutes()) + ':' + p(now.getSeconds());
  nowEl.setAttribute('datetime', now.toISOString());
}

function setDigits(key, text) {
  const set = digitSets[key];
  for (let i = 0; i < set.length; i++) {
    set[i].set(text[i] || '0');
  }
}

function enterCelebrate() {
  celebrating = true;
  const y = target.getFullYear();
  titleEl.innerHTML = '<b>' + y + '</b> 新年快乐';
  titleEl.classList.add('celebrate');

  // 庆祝 10 秒后，自动开启下一年倒计时
  clearTimeout(celebrateTimer);
  celebrateTimer = setTimeout(() => {
    celebrating = false;
    target = getNextNewYear(new Date());
    updateTargetLabels();
    const days = Math.floor((target - new Date()) / 86400000);
    const len = Math.max(2, String(Math.max(0, days)).length);
    if (len !== digitSets.days.length) {
      digitSets.days = buildDigits('days', len);
    }
  }, 10000);
}

function render() {
  const now = new Date();
  updateNowTime(now);

  let ms = target - now;
  if (ms <= 0) {
    if (!celebrating) enterCelebrate();
    ms = 0;
  }

  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;

  // 天数超过 99 天时自动扩成 3 位
  const dayLen = Math.max(2, String(days).length);
  if (dayLen !== digitSets.days.length) {
    digitSets.days = buildDigits('days', dayLen);
  }

  setDigits('days', pad(days, digitSets.days.length));
  setDigits('hours', pad(hours, 2));
  setDigits('minutes', pad(minutes, 2));
  setDigits('seconds', pad(seconds, 2));
}

/* ===================== 启动 ===================== */
/* 对齐到整秒再刷新：翻页永远准点在 0 毫秒发生，不会忽快忽慢 */
let tickTimer = null;
function scheduleTick() {
  clearTimeout(tickTimer);
  const ms = Date.now() % 1000;
  tickTimer = setTimeout(() => {
    render();
    scheduleTick();
  }, 1000 - ms + 6);
}

(function init() {
  const now = new Date();
  target = getNextNewYear(now);
  updateTargetLabels();
  updateNowTime(now);

  const days = Math.floor((target - now) / 86400000);
  digitSets.days = buildDigits('days', Math.max(2, String(Math.max(0, days)).length));
  digitSets.hours = buildDigits('hours', 2);
  digitSets.minutes = buildDigits('minutes', 2);
  digitSets.seconds = buildDigits('seconds', 2);

  render();
  scheduleTick();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      render();
      scheduleTick();
    }
  });
})();
