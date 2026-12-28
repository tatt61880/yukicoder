(function () {
  'use strict';

  const header = document.querySelector('header');
  const title = document.getElementById('page-title');

  // 一覧ではアニメーション用のボタンを残し、詳細では一覧へのリンクにする。
  const problemId = new URLSearchParams(location.search).get('no');
  if (problemId !== null) {
    const button = header.querySelector('.logo-icon');
    const icon = button.querySelector('img');
    const link = document.createElement('a');
    link.className = button.className;
    link.href = '?' + new URLSearchParams({ list: problemId });
    link.title = '問題一覧に戻る';
    icon.alt = link.title;
    link.append(icon);
    button.replaceWith(link);
  }

  // 折り返しや文字の拡大時にも、フォーカス先がヘッダーに隠れないようにする。
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--header-height', `${header.offsetHeight}px`);
  }).observe(header);

  function updateTitleLink() {
    title.toggleAttribute('href', window.scrollY > 0);
  }
  updateTitleLink();
  window.addEventListener('scroll', updateTitleLink);
  window.addEventListener('pageshow', updateTitleLink);
  title.addEventListener('click', (event) => {
    if (!title.hasAttribute('href') || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.scrollTo({ top: 0 });
  });
})();
