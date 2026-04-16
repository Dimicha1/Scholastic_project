# UML/ER Diagrams for the Diploma Thesis

This folder contains the active diagram set used by the project, the thesis generator scripts, and the final diploma documentation.

Active diagram files:

- `use-case-diagram.svg`
- `er-diagram.svg`
- `component-diagram.svg`
- `class-diagram.svg`
- `sequence-publish-approval.svg`
- `activity-diagram-post-visibility.svg`

Design notes:

- All diagrams follow a unified thesis-ready visual style.
- Every diagram uses the same canvas size: `900 x 758`.
- The proportions intentionally match the academic reference layout provided for the thesis.
- The files are suitable for direct insertion in Word and for export to PNG when needed.

Project usage:

1. The files in this folder are the primary source for the thesis and project documentation.
2. Automation scripts such as `script/generate-thesis-doc.mjs` and `script/insert-diagrams.ps1` should use these SVG files.
3. Older Mermaid and PNG exports in `docs/uml` are retained only as legacy archive material.

Suggested captions in Bulgarian:

- `Фигура 1. ER диаграма на базата данни на системата`
- `Фигура 2. UML диаграма на случаите на употреба`
- `Фигура 3. UML компонентна диаграма на архитектурата`
- `Фигура 4. UML класова диаграма на основните модели`
- `Фигура 5. UML диаграма на последователността за процеса по одобрение`
- `Фигура 6. UML диаграма на дейностите за логиката на видимост`
