// ===== 販売状態の設定（ここだけ直せば、ページ内のAmazonボタン全部が切り替わります） =====
// 時刻はすべて日本時間。見る人の端末の時刻設定には左右されません。
const SALE = {
  amazonUrl: 'https://www.amazon.co.jp/dp/B0HSQPVJ7K',
  releaseAt: '2026-12-26T00:00:00+09:00',   // 発売日。ここを過ぎると「予約」の表示が自動で消えます
  promoEndAt: '2027-01-04T00:00:00+09:00',  // 発売記念価格の終了（1月3日 23:59 まで）。過ぎると500円の表示が自動で消えます
  saleConfirmed: false,   // 12月26日、Amazonで販売開始と500円を確認したら true に
  regularPrice: '',       // 1月4日以降、Amazonで通常価格を確認したら '780円（税込）' のように入れる
  neutral: false          // true にすると、価格・予約・販売状態を一切言わない表示に固定（困ったとき用）
};
const audio = new Audio();
audio.preload = 'none';
let activeButton = null;
const status = document.querySelector('#audio-status');
let statusTimer;
function clearAudioState() {
  document.querySelectorAll('.audio-button').forEach(button => {
    button.classList.remove('is-playing');
    button.setAttribute('aria-pressed', 'false');
  });
  activeButton = null;
}
function audioError() {
  clearAudioState();
  status.textContent = '音声を再生できませんでした。もう一度タップしてください。';
  status.hidden = false;
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => { status.hidden = true; }, 6000);
}
document.querySelectorAll('.audio-button').forEach(button => {
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', async () => {
    if (activeButton === button && !audio.paused) { audio.pause(); clearAudioState(); return; }
    audio.pause(); clearAudioState(); status.hidden = true;
    activeButton = button;
    audio.src = `assets/${button.dataset.audio}.mp3`;
    button.classList.add('is-playing');
    button.setAttribute('aria-pressed', 'true');
    try { await audio.play(); } catch (error) { if (error.name !== 'AbortError') audioError(); }
  });
});
audio.addEventListener('ended', clearAudioState);
audio.addEventListener('error', audioError);
const feedback = document.querySelector('#quiz-feedback');
const explanation = document.querySelector('#quiz-explain');
document.querySelectorAll('[data-answer]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-answer]').forEach(choice => {
      choice.classList.remove('chosen', 'correct');
      choice.setAttribute('aria-pressed', String(choice === button));
    });
    const isCorrect = button.dataset.answer === 'sell';
    button.classList.add(isCorrect ? 'correct' : 'chosen');
    document.querySelector('[data-answer="sell"]').classList.add('correct');
    feedback.textContent = isCorrect ? '正解！ 耳で「わかった！」' : 'おしい！ 声の下がり方に注目。';
    feedback.hidden = false;
    explanation.hidden = false;
  });
});
document.querySelector('#quiz-reset').addEventListener('click', () => {
  audio.pause(); clearAudioState();
  feedback.hidden = true; explanation.hidden = true;
  document.querySelectorAll('[data-answer]').forEach(button => {
    button.classList.remove('chosen', 'correct'); button.setAttribute('aria-pressed', 'false');
  });
  document.querySelector('.quiz-play').focus();
});
const dialog = document.querySelector('#image-dialog');
document.querySelectorAll('.image-preview').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelector('#dialog-title').textContent = button.dataset.title;
    document.querySelector('#dialog-image').src = button.dataset.image;
    document.querySelector('#dialog-image').alt = button.querySelector('img').alt;
    dialog.showModal();
  });
});
document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  const r = dialog.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
});
const KP = 'Kindle+（旧 Kindle Unlimited）';
function salePhase(now) {
  if (SALE.neutral) return 'neutral';
  if (now < new Date(SALE.releaseAt)) return 'preorder';
  if (now < new Date(SALE.promoEndAt)) return SALE.saleConfirmed ? 'launch' : 'neutral';
  if (!SALE.saleConfirmed) return 'neutral';
  return SALE.regularPrice ? 'regular' : 'after';
}
const PROMO = '発売記念価格 500円（税込）｜2027年1月3日 23:59まで（日本時間）';
const SALE_TEXT = {
  preorder: { label: 'Amazonで予約する｜500円', sticky: '予約する｜500円', price: PROMO, hero: '発売記念価格は1月3日まで｜Kindle+ 対象',
              note: KP + '対象。会員は12月26日の発売後、追加料金なしで読めます。', release: '2026年12月26日（土）発売　予約受付中' },
  neutral:  { label: 'AmazonでKindle版を見る', sticky: 'Amazonで見る', price: '', hero: 'Kindle+ 対象', note: KP + '対象', release: '' },
  launch:   { label: 'AmazonでKindle版を見る', sticky: 'Amazonで見る', price: PROMO, hero: '発売記念価格 500円｜1月3日まで｜Kindle+ 対象',
              note: KP + '会員は追加料金なしで読めます。', release: '' },
  after:    { label: 'AmazonでKindle版を見る', sticky: 'Amazonで見る', price: '', hero: 'Kindle+ 対象',
              note: KP + '会員は追加料金なしで読めます。', release: '' },
  regular:  { label: 'AmazonでKindle版を見る', sticky: 'Amazonで見る', price: SALE.regularPrice, hero: SALE.regularPrice + '｜Kindle+ 対象',
              note: KP + '会員は追加料金なしで読めます。', release: '' }
};
function applySale() {
  const now = window.__LP_NOW ? new Date(window.__LP_NOW) : new Date();
  const phase = salePhase(now);
  const t = SALE_TEXT[phase];
  document.documentElement.dataset.sale = phase;
  const setText = (el, text) => { if (!el) return; el.textContent = text; el.hidden = !text; };
  // 価格の行は「｜」の位置でだけ折り返す
  const setParts = (el, text) => {
    if (!el) return; el.textContent = ''; el.hidden = !text;
    text.split('｜').forEach((part, i) => { const sp = document.createElement('span'); sp.textContent = (i ? '｜' : '') + part; el.appendChild(sp); });
  };
  document.querySelectorAll('[data-buy]').forEach(box => {
    const place = box.dataset.buy;
    const link = box.matches('a') ? box : box.querySelector('[data-buy-button]');
    link.href = SALE.amazonUrl;
    link.querySelector('[data-buy-label]').textContent = place === 'sticky' ? t.sticky : t.label;
    if (place === 'sticky') return;
    // 冒頭は1行にまとめる。ほかは「価格（ボタンの上）」と「会員向けの補足（ボタンの下）」
    setParts(box.querySelector('[data-buy-price]'), place === 'hero' ? '' : t.price);
    setText(box.querySelector('[data-buy-note]'), place === 'hero' ? t.hero : t.note);
  });
  setText(document.querySelector('[data-release-line]'), t.release);
  document.querySelectorAll('[data-preorder-only]').forEach(el => { el.hidden = phase !== 'preorder'; });
  return phase;
}
applySale();
// 開いたままのページでも、発売日と記念価格の終了をまたいだら表示を切り替える
setInterval(applySale, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) applySale(); });
const sticky = document.querySelector('#sticky-bar');
const hero = document.querySelector('.hero');
let pastHero = false;
const buyOnScreen = new Set();
const updateSticky = () => { sticky.hidden = !pastHero || buyOnScreen.size > 0; };
new IntersectionObserver(entries => {
  const e = entries[0];
  pastHero = !e.isIntersecting && e.boundingClientRect.bottom < 0;
  updateSticky();
}, { threshold: 0 }).observe(hero);
const buyObserver = new IntersectionObserver(entries => {
  for (const e of entries) { if (e.isIntersecting) buyOnScreen.add(e.target); else buyOnScreen.delete(e.target); }
  updateSticky();
}, { threshold: 0 });
document.querySelectorAll('div.buy, .conversation-demo, .quiz-card, #book').forEach(el => buyObserver.observe(el));
document.addEventListener('visibilitychange', () => { if (document.hidden) { audio.pause(); clearAudioState(); } });
