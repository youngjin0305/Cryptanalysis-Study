/* 화면 요소를 만드는 함수 */
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || (v === false && !k.startsWith('aria-'))) continue;
    if (k === 'html') n.innerHTML = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true && !k.startsWith('aria-') ? '' : v);
  }
  n.append(...kids.flat().filter((k) => k != null));
  return n;
};
const $ = (sel, root = document) => root.querySelector(sel);
const svg = (tag, attrs = {}, ...kids) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) k.startsWith('on') ? n.addEventListener(k.slice(2), v) : n.setAttribute(k, v);
  n.append(...kids.flat().filter((k) => k != null));
  return n;
};
