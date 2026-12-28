"use strict";

const yearForm = document.getElementById("year-jump");
const yearQuery = document.getElementById("year-query");
const yearError = document.getElementById("year-error");
const yearLinks = new Map(
  Array.from(document.querySelectorAll("[data-year]"), link => [Number(link.dataset.year), link.href])
);

yearForm.hidden = false;
yearQuery.addEventListener("input", () => {
  yearError.textContent = "";
  yearQuery.removeAttribute("aria-invalid");
});

yearForm.addEventListener("submit", event => {
  event.preventDefault();
  const query = yearQuery.value.normalize("NFKC").replace(/[\s年]/g, "");
  const match = /^(?:(公元前|前|[-−])|公元)?([0-9]{1,4})$/.exec(query);
  const year = match ? Number(match[2]) * (match[1] ? -1 : 1) : 0;
  const target = yearLinks.get(year);
  if (target) {
    window.location.assign(target);
  } else {
    yearError.textContent = "請輸入公元前403年至公元959年間的年份。";
    yearQuery.setAttribute("aria-invalid", "true");
    yearQuery.focus();
  }
});
