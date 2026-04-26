# docs/ — Senior Project 1 Documentation

This folder contains the formal academic write-up of **The Artisanal Archive** (an **Integrated Creator Economy Platform**, ICEP).

## Files

| File | Purpose |
|---|---|
| [SeniorProject1.md](SeniorProject1.md) | The full Senior Project 1 document (single file, all sections, all Mermaid diagrams). |
| `images/` | Prototype screenshots referenced from §4.3. Capture them per the script in that section. |
| `README.md` | This file — rendering and export instructions. |

## Reading the document

The document uses **Mermaid** code blocks for every diagram (use cases, sequence, ERD, DFD, state, class). Mermaid renders natively in:

- **GitHub** — push the branch and view the file in the GitHub web UI.
- **VS Code** — install the `Markdown Preview Mermaid Support` extension, then `Ctrl+Shift+V` to preview.
- **GitLab**, **Bitbucket**, **Obsidian**, and most modern Markdown viewers.

## Capturing the prototype screenshots

Before exporting to .docx or .pdf, populate `docs/images/` per §4.3 of the document. Quick recipe:

```bash
# Terminal 1 — Laravel API
cd backend
php artisan serve            # http://localhost:8000

# Terminal 2 — Reverb WebSocket
cd backend
php artisan reverb:start

# Terminal 3 — Queue worker (for emails / broadcasts)
cd backend
php artisan queue:work

# Terminal 4 — Next.js
cd frontend
npm run dev                  # http://localhost:3000
```

Then visit each route in §4.3.1 and save the PNG to `docs/images/<filename>` matching the names listed there.

## Exporting to Microsoft Word (.docx)

The recommended path for university submission is **pandoc**.

### Prerequisites

- [pandoc](https://pandoc.org/installing.html) (≥ 3.0)
- [mermaid-cli](https://github.com/mermaid-js/mermaid-cli) (only if your university requires diagrams as embedded PNGs rather than Mermaid blocks)

### One-shot conversion (Mermaid blocks left as text in .docx)

```bash
pandoc docs/SeniorProject1.md \
       -o docs/SeniorProject1.docx \
       --toc --toc-depth=3 \
       --reference-doc=university-template.docx   # optional
```

### High-fidelity conversion (Mermaid pre-rendered to PNG)

If reviewers want each diagram as an embedded image:

```bash
# 1. Install mermaid-cli once
npm install -g @mermaid-js/mermaid-cli

# 2. Use a pandoc filter such as mermaid-filter (npm i -g mermaid-filter)
pandoc docs/SeniorProject1.md \
       --filter mermaid-filter \
       -o docs/SeniorProject1.docx \
       --toc --toc-depth=3
```

This produces a .docx where every Mermaid block has been replaced with a rendered PNG.

## Exporting to PDF

```bash
pandoc docs/SeniorProject1.md \
       --filter mermaid-filter \
       -o docs/SeniorProject1.pdf \
       --toc --toc-depth=3 \
       --pdf-engine=xelatex \
       -V mainfont="Cairo" \
       -V documentclass=report
```

`Cairo` is recommended for Arabic-friendly rendering (you can substitute any font installed on the system). For PDF output that will not contain Arabic body text, `--pdf-engine=wkhtmltopdf` is also fine and avoids the LaTeX install.

## Rendering individual diagrams to PNG

Useful for slide decks or supplementary submissions:

```bash
# Render every Mermaid block in the doc to images/
mmdc -i docs/SeniorProject1.md -o docs/diagrams/diagram.png
```

## Before final submission — checklist

- [ ] Replace the team name placeholders in the front matter.
- [ ] Replace the synthesized survey numbers in §2.2 with real Google Forms responses (or remove the disclosure note in §2.1 if numbers were already real).
- [ ] Capture all 15 prototype screenshots and place them in `docs/images/`.
- [ ] Render to .docx via pandoc and verify the table of contents and headings look right.
- [ ] Spot-check one diagram per type in the final output (use case, sequence, ERD, DFD, state, class) for rendering correctness.
