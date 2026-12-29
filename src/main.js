(function () {
  'use strict';

  const pageTitle = 'tatt61880によるyukicoderでのACコード';

  document.addEventListener('DOMContentLoaded', onloadApp);
  document.addEventListener('focusin', revealFocus);
  return;
  // ==========================================================================

  function revealFocus(event) {
    const target = event.target;
    if (!target.matches(':focus-visible')) return;

    // 横にスクロールした後のTab移動で、リンクやボタンの一部だけが見える場合がある。
    const { left, right } = target.getBoundingClientRect();
    if (left < 0 || right > document.documentElement.clientWidth) {
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  async function onloadApp() {
    const urlQueryParams = analyzeUrl();
    const baseUrl = urlQueryParams.baseUrl;
    const problemId = urlQueryParams.problemId;

    const contentsElem = document.getElementById('contents-data');
    if (contentsElem === null) {
      console.error('Error! #contents-data === null');
      return;
    }

    if (problemId === null) {
      appendLoadingMessage(contentsElem);
      await appendAcList(contentsElem, baseUrl);
    } else {
      // 「戻る」で同じ詳細を再表示しても、その履歴に保存した一覧の条件を使う。
      restoreListSettings(problemId);
      const logo = document.querySelector('a.logo-icon');
      const current = document.querySelector('.breadcrumbs [aria-current]');
      const listLink = createInternalLink(logo.href, current.textContent);
      const item = document.createElement('li');
      item.append(listLink);
      current.parentElement.before(item);
      current.textContent = /^\d{1,8}$/.test(problemId) ? `No.${problemId}` : '問題詳細';

      for (const link of [logo, listLink]) {
        link.addEventListener('click', (event) => {
          if (isSameTabClick(event)) passListSettings(problemId);
        });
      }
      await appendSubmissionInfo(contentsElem, baseUrl, problemId);
    }
  }

  function appendLoadingMessage(contentsElem) {
    const loadingMessage = document.createElement('p');
    loadingMessage.id = 'loading-message';
    loadingMessage.textContent = '提出データを読み込み中です。';

    contentsElem.append(loadingMessage);
  }

  function saveHistoryValues(values) {
    try {
      history.replaceState({ ...history.state, ...values }, '');
    } catch {
      // 閲覧履歴を更新できない場合もリンクや表示設定の操作を妨げない。
    }
  }

  function isSameTabClick(event) {
    return !event.defaultPrevented && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey;
  }

  // sessionStorage は同じタブの次のページへ条件を渡すときだけ使い、受け取った条件は各ページの履歴に残す。
  function passListSettings(problemId) {
    const { sortKey, sortDirection, editorialOnly } = history.state ?? {};
    try {
      sessionStorage.setItem('yukicoderList', JSON.stringify({ problemId, sortKey, sortDirection, editorialOnly }));
    } catch {
      // 保存できなくても問題番号から該当行に移動できる。
    }
  }

  function restoreListSettings(problemId, editorialIds = null) {
    try {
      const saved = JSON.parse(sessionStorage.getItem('yukicoderList'));
      sessionStorage.removeItem('yukicoderList');
      if (saved?.problemId !== problemId) return;
      const { sortKey, sortDirection, editorialOnly } = saved;
      saveHistoryValues({ sortKey, sortDirection, editorialOnly: editorialOnly && (editorialIds === null || editorialIds.has(problemId)) });
    } catch {
      // 表示条件を読み込めない場合は通常の一覧を使う。
    }
  }

  function bindListPosition(tbody, tablePager) {
    tbody.addEventListener('click', (event) => {
      if (!isSameTabClick(event)) return;

      const link = event.target.closest('a:not([target])');
      if (link === null) return;

      const top = link.getBoundingClientRect().top;
      const column = link.closest('td').cellIndex;
      saveHistoryValues({ listPosition: { beginIndex: tablePager.getBeginIndex(), href: link.href, column, top } });

      passListSettings(new URL(link.href).searchParams.get('no'));
    });

    // 一覧を再構築した場合と、ブラウザーがページ全体を復元した場合の両方に対応する。
    restorePosition();
    window.addEventListener('pageshow', (event) => {
      if (event.persisted) restorePosition();
    });

    function restorePosition() {
      const saved = history.state?.listPosition;
      if (!saved) return;
      saveHistoryValues({ listPosition: null });
      if (saved.beginIndex !== tablePager.getBeginIndex() || !Number.isFinite(saved.top)) return;

      const link = Array.from(tbody.querySelectorAll('a:not([target])')).find(
        (a) => a.href === saved.href && a.closest('td').cellIndex === saved.column,
      );
      if (!link) return;

      requestAnimationFrame(() => {
        if (!link.isConnected) return;
        link.focus({ preventScroll: true });
        const { top, height } = link.getBoundingClientRect();
        const headerBottom = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
        if (saved.top < headerBottom || saved.top + height > window.innerHeight) {
          link.scrollIntoView({ block: 'center', inline: 'nearest' });
        } else {
          window.scrollBy(0, top - saved.top);
        }
      });
    }
  }

  function takeListProblemId(editorialIds) {
    const url = new URL(location.href);
    const problemId = url.searchParams.get('list');
    if (problemId === null) return null;

    restoreListSettings(problemId, editorialIds);

    // 以降のページ切り替えや「戻る」では履歴の位置を優先する。
    url.searchParams.delete('list');
    try {
      history.replaceState(history.state, '', url);
    } catch {
      // URLを変更できない環境でも該当する問題を表示する。
    }
    return problemId;
  }

  // ACコード一覧
  async function appendAcList(contentsElem, baseUrl) {
    const submissionsList = await getSubmissionsList(baseUrl);

    if (submissionsList === null) {
      const p = document.createElement('p');
      p.className = 'data-load-error';
      p.textContent = '提出データの読み込みに失敗しました。';
      contentsElem.replaceChildren(p);
      return;
    }

    contentsElem.replaceChildren();

    // 公開時に md のファイル名から生成した一覧を使い、問題ごとの通信を避ける。
    const editorialIds = new Set(document.getElementById('contents').dataset.editorials?.split(',').filter(Boolean));
    const listProblemId = takeListProblemId(editorialIds);
    const editorialOnly = document.createElement('input');
    editorialOnly.type = 'checkbox';
    if (editorialIds.size > 0) {
      const label = document.createElement('label');
      label.className = 'option-label';
      label.append(editorialOnly, '解説のある問題のみ表示');
      contentsElem.appendChild(label);
      editorialOnly.checked = history.state?.editorialOnly === true;
      editorialOnly.addEventListener('change', () => {
        saveHistoryValues({ editorialOnly: editorialOnly.checked });
        resetSubmissionTable();
      });
    }

    const tablePager = window.TablePager.create(contentsElem, {
      storageKey: 'problemPageSize',
      itemName: '問',
      pageSizeOptions: [
        { value: '10', text: '10問' },
        { value: '20', text: '20問' },
        { value: '50', text: '50問' },
        { value: 'all', text: '全件' },
      ],
    });

    const submissions = submissionsList.map(([problemId, submitId, language, , , title]) => ({
      problemId,
      submitId,
      language,
      title: decodeHtmlEntities(title).replace(/^No\.\d+ /, ''),
    }));

    const collator = new Intl.Collator('ja', { numeric: true });
    const compareNumber = (a, b) => a.problemId - b.problemId;
    const tableSort = window.TableSort.create({
      defaultKey: history.state?.sortKey ?? 'problemId',
      defaultDirection: history.state?.sortDirection ?? 'asc',
      compareMap: {
        submitId: (a, b) => a.submitId - b.submitId,
        language: (a, b) => collator.compare(a.language, b.language) || compareNumber(a, b),
        problemId: compareNumber,
        title: (a, b) => collator.compare(a.title, b.title) || compareNumber(a, b),
      },
    });

    const totalNum = document.createElement('p');
    totalNum.id = 'total-num';
    contentsElem.appendChild(totalNum);

    const table = document.createElement('table');
    table.className = 'main-table';
    contentsElem.appendChild(table);

    const thead = document.createElement('thead');
    table.appendChild(thead);

    const tr = thead.insertRow();

    for (const [key, label] of [
      ['submitId', '提出ID'],
      ['language', '言語'],
      ['problemId', '問題番号'],
      ['title', '問題タイトル'],
    ]) {
      const th = document.createElement('th');
      tr.appendChild(th);
      tableSort.setHeaderButton(th, key, label, onSortChange);
    }

    const tbody = document.createElement('tbody');
    table.appendChild(tbody);

    let sortedSubmissions;
    tablePager.setOnChange(renderSubmissionTable);
    updateSubmissionList(listProblemId);
    bindListPosition(tbody, tablePager);

    function updateSubmissionList(targetId = null) {
      const items = editorialOnly.checked ? submissions.filter(({ problemId }) => editorialIds.has(String(problemId))) : submissions;
      sortedSubmissions = tableSort.sortItems(items);
      totalNum.textContent = editorialOnly.checked
        ? `解説あり ${items.length}問（全${submissions.length}問）`
        : `全${submissions.length}問`;
      const index = targetId === null ? -1 : sortedSubmissions.findIndex(({ problemId }) => String(problemId) === targetId);
      if (index >= 0) tablePager.moveToIndex(index);
      renderSubmissionTable();
      if (index >= 0) {
        const row = tbody.rows[index - tablePager.getBeginIndex()];
        const link = row.querySelector('a:not([target])');
        link.focus({ preventScroll: true });
        link.scrollIntoView({ block: 'center', inline: 'nearest' });
      }
    }

    function renderSubmissionTable() {
      tbody.replaceChildren();
      tablePager.update(sortedSubmissions.length);
      const beginIndex = tablePager.getBeginIndex();
      const endIndex = tablePager.getEndIndex(sortedSubmissions.length);

      for (const { problemId, submitId, language, title } of sortedSubmissions.slice(beginIndex, endIndex)) {
        const tr = tbody.insertRow();
        appendExternalLink(tr.insertCell(), null, `https://yukicoder.me/submissions/${submitId}`, String(submitId));
        tr.insertCell().textContent = language;

        const url = `?no=${problemId}`;
        tr.insertCell().appendChild(createInternalLink(url, `No.${problemId}`));
        const titleCell = tr.insertCell();
        titleCell.appendChild(createInternalLink(url, title.trim() ? title : '（空白）'));
        if (editorialIds.has(String(problemId))) {
          const badge = document.createElement('span');
          badge.className = 'editorial-badge';
          badge.textContent = '解説あり';
          titleCell.appendChild(badge);
        }
      }
    }

    function onSortChange(sortKey, sortDirection) {
      saveHistoryValues({ sortKey, sortDirection });
      resetSubmissionTable();
    }

    function resetSubmissionTable() {
      tablePager.moveToFirstPage();
      updateSubmissionList();
    }
  }

  function decodeHtmlEntities(text) {
    if (!text.includes('&')) return text;
    const textarea = document.createElement('textarea');
    textarea.innerHTML = text;
    return textarea.value;
  }

  // 提出内容
  async function appendSubmissionInfo(contentsElem, baseUrl, problemId) {
    // 表示位置だけ先に決め、通信が終わったものから表示する。
    const h2 = document.createElement('h2');
    h2.textContent = `No.${problemId}`;
    contentsElem.replaceChildren(h2);
    appendExternalLink(contentsElem, '問題リンク: ', getProblemUrl(problemId));

    const editorialElem = document.createElement('div');
    editorialElem.className = 'editorial';
    const submissionElem = document.createElement('div');
    const codeElem = document.createElement('div');
    contentsElem.append(editorialElem, submissionElem, codeElem);
    appendLoadingMessage(codeElem);

    await Promise.all([
      getTitle(baseUrl, problemId).then((title) => {
        if (title !== null) h2.textContent = decodeHtmlEntities(title);
        document.title = `${h2.textContent} - ${pageTitle}`;
      }),
      getSubmissionUrl(baseUrl, problemId).then((url) => {
        appendExternalLink(submissionElem, '提出リンク: ', url);
      }),
      appendSourceCode(codeElem, baseUrl, problemId),
      appendEditorial(editorialElem, baseUrl, problemId),
    ]);
  }

  // 詳細ページで必要になったファイルだけをテンプレートから取り出す。
  function loadAsset(id) {
    const asset = document.getElementById('detail-assets').content.getElementById(id);
    return new Promise((resolve) => {
      asset.onload = () => resolve(true);
      asset.onerror = () => resolve(false);
      document.head.appendChild(asset);
    });
  }

  async function loadMath() {
    const [style, script] = await Promise.all([loadAsset('katex-style'), loadAsset('katex-script')]);
    return style && script && loadAsset('katex-auto-render');
  }

  async function appendEditorial(contentsElem, baseUrl, problemId) {
    const ids = document.getElementById('contents').dataset.editorials;
    if (ids && !ids.split(',').includes(String(problemId))) return;
    const editorial = await getEditorial(baseUrl, problemId);
    if (editorial !== null) return renderEditorial(contentsElem, editorial);

    // 公開用の解説一覧がない環境では、未執筆と取得失敗を区別できない。
    if (!ids) return;
    const errorMessage = '解説の読み込みに失敗しました。';
    const message = document.createElement('span');
    message.className = 'data-load-error';
    message.setAttribute('role', 'status');
    message.textContent = errorMessage;

    const retry = document.createElement('button');
    retry.type = 'button';
    retry.textContent = '解説を再読み込み';
    retry.addEventListener('click', async (event) => {
      // disabled にすると再読み込み中にフォーカスを失う。
      if (retry.hasAttribute('aria-disabled')) return;
      retry.setAttribute('aria-disabled', 'true');
      message.textContent = '解説を読み込んでいます。';
      const text = await getEditorial(baseUrl, problemId);
      if (text === null) {
        message.textContent = errorMessage;
        retry.removeAttribute('aria-disabled');
        return;
      }
      const focusHeading = event.detail === 0 && document.activeElement === retry;
      await renderEditorial(contentsElem, text, focusHeading);
    });

    const p = document.createElement('p');
    p.className = 'editorial-retry';
    p.append(message, retry);
    contentsElem.appendChild(p);
  }

  async function renderEditorial(contentsElem, editorial, focusHeading = false) {
    const h3 = document.createElement('h3');
    h3.textContent = '解説';
    const div = document.createElement('div');
    div.className = 'editorial-text';
    div.textContent = editorial;
    contentsElem.replaceChildren(h3, div, document.createElement('hr'));
    if (focusHeading) {
      h3.tabIndex = -1;
      h3.focus();
    }

    const mathReady = loadMath();
    if ((await loadAsset('markdown-script')) && typeof window.markdownit === 'function') {
      const editorialEscaped = editorial.replaceAll('\\(', '\\\\(').replaceAll('\\)', '\\\\)');
      div.innerHTML = window.markdownit().render(editorialEscaped);
      for (const link of div.querySelectorAll('a[href]')) {
        if ((link.protocol === 'https:' || link.protocol === 'http:') && link.origin !== location.origin) {
          link.relList.add('external');
        }
      }
      div.classList.remove('editorial-text');
    }

    if ((await mathReady) && typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(div);
    }
  }

  async function appendSourceCode(contentsElem, baseUrl, problemId) {
    const src = await getSrc(baseUrl, problemId);
    contentsElem.replaceChildren();
    if (src === null) {
      const p = document.createElement('p');
      p.className = 'data-load-error';
      p.textContent = 'ソースコードの読み込みに失敗しました。';
      contentsElem.appendChild(p);
      return;
    }

    const h3 = document.createElement('h3');
    h3.textContent = 'ソースコード (言語: Kuin)';

    const header = document.createElement('div');
    header.className = 'code-header';
    header.appendChild(h3);
    contentsElem.appendChild(header);

    const label = document.createElement('label');
    label.className = 'wrap-option';
    const wrap = document.createElement('input');
    wrap.type = 'checkbox';
    label.append(wrap, '折り返す');
    header.appendChild(label);

    // Aceの読み込み前や読み込みに失敗した場合も折り返しを切り替えられる。
    let editor = null;
    wrap.addEventListener('change', () => {
      contentsElem.classList.toggle('wrap-lines', wrap.checked);
      editor?.session.setUseWrapMode(wrap.checked);
    });

    const copyButton = document.createElement('button');
    copyButton.type = 'button';
    copyButton.classList.add('code-copy-button');
    copyButton.textContent = 'Copy';

    const copyArea = document.createElement('div');
    copyArea.className = 'code-copy';
    copyArea.dataset.firstLine = src.split('\n', 1)[0];
    copyArea.appendChild(copyButton);
    contentsElem.appendChild(copyArea);

    copyButton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(src);
        copyButton.textContent = 'Copied!';
        copyButton.classList.add('copied');

        setTimeout(() => {
          copyButton.textContent = 'Copy';
          copyButton.classList.remove('copied');
        }, 1000);
      } catch (error) {
        console.error(error);
        copyButton.textContent = 'Failed';

        setTimeout(() => {
          copyButton.textContent = 'Copy';
        }, 1000);
      }
    });

    const pre = document.createElement('pre');
    pre.classList.add('code', 'code-plain');
    pre.textContent = src;
    contentsElem.appendChild(pre);

    if (!(await loadAsset('ace-loader'))) return;
    editor = await tryElemToKuinEditor(pre);
    if (editor !== null) {
      editor.session.setUseWrapMode(wrap.checked);
      editor.setValue(src);
      editor.navigateTo(0, 0);
    }
  }

  function appendExternalLink(parentElem, labelText, url, urlText = String(url)) {
    let elem = parentElem;

    if (labelText !== null) {
      const p = document.createElement('p');
      p.classList.add('external-url');
      parentElem.append(p);

      const span = document.createElement('span');
      span.classList.add('url-label');
      span.textContent = labelText;
      p.append(span);
      elem = p;
    }

    if (url === null) {
      const span = document.createElement('span');
      span.textContent = 'URLの読み込みに失敗しました。';
      span.className = 'data-load-error';

      elem.appendChild(span);
    } else {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'external noopener noreferrer';

      const text = document.createElement('span');
      appendUrlTextWithBreaks(text, urlText);
      a.appendChild(text);
      elem.appendChild(a);
    }
  }

  function appendUrlTextWithBreaks(parentElem, urlText) {
    const parts = String(urlText).split('/');

    parentElem.textContent = '';

    parts.forEach((part, i) => {
      if (i !== 0) {
        parentElem.append('/');
        parentElem.append(document.createElement('wbr'));
      }
      parentElem.append(part);
    });
  }

  function analyzeUrl() {
    const params = new URLSearchParams(location.search);

    return {
      baseUrl: new URL('./', location.href),
      problemId: params.get('no'),
    };
  }

  async function tryElemToKuinEditor(elem) {
    const ace = await window.loadKuinAce?.();
    if (!ace) {
      return null;
    }

    elem.classList.remove('code-plain');
    const editor = ace.edit(elem);
    editor.setTheme('ace/theme/kuin');
    editor.session.setMode('ace/mode/kuin');
    editor.setReadOnly(true);
    editor.setOptions({
      maxLines: 10000,
      autoScrollEditorIntoView: true,
      fontSize: '14px',
    });
    editor.resize();
    return editor;
  }

  function createInternalLink(url, text = url) {
    const a = document.createElement('a');

    a.href = url;
    a.textContent = text;

    return a;
  }

  // 問題URLを取得
  function getProblemUrl(problemId) {
    if (problemId === null) return null;

    return new URL(`problems/no/${problemId}`, 'https://yukicoder.me/');
  }

  function parseUrlFile(text) {
    const match = text.match(/^URL=(.+)$/m);
    if (match === null) return null;

    return match[1].trim();
  }

  async function getSubmissionUrl(baseUrl, problemId) {
    const res = await fetchText(new URL(`submissions/${problemId}/submission.url`, baseUrl));

    if (res !== null) {
      return parseUrlFile(res);
    }

    return null;
  }

  async function getSubmissionsList(baseUrl) {
    return await fetchJson(new URL('submissions/newestSubmissions.json', baseUrl));
  }

  async function getTitle(baseUrl, problemId) {
    return await fetchText(new URL(`submissions/${problemId}/title.txt`, baseUrl));
  }

  async function getEditorial(baseUrl, problemId) {
    return await fetchText(new URL(`md/${problemId}.md`, baseUrl));
  }

  async function getSrc(baseUrl, problemId) {
    return await fetchText(new URL(`submissions/${problemId}/main.kn`, baseUrl));
  }

  async function fetchResponse(url) {
    try {
      const response = await fetch(url, { cache: 'no-store' });

      if (response.ok) {
        return response;
      }

      console.error(`Fetch failed: ${response.status} ${response.statusText}`, String(url));
    } catch (error) {
      console.error(error);
    }

    return null;
  }

  async function fetchText(url) {
    const response = await fetchResponse(url);
    if (response === null) return null;

    try {
      return await response.text();
    } catch (error) {
      console.error(error);
      return null;
    }
  }

  async function fetchJson(url) {
    const response = await fetchResponse(url);
    if (response === null) return null;

    try {
      return await response.json();
    } catch (error) {
      console.error(error);
      return null;
    }
  }
})();
