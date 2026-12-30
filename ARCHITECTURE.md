# Arquitectura / Architecture

## Componentes / Components

| Módulo / Module | Responsabilidad / Responsibility |
|---|---|
| `dist/index.html`, `dist/assets/style.css` | Entrada HTML y estilos de la interfaz / HTML entry point and interface styles. |
| `src/app.js` | Interfaz bilingüe, estado local, dashboard, importación, diagnóstico y reportes / Bilingual UI, local state, dashboard, import, diagnostics and reporting. |
| `src/stock.js` | Filtros, agrupaciones y métricas del inventario / Inventory filters, groups and metrics. |
| `src/engine.js` | Validación, métricas, optimización, comparación histórica y escenarios / Validation, metrics, optimization, historical comparison and scenarios. |
| `src/importer.js`, `src/legacy.js` | Lectura de archivos, detección de columnas, normalización y lector histórico de secciones repetidas / File reading, column detection, normalization and historical repeated-section reader. |
| `src/ai-layout.js`, `src/ai-layout-stages.js` | Evidencias estructurales, reconocimiento semántico por etapas, validación y reconciliación / Structural evidence, staged semantic recognition, validation and reconciliation. |
| `src/ai-config.js`, `src/ai-engine.js`, `src/ai-worker.js` | Selección de modelos, inferencia WebLLM y ejecución en Worker o página / Model selection, WebLLM inference and Worker or page execution. |
| `src/gpu-selection.js`, `src/memory-cache.js` | Selección de adaptador, diagnóstico y almacenamiento temporal de artefactos / Adapter selection, diagnostics and transient artifact storage. |
| `src/report.js` | Exportación PDF y CSV / PDF and CSV export. |
| `build.mjs` | Compilación esbuild e integración de WebLLM 0.2.89 con memoria temporal y selección de GPU / esbuild bundling and pinned WebLLM 0.2.89 integration for transient memory and GPU selection. |
| `tests/` | Pruebas de motor, stock, importación, GPU, reconocimiento y reportes / Engine, stock, import, GPU, recognition and reporting tests. |

## Flujo de datos / Data flow

```mermaid
flowchart TD
    A[Excel / CSV / Synthetic inventory] --> B[Local importer]
    B --> C[Header and section evidence]
    C --> D[Manual / Rules / Historical reader]
    C --> E[WebLLM Worker or page]
    E --> F[Deterministic validation]
    D --> F
    F --> G[Review and normalized inventory]
    G --> H[Stock dashboard]
    G --> I[Mathematical optimizer]
    I --> J[Operational PDF / CSV]
```

## Motor matemático / Mathematical engine

ES: Para un tonelaje objetivo, el motor calcula el intervalo exacto de leyes alcanzables con las fuentes accesibles. El modo ley utiliza transferencias acotadas y el modo costo usa programación lineal continua (`javascript-lp-solver`). La comparación histórica resuelve un problema NNLS de tres grupos de mineral; puede producir factores diferentes pero equivalentes debido a óptimos no únicos. Las validaciones independientes comprueban masa, ley y límites de extracción.

EN: For a target tonnage, the engine computes the exact attainable grade interval of accessible sources. Grade mode uses bounded transfers, and cost mode uses continuous linear programming (`javascript-lp-solver`). The historical comparison solves a three-group NNLS problem; equivalent feasible factors can differ because optima may be nonunique. Independent checks verify mass, grade and extraction limits.

## IA local / Local AI

ES: El modelo interpreta evidencia de encabezados y propone opciones de columnas y secciones. Se selecciona el adaptador WebGPU en el contexto de ejecución, con preferencia de alto rendimiento, predeterminada y bajo consumo. Si el Worker no consigue un adaptador compatible, se puede ejecutar WebLLM en la página. Las respuestas breves se validan contra las opciones y etiquetas y se reintentan las decisiones rechazadas. El importador muestra el origen, respuesta y resultado de validación. Los pesos viven en memoria sin persistencia.

EN: The model interprets header evidence and proposes column and section options. The execution context selects the WebGPU adapter, trying high-performance, default and low-power preferences. WebLLM can run in the page if the Worker cannot obtain a compatible adapter. Short responses are validated against options and labels, and rejected decisions are retried. The importer displays decision origin, response and validation result. Weights reside in transient memory.

## Compilación y despliegue / Build and deployment

ES: El sitio es estático y se ejecuta en el navegador. `build.mjs` compila los puntos de entrada JavaScript a `dist/assets`. El HTML, CSS, las plantillas bilingües y el CSV sintético originales se conservan en `dist/`. `.openai/hosting.json` contiene la identidad y configuración de despliegue original de Sites. El build reproducido coincide con los archivos recuperados.

EN: The site is static and runs in the browser. `build.mjs` bundles JavaScript entry points into `dist/assets`. Original HTML, CSS, bilingual templates and synthetic CSV remain in `dist/`. `.openai/hosting.json` contains the original Sites deployment identity and configuration. The reproduced build matches the recovered files.
