export const MAX_DRAW_CARDS = 5;
export type Winner = { contestantId: string; name: string };
export type Row = { index: number; text: string; height: number; part: number; parts: number };
export type Frame = { rows: Row[]; extraLines: number };

// The probe uses the same text styles as the projected rows. Measure each
// block once; pagination only works with numbers after that.
export function measureStage(probe: HTMLElement, width: number, height: number, prize: string, winners: Winner[]) {
  const unit = Math.min(width / 1920, height / 1080);
  const nameSize = (winners.length === 1 ? 144 : 96) * unit;
  probe.style.width = `${width * .86}px`;

  function measure(text: string, size: number) {
    probe.style.fontSize = `${size}px`;
    probe.textContent = text;
    return probe.getBoundingClientRect().height;
  }

  function fitPrize(start: number, available: number) {
    let size = start * unit;
    let title = prize.toLocaleUpperCase("id");
    if (measure(title, size) > available) title = prize;
    while (measure(title, size) > available && size > 1) size *= .9;
    return { title, size, height: measure(title, size) };
  }

  probe.style.fontWeight = "900";
  const intro = fitPrize(184, height * .32);
  probe.style.fontWeight = "800";
  const header = fitPrize(64, height * .17);
  const top = Math.max(height * .27, height * .14 + header.height + 12 * unit);
  const available = height * .82 - top;
  const extended = height * .88 - top;
  const gap = 20 * unit;
  probe.style.fontWeight = "900";
  const rows: Row[] = [];
  winners.forEach(({ name }, index) => {
    const block = measure(name, nameSize);
    if (block <= extended) {
      rows.push({ index, text: name, height: block, part: 0, parts: 1 });
      return;
    }
    // A continuation always gets its own frame; never cut inside an emoji,
    // surrogate pair, or combining sequence.
    const segments = Array.from(new Intl.Segmenter("id").segment(name), segment => segment.segment);
    const chunks: string[] = [];
    for (let start = 0; start < segments.length;) {
      let low = start + 1;
      let high = segments.length;
      while (low < high) {
        const mid = Math.ceil((low + high) / 2);
        if (measure(segments.slice(start, mid).join(""), nameSize) <= extended) low = mid;
        else high = mid - 1;
      }
      chunks.push(segments.slice(start, low).join(""));
      start = low;
    }
    chunks.forEach((text, part) => rows.push({ index, text, height: measure(text, nameSize), part, parts: chunks.length }));
  });
  probe.textContent = "";

  // Small draws fit in one grid: CardName sizes wrapped text inside each card.
  if (rows.length > 0 && rows.length <= MAX_DRAW_CARDS && rows.every(row => row.parts === 1)) {
    const frames = [{ rows, extraLines: 0 }];
    return { width, height, intro, header, nameSize, frames, gap, top, available, extended };
  }

  const best = Array.from({ length: rows.length + 1 }, () => ({ pages: 0, singles: 0, cost: 0, count: 0 }));
  for (let i = rows.length - 1; i >= 0; i--) {
    let used = 0;
    let stacked = false;
    for (let n = 1; n <= MAX_DRAW_CARDS && i + n <= rows.length; n++) {
      const row = rows[i + n - 1];
      used += row.height + (n > 1 ? gap : 0);
      stacked ||= row.height > nameSize * 1.5;
      // Single-line names use the responsive card grid; wrapped names stack.
      if (n > 1 && ((stacked && used > available) || row.parts > 1 || rows[i].parts > 1)) break;
      const tail = best[i + n];
      const pages = tail.pages + 1;
      const singles = tail.singles + Number(n === 1);
      const cost = tail.cost + ((available - used) / available) ** 2;
      const prev = best[i];
      if (!prev.count || pages < prev.pages || (pages === prev.pages &&
        (singles < prev.singles || (singles === prev.singles && cost <= prev.cost + 1e-9)))) {
        best[i] = { pages, singles, cost, count: n };
      }
    }
  }
  const frames: Frame[] = [];
  for (let i = 0; i < rows.length; i += best[i].count) {
    const group = rows.slice(i, i + best[i].count);
    frames.push({ rows: group, extraLines: group.reduce((sum, r) => sum + Math.max(0, Math.round(r.height / (nameSize * 1.12)) - 1), 0) });
  }
  return { width, height, intro, header, nameSize, frames, gap, top, available, extended };
}
