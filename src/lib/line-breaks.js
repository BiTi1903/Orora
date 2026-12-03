// Xuống dòng ở mọi chữ do admin nhập: ô một dòng không bấm Enter được nên admin gõ "\n".
// Đổi chuỗi "\n" (gạch chéo + n) trong chữ hiển thị thành dấu xuống dòng thật;
// CSS white-space: pre-line (global.css) làm dấu xuống dòng hiện ra trên trang.
const LITERAL = /\\n/g;
const SKIP = "script,style,textarea,input,pre,code,[contenteditable],.admin-main,.visual-builder,[data-keep-backslash]";

export function convertLiteralLineBreaks(text) {
  return typeof text === "string" && text.includes("\\n") ? text.replace(LITERAL, "\n") : text;
}

function fixNode(node) {
  if (node.nodeType !== 3 || !node.nodeValue?.includes("\\n")) return;
  if (node.parentElement?.closest(SKIP)) return;
  node.nodeValue = node.nodeValue.replace(LITERAL, "\n");
}

function fixTree(root) {
  if (!root) return;
  if (root.nodeType === 3) return fixNode(root);
  if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
  const doc = root.ownerDocument || root;
  const walker = doc.createTreeWalker(root, 4);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) fixNode(node);
}

/** Theo dõi tài liệu (trang thật hoặc khung xem trước) và sửa chữ mới thêm/đổi. Trả về hàm dừng. */
export function installLineBreaks(doc = typeof document === "undefined" ? null : document) {
  const view = doc?.defaultView;
  if (!doc?.body || !view?.MutationObserver) return () => {};
  fixTree(doc.body);
  const observer = new view.MutationObserver((records) => {
    for (const record of records) {
      if (record.type === "characterData") fixNode(record.target);
      else record.addedNodes.forEach(fixTree);
    }
  });
  observer.observe(doc.body, { subtree: true, childList: true, characterData: true });
  return () => observer.disconnect();
}
