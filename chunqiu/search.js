"use strict";

const statusLine = document.getElementById("search-status");
const results = document.getElementById("search-results");
const pagination = document.getElementById("search-pagination");
const queryInput = document.getElementById("search-query");
const bookInput = document.getElementById("search-book");
const traditional = document.documentElement.dataset.searchSite === "tongjian";
const params = new URLSearchParams(location.search);
const pageSize = 25;

queryInput.value = (params.get("q") ?? "").slice(0, queryInput.maxLength);
if (bookInput) {
  const requested = params.get("book");
  if (Array.from(bookInput.options).some(option => option.value === requested)) {
    bookInput.value = requested;
  }
}

if (typeof SITE_SEARCH_DATA === "undefined") {
  statusLine.textContent = traditional ? "無法讀取搜尋資料。" : "无法读取搜索数据。";
} else {
  startSearch(...SITE_SEARCH_DATA);
}

function startSearch(mapping, pages) {
  const foldable = new RegExp("[" + Object.keys(mapping).join("") + "]", "gu");
  const ignored = /[\s\p{P}]/gu;
  const normalize = text => text.replace(ignored, "").replace(foldable, char => mapping[char]);
  const keyword = normalize(queryInput.value);
  if (!keyword) {
    if (params.has("q")) {
      statusLine.textContent = traditional ? "請輸入文字或數字。" : "请输入文字或数字。";
    }
    return;
  }

  const matches = [];
  const book = bookInput?.value;
  for (const [path, year, sections] of pages) {
    for (const [key, title, passages] of sections) {
      if (book && key !== book) continue;
      for (const [anchor, text] of passages) {
        const start = normalize(text).indexOf(keyword);
        if (start !== -1) matches.push({path, year, title, anchor, text, start});
      }
    }
  }

  if (!matches.length) {
    statusLine.textContent = statusLine.dataset.empty;
    return;
  }

  function excerpt(text, start) {
    let offset = 0;
    let position = 0;
    let first = -1;
    for (const char of text) {
      const normalized = normalize(char);
      if (normalized) {
        if (position === start) first = offset;
        position += normalized.length;
        if (position >= start + keyword.length) {
          const end = offset + char.length;
          const before = Array.from(text.slice(0, first));
          const after = Array.from(text.slice(end));
          const highlight = document.createElement("mark");
          highlight.textContent = text.slice(first, end);
          return [
            (before.length > 26 ? "…" : "") + before.slice(-26).join(""),
            highlight,
            after.slice(0, 42).join("") + (after.length > 42 ? "…" : ""),
          ];
        }
      }
      offset += char.length;
    }
    return [text];
  }

  function resultItem(match) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    const section = document.createElement("span");
    section.className = "search-result-section";
    section.textContent = match.title;
    link.href = match.path + "#" + encodeURIComponent(match.anchor);
    link.append(match.year, section);
    const snippet = document.createElement("p");
    snippet.append(...excerpt(match.text, match.start));
    item.append(link, snippet);
    return item;
  }

  const totalPages = Math.ceil(matches.length / pageSize);
  function render() {
    const requested = Number(/^#page-(\d+)$/.exec(location.hash)?.[1]) || 1;
    const page = Math.min(requested, totalPages);
    const start = (page - 1) * pageSize;
    results.replaceChildren(...matches.slice(start, start + pageSize).map(resultItem));
    statusLine.textContent = traditional
      ? `共 ${matches.length} 個段落 · 第 ${page} / ${totalPages} 頁`
      : `共 ${matches.length} 个段落 · 第 ${page} / ${totalPages} 页`;
    pagination.replaceChildren();
    pagination.hidden = totalPages <= 1;
    const labels = traditional ? ["上一頁", "下一頁"] : ["上一页", "下一页"];
    for (const [target, label] of [[page - 1, labels[0]], [page + 1, labels[1]]]) {
      if (target < 1 || target > totalPages) continue;
      const link = document.createElement("a");
      link.href = "#page-" + target;
      link.textContent = label;
      pagination.append(link);
    }
  }

  render();
  window.addEventListener("hashchange", () => {
    render();
    statusLine.tabIndex = -1;
    statusLine.focus();
  });
}
