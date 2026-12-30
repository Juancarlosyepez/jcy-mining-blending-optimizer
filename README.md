# JCY Mining Blending Optimizer

[Español](#español) · [English](#english)

## Español

Aplicación web bilingüe para el planeamiento de mezclas de mineral. Versión funcional Web 1.3.7, recuperada del código fuente original de ChatGPT Sites, versión de despliegue 7.

### Funcionalidades

- Dashboard de stocks HG, MG y LG, con filtros por banco, proyecto, clase y métricas de accesibilidad.
- Optimización matemática por ley objetivo o costo, con límites de disponibilidad, tonelaje, tolerancia y accesibilidad. Comparación histórica y análisis de sensibilidad.
- Importación local de Excel (XLSX/XLSM) y CSV, con plantillas bilingües y reconocimiento de encabezados y secciones repetidas. El lector histórico detecta las tres secciones de `STOCKS_MINERAL` por su estructura, utiliza el tonelaje existente y las leyes almacenadas y registra exclusiones por fila. No ejecuta macros.
- IA local WebLLM/WebGPU con Qwen2.5 Instruct de 0.5B, 1.5B (predeterminado) y 3B, variantes FP16/FP32, diagnóstico GPU y recuperación mediante ejecución en la página si falla el adaptador del Worker.
- Validación determinística de las propuestas del modelo, respuestas y decisiones visibles, alternativas manuales y por reglas, perfiles de columna y conciliación con el lector histórico.
- Reportes operativos PDF A4 horizontal y CSV, inventario sintético y escenarios demostrativos.

### Instalación y ejecución local

Requisitos de la recuperación verificada: Node.js 26, npm 11 y Python 3.10 (opcional, empleado únicamente para servir los archivos estáticos).

```bash
npm ci
npm test
npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Abre `http://localhost:8000` o `http://127.0.0.1:8000`. Para usar WebGPU se requiere un navegador compatible, un contexto seguro (HTTPS o localhost), suficiente memoria GPU y acceso a internet para descargar los pesos. Los pesos se mantienen temporalmente en RAM y se descargan de nuevo al cerrar y reabrir el importador. No se necesita clave API.

El inventario y la inferencia se procesan en el navegador. El archivo histórico real no forma parte del repositorio. Revisa las asignaciones y las exclusiones antes de optimizar. El motor verifica la masa, la ley, los límites y la accesibilidad de cada fuente. No modela flota ni secuenciamiento minero.

### Arquitectura y verificación

Consulta [ARCHITECTURE.md](ARCHITECTURE.md) y [CHANGELOG.md](CHANGELOG.md). La recuperación verificó las 33 pruebas automatizadas y una compilación reproducible. Las pruebas de IA simulan las respuestas del modelo. La ejecución real de Qwen requiere un equipo con WebGPU y no se verificó en el entorno de recuperación.

## English

Bilingual browser-native ore blending planning application. Functional release Web 1.3.7, recovered from the original ChatGPT Sites source repository, deployment version 7.

### Features

- HG, MG and LG stock dashboard with bench, project and class filters, accessibility and weighted inventory metrics.
- Mathematical optimization for target grade or cost, subject to availability, tonnage, tolerance and accessibility. Historical comparison and sensitivity analysis.
- Local XLSX/XLSM and CSV import with bilingual templates, intelligent header and repeated-section recognition. The historical reader detects the three `STOCKS_MINERAL` sections structurally, reads cached remaining tonnes and grades and preserves excluded-row references. Macros are never executed.
- Local WebLLM/WebGPU inference using Qwen2.5 Instruct 0.5B, 1.5B (default) and 3B, FP16/FP32 variants, GPU diagnostics and page-context fallback when the Worker cannot obtain a compatible adapter.
- Deterministic validation of model proposals, visible model responses and decisions, manual and rule-based alternatives, column profiles and reconciliation against the historical reader.
- A4 landscape PDF and CSV operational reports, synthetic inventory and demonstration scenarios.

### Installation and local execution

Verified recovery environment: Node.js 26, npm 11 and Python 3.10 (optional, used only as a static HTTP server).

```bash
npm ci
npm test
npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open `http://localhost:8000` or `http://127.0.0.1:8000`. WebGPU requires a compatible browser, a secure context (HTTPS or localhost), sufficient GPU memory and network access to download model weights. Weights are held temporarily in RAM and downloaded again after closing and reopening the importer. No API key is required.

Inventory processing and inference run in the browser. The real historical workbook is excluded from the repository. Review mappings and excluded rows before optimizing. The engine independently checks mass, grade, source limits and accessibility. Fleet and mine sequencing are outside its scope.

### Architecture and verification

See [ARCHITECTURE.md](ARCHITECTURE.md) and [CHANGELOG.md](CHANGELOG.md). The recovery verified all 33 automated tests and a reproducible build. AI tests simulate model responses. Real Qwen inference requires compatible WebGPU hardware and was not verified in the recovery environment.

## Original source / Código fuente original

- ChatGPT Sites project: `appgprj_6b3453658b688191a14a7c446be2c980`
- Validated deployment: `appgdep_6b349c9fa04c8191a1a9b13c31617302`
- Original source commit: `f44ef6a30a89de9419ad2f53e44e51da018d14d3`
- [Live application / Aplicación publicada](https://jcy-mining-blending-optimizer.juancarlosyepezc.chatgpt.site)

The original Git history is preserved. The npm package retains its recovered metadata version (1.3.1), while the functional changelog identifies Web 1.3.7.
