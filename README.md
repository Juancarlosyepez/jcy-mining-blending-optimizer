# JCY Mining Blending Optimizer

**Planeamiento de producción minera · Optimización matemática · Inteligencia artificial local**

**Mine production planning · Mathematical optimization · Local artificial intelligence**

[Aplicación web / Live demo](https://jcy-mining-blending-optimizer.juancarlosyepezc.chatgpt.site) · [Reporte PDF de ejemplo / Sample PDF report](docs/examples/daily-blending-report.pdf) · [Portafolio profesional / Professional portfolio](https://jcy-laboratorio-ia.juancarlosyepezc.chatgpt.site) · [English](#english)

## Español

### Planeamiento de producción y mezcla de mineral

JCY Mining Blending Optimizer es una solución de ingeniería minera orientada al planeamiento diario de producción de una mina de oro. Integra el inventario de Ore Control, la interpretación inteligente de datos y la optimización matemática para recomendar cuánto mineral extraer de cada bloque disponible y contribuir al cumplimiento de las metas de tonelaje y ley de Au.

El usuario operativo final es el **jefe de guardia mina**, quien recibe el plan por banco, proyecto y bloque como referencia para coordinar con Planeamiento y Operaciones la distribución de equipos de carguío y acarreo y ejecutar el plan diario. La aplicación recomienda fuentes y tonelajes. La asignación de equipos, el despacho de flota y la secuencia minera corresponden a la gestión operativa de la guardia.

![Optimizador web con inventario sintético, resultado factible y mezcla por bloque](docs/images/blending-optimization.png)

*Captura real de Web 1.3.7. El escenario sintético programa 10 000 t secas a 0,7000 g/t Au, distribuidas entre cuatro bloques de tres frentes.*

### Entregable operativo para el jefe de guardia

**[Abrir o descargar el reporte operativo PDF completo](docs/examples/daily-blending-report.pdf)**

El reporte A4 horizontal transforma los resultados matemáticos en una propuesta revisable de extracción por bloque. Su resumen por frente permite identificar rápidamente los proyectos de voladura y visualizar las cantidades recomendadas para coordinar las actividades de carguío y acarreo.

| Información disponible | Aplicación operativa |
| --- | --- |
| Banco de explotación y proyecto de voladura | Identificar los frentes seleccionados. |
| Bloque identificado por letra y referencia | Precisar la fuente de mineral dentro de cada proyecto. |
| Clase HG, MG o LG | Reconocer alta ley (rojo), media ley (verde) y baja ley (azul). |
| Toneladas a extraer y saldo de cada fuente programada | Coordinar la extracción recomendada y revisar el saldo de esos bloques. |
| Ley de Au y oro contenido por fuente | Revisar la contribución de cada bloque a la mezcla. |
| Meta diaria de tonelaje, ley objetivo, banda de tolerancia y ley ponderada resultante | Contrastar la propuesta con los objetivos de producción. |

El ejemplo real generado por la aplicación utiliza exclusivamente el inventario sintético demostrativo.

| Indicador | Resultado del PDF |
| --- | ---: |
| Meta diaria | 10 000 t secas |
| Tonelaje programado | 10 000 t secas |
| Ley objetivo / resultante | 0,7000 / 0,7000 g/t Au |
| Banda de ley | 0,6700 a 0,7300 g/t Au |
| Oro contenido | 225,06 oz |
| Frentes / bloques programados | 3 / 4 |

[![Vista previa del PDF operativo real, con bloques, clases por color, tonelajes, leyes y resumen por frente](docs/images/operational-report.png)](docs/examples/daily-blending-report.pdf)

*Reporte descargado desde la aplicación y renderizado a 220 ppp. Debe revisarse con Planeamiento y Operaciones antes de ejecutarse en campo.*

### Flujo operacional

```mermaid
flowchart TD
    A[Ore Control] --> B[Inventario de mineral]
    B --> C[Interpretación mediante IA local]
    C --> D[Validación determinística]
    D --> E[Optimización matemática]
    E --> F[Reporte operativo PDF]
    F --> G[Jefe de guardia mina]
    G --> H[Coordinación de equipos y ejecución del plan diario]
```

El inventario organiza toneladas secas, ley, accesibilidad, bancos, proyectos y bloques según sus clases HG, MG y LG. Los filtros y métricas permiten revisar el stock disponible y la cobertura de la meta antes de optimizar.

![Dashboard real de stocks por clase, accesibilidad, banco y proyecto](docs/images/dashboard-stock.png)

*Inventario sintético de siete fuentes: 25 300 t totales, 23 500 t accesibles y 1 800 t sin acceso.*

### Inteligencia artificial aplicada a Ore Control

El importador procesa archivos Excel (`.xlsx`, `.xlsm`) y CSV en el navegador. Mediante WebLLM, WebGPU y Qwen2.5 Instruct, identifica posibles encabezados, secciones y correspondencias de los campos del inventario. Las opciones de inferencia incluyen 0.5B, 1.5B (predeterminado) y 3B (avanzado), con variantes FP16 y FP32.

- Reconoce estructuras multisección y conserva las etiquetas explícitas de clase de mineral.
- Muestra las decisiones y respuestas del modelo, con validación determinística de las propuestas y revisión de los datos originales.
- El lector histórico identifica estructuralmente las tres secciones de `STOCKS_MINERAL`, lee el tonelaje existente y las leyes almacenadas, registra exclusiones por fila y admite perfiles manuales y reglas locales. Las macros quedan sin ejecutar.
- La selección de GPU, el diagnóstico y la ejecución en Worker o página permiten realizar la inferencia local sin claves API. Los pesos del modelo se descargan temporalmente en RAM.

![Interpretación real del inventario multisección por Qwen 1.5B con tres secciones, siete campos y seis columnas validadas](docs/images/ai-smart-import.png)

*Captura real de Qwen2.5 1.5B Instruct FP16 ejecutado mediante Worker en Chrome nativo de Windows, con GPU NVIDIA Ampere y WebGPU. La aplicación confirmó 3/3 secciones, 7/7 campos y 6/6 columnas, con evidencia de las decisiones del modelo.*

La IA apoya la interpretación del inventario. El cálculo de la mezcla se realiza con el motor matemático y sus comprobaciones independientes de factibilidad.

### Optimización matemática

Para cada fuente de mineral `i`, la variable `x_i` representa las toneladas secas recomendadas. El motor verifica:

- `0 ≤ x_i ≤ stock_i` para las fuentes accesibles, con `x_i = 0` para las fuentes sin acceso.
- `Σ x_i = T`, donde `T` es la meta diaria de tonelaje.
- `G − ε ≤ Σ(x_i · g_i) / T ≤ G + ε`, donde `G` es la ley objetivo y `ε` la tolerancia.

El modo ley calcula el intervalo alcanzable y ajusta la mezcla mediante transferencias acotadas. El modo costo aplica programación lineal continua (`javascript-lp-solver`). También incluye comparación histórica mediante NNLS por clase y escenarios de sensibilidad, déficit de stock y ley inalcanzable.

### Arquitectura tecnológica

| Componente | Tecnología y función |
| --- | --- |
| Interfaz | HTML, CSS y JavaScript bilingüe. |
| Inventarios | SheetJS y procesamiento estructural local. |
| IA local | WebLLM 0.2.89, WebGPU, Qwen2.5 Instruct, Worker y alternativa en el contexto de página. |
| Motor matemático | JavaScript y programación lineal con `javascript-lp-solver`. |
| Reportes | jsPDF y exportación CSV. |
| Compilación y pruebas | esbuild, Node.js y `node:test`. |
| Despliegue | Sitio estático de ChatGPT Sites. |

[Arquitectura técnica detallada](ARCHITECTURE.md) · [Historial de cambios](CHANGELOG.md)

### Instalación y ejecución local

```bash
git clone https://github.com/Juancarlosyepez/jcy-mining-blending-optimizer.git
cd jcy-mining-blending-optimizer
npm ci
npm test
npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Abre `http://localhost:8000`. Entorno verificado: Node.js 26, npm 11 y Python 3.10 (opcional, como servidor estático). WebGPU requiere un navegador compatible, un contexto seguro (HTTPS o localhost), suficiente memoria GPU y conexión para descargar los pesos. Los archivos de inventario y la inferencia se procesan localmente, y el ejemplo histórico real queda fuera del repositorio.

### Pruebas y validación

- **33/33 pruebas automatizadas aprobadas** en la versión funcional Web 1.3.7 publicada, con compilación reproducible.
- Validación del propietario con datos sintéticos y un inventario histórico real.
- Inferencia real de Qwen2.5 1.5B validada por el propietario en Chrome, localhost, WebGPU y NVIDIA RTX 3080, con el inventario sintético multisección. Resultado: 3/3 secciones verificadas, 7/7 campos homologados y 6/6 columnas validadas.
- El modelo avanzado 3B presentó un fallo de descarga y permanece pendiente de validación en ese equipo. Las pruebas automatizadas de IA usan respuestas simuladas para verificar los contratos y la validación determinística.
- Las imágenes de inventario, optimización y reporte corresponden a la ejecución real de la aplicación con datos sintéticos. La captura de IA registra una segunda ejecución real satisfactoria de Qwen 1.5B en Chrome nativo de Windows con GPU NVIDIA Ampere, FP16 y Worker.

### Evolución histórica

| Etapa | Evolución |
| --- | --- |
| Excel / VBA y Solver | Planeamiento de mezclas a partir de inventarios de Ore Control, balances y objetivos de producción. |
| Python / Streamlit | Migración del flujo de trabajo hacia una herramienta interactiva con optimización y visualización de stocks. |
| Web 1.3 + IA | Migración al navegador, importación bilingüe, procesamiento local, optimización y reporte de extracción. |
| Web 1.3.7 | Reconocimiento semántico multisección mediante Qwen local, validación por decisiones y diagnóstico WebGPU. |

## English

### Mine production planning and ore blending

JCY Mining Blending Optimizer is a mining engineering solution for daily gold mine production planning. It combines Ore Control inventory, intelligent data interpretation and mathematical optimization to recommend extraction quantities from available ore blocks and support daily dry-tonnage and gold-grade targets.

The final operational user is the **mine shift supervisor**. The supervisor uses the blending report by bench, blast project and ore block as a reference when coordinating loading and haulage equipment with Planning and Operations. The application recommends ore sources and quantities. Equipment assignment, fleet dispatch and mining sequence are managed by the operations team.

[View the actual optimizer screenshot](docs/images/blending-optimization.png) · [View the stock dashboard](docs/images/dashboard-stock.png)

### Operational deliverable for the mine shift supervisor

**[Open or download the complete operational PDF report](docs/examples/daily-blending-report.pdf)** · [High-resolution preview](docs/images/operational-report.png)

The A4 landscape report converts the mathematical results into a reviewable block-by-block extraction proposal. It identifies mining benches, blast projects, letter-coded ore blocks and references, HG/MG/LG grade classes (red/green/blue), recommended dry tonnes and remaining stock for scheduled sources, per-source gold grade and contained gold, daily tonnage and grade targets, grade tolerance and weighted blend grade. A face-level summary groups the recommended blocks by bench and blast project.

The real synthetic example schedules **10,000 dry tonnes at 0.7000 g/t Au**, within the 0.6700–0.7300 g/t band, with 225.06 oz of contained gold across three faces and four blocks. Planning and Operations review the proposal before execution.

### Operational workflow

```mermaid
flowchart TD
    A[Ore Control] --> B[Ore inventory]
    B --> C[Local AI interpretation]
    C --> D[Deterministic validation]
    D --> E[Mathematical optimization]
    E --> F[Operational PDF report]
    F --> G[Mine shift supervisor]
    G --> H[Equipment coordination and daily plan execution]
```

The stock dashboard displays dry tonnes, gold grade, accessibility and inventory by bench, blast project and HG/MG/LG class. The synthetic example contains seven sources, totaling 25,300 t with 23,500 t accessible and 1,800 t inaccessible.

### Local artificial intelligence

The importer reads Excel (`.xlsx`, `.xlsm`) and CSV directly in the browser. WebLLM, WebGPU and Qwen2.5 Instruct identify candidate headers, repeated sections and column mappings. The supported options are 0.5B, 1.5B (default) and 3B (advanced), with FP16/FP32 variants.

- Explicit grade labels are preserved. Model decisions and responses are visible, independently validated against the original data and available for review.
- The deterministic historical reader structurally detects the three `STOCKS_MINERAL` sections, reads cached remaining tonnes and grades, preserves excluded-row references and supports manual profiles and local rules. Macros are never executed.
- GPU negotiation and diagnostics support Worker execution and page-context fallback. No API key is required, and model weights are held temporarily in RAM.

[View the real AI Smart Import screenshot](docs/images/ai-smart-import.png). The screenshot records successful Qwen2.5 1.5B Instruct FP16 inference in a Worker in native Windows Chrome, using an NVIDIA Ampere GPU with WebGPU. The application verified all three sections, seven fields and six columns.

AI assists inventory interpretation. The mathematical engine calculates the blend and independently verifies feasibility.

### Mathematical optimization

The recommended dry-tonnage variable `x_i` is bounded by each accessible source's stock, with zero extraction from inaccessible sources. Total extraction must equal target tonnage `T`. The weighted grade `Σ(x_i · g_i) / T` must lie within the target `G` and its specified tolerance `ε`.

Grade mode determines the attainable grade interval and uses bounded transfers. Cost mode applies continuous linear programming via `javascript-lp-solver`. Historical NNLS comparison by ore class and sensitivity, shortage and unreachable-grade scenarios support planning analysis.

### Technology architecture

The static bilingual interface uses HTML, CSS and JavaScript. SheetJS handles inventory files, WebLLM 0.2.89 and WebGPU deliver local inference, `javascript-lp-solver` supports mathematical optimization, jsPDF produces operational reports and esbuild bundles the application. Automated tests run with Node.js and `node:test`.

[Detailed technical architecture](ARCHITECTURE.md) · [Changelog](CHANGELOG.md)

### Installation and local execution

```bash
git clone https://github.com/Juancarlosyepez/jcy-mining-blending-optimizer.git
cd jcy-mining-blending-optimizer
npm ci
npm test
npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open `http://localhost:8000`. Verified environment: Node.js 26, npm 11 and Python 3.10 (optional static server). WebGPU requires a compatible browser, HTTPS or localhost, sufficient GPU memory and internet access for model downloads. Inventory processing and inference run locally. The real historical workbook is excluded from the repository.

### Testing and validation

- **33/33 automated tests passed** for published Web 1.3.7, with a reproducible build.
- Owner validation using synthetic data and a real historical inventory.
- The owner validated real Qwen2.5 1.5B inference in Chrome, localhost and WebGPU on an NVIDIA RTX 3080. The synthetic multi-section inventory yielded 3/3 verified sections, 7/7 mapped fields and 6/6 columns validated by Qwen.
- Advanced 3B encountered a download failure and awaits validation on that device. Automated AI tests use simulated responses to check validation contracts.
- Inventory, optimization and operational report images were captured from the real application using synthetic data. The AI screenshot records a second successful real Qwen 1.5B run in native Windows Chrome with an NVIDIA Ampere GPU, FP16 and Worker execution.

### Historical evolution

1. **Excel / VBA and Solver** — inventory-based blending, production targets and material balances.
2. **Python / Streamlit** — interactive stock visualization and mathematical optimization workflow.
3. **Web 1.3 + AI** — browser-native bilingual application, local import, optimization and operational reporting.
4. **Web 1.3.7** — multi-section semantic recognition through local Qwen inference, decision-level validation and WebGPU diagnostics.

## Autor / Author

**Juan Carlos Yépez Callo**

[Portafolio profesional / Professional portfolio — Mi laboratorio de IA](https://jcy-laboratorio-ia.juancarlosyepezc.chatgpt.site) · [Aplicación publicada / Live application](https://jcy-mining-blending-optimizer.juancarlosyepezc.chatgpt.site)

### Procedencia / Source provenance

Web 1.3.7 was recovered from the original ChatGPT Sites source repository. The original Git history is preserved. / Web 1.3.7 fue recuperada del repositorio fuente original de ChatGPT Sites y conserva su historial Git.

- Project / Proyecto: `appgprj_6b3453658b688191a14a7c446be2c980`
- Validated deployment / Despliegue validado: `appgdep_6b349c9fa04c8191a1a9b13c31617302`
- Original source commit / Commit fuente original: `f44ef6a30a89de9419ad2f53e44e51da018d14d3`
- npm package metadata / Metadatos del paquete npm: `1.3.1`
