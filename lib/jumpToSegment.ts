export function jumpToSegment(index: number) {
  const el = document.getElementById(`seg-${index}`);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.add("segment-flash");
  window.setTimeout(() => el.classList.remove("segment-flash"), 1600);
}
