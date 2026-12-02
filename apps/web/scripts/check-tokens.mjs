// Fails when the token CSS (Kawit tokens in app/globals.css, BoardUI tokens in styles/theme.css)
// drifts from the frontmatter of docs/DESIGN.md.
import { readFileSync } from "node:fs";

const design = readFileSync(new URL("../../../docs/DESIGN.md", import.meta.url), "utf8");
const css =
  readFileSync(new URL("../app/globals.css", import.meta.url), "utf8") +
  readFileSync(new URL("../styles/theme.css", import.meta.url), "utf8");
const frontmatter = design.split("---")[1];

// shortcut: reads only the flat `colors`, `rounded`, `spacing` blocks; extend if DESIGN.md nests deeper.
const groups = { colors: "color", rounded: "radius", spacing: "spacing" };
const errors = [];
let group = null;
let checked = 0;

for (const line of frontmatter.split("\n")) {
  const top = line.match(/^(\w[\w-]*):\s*$/);
  if (top) {
    group = groups[top[1]] ?? null;
    continue;
  }
  if (!/^\s/.test(line)) group = null;
  const entry = group && line.match(/^ {2}([\w-]+):\s*"?([^"\s]+)"?\s*$/);
  if (!entry) continue;
  const [, name, value] = entry;
  const cssValue = css.match(new RegExp(`--${group}-${name}:\s*([^;]+);`))?.[1].trim();
  checked += 1;
  if (cssValue?.toLowerCase() !== value.toLowerCase()) {
    errors.push(`--${group}-${name}: DESIGN.md has ${value}, globals.css has ${cssValue ?? "nothing"}`);
  }
}

if (checked === 0) errors.push("no tokens read from docs/DESIGN.md");
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`${checked} tokens match docs/DESIGN.md`);
