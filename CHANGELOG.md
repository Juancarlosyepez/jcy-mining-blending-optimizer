# Web 1.3 + AI
Browser-only version of the 1.3 source, with instant demo, bilingual inventory, optimizer, historical comparison, sensitivity, profiles, PDF and local AI mapping. No original Excel data or API keys. Full WebGPU inference requires validation on a compatible GPU.

## Web 1.3.2 — Inventario de mineral
- Dashboard de stock reorganizado según el flujo operativo de la versión Streamlit.
- Filtros independientes de banco, proyecto y clase; indicadores ponderados del inventario filtrado; accesibilidad y cobertura.
- Desglose HG/MG/LG y gráficos apilados separados por banco y proyecto, con totales y detalle agrupable.
- La edición de fuentes por bloque permanece debajo del resumen. Los filtros no modifican el optimizador.

## Web 1.3.3 — Importación Excel histórica y robustez de IA
- Lectura directa de las tres secciones repetidas de STOCKS_MINERAL, detectadas por su estructura y no por nombre de archivo. Usa exclusivamente Tn Existente, ley, acceso y la identificación de cada bloque; ignora subtotales y reportes, nunca reconstruye celdas vacías.
- Meta diaria desde los valores cacheados, vista previa y exclusiones trazables por fila, sin ejecutar macros.
- Qwen2.5 0.5B cuantizado con selección FP16/FP32 y diagnóstico de cuota; control explícito para reparar únicamente las descargas locales del modelo.
- Alternativa determinística por encabezados y perfiles de columnas, etiquetada como sin IA. La IA no modifica los cálculos ni sustituye los perfiles históricos.

## Web 1.3.4 — Inferencia real para estructuras complejas
- Qwen2.5 1.5B por defecto y 3B opcional; 0.5B como alternativa de menor precisión.
- Backend de artefactos temporal en RAM, sin uso de Cache Storage, IndexedDB u OPFS para los pesos; nueva descarga al cerrar el importador.
- Reconocimiento estructural independiente: bloques candidatos de encabezados, tipos de valores y coordenadas Excel. El LLM selecciona secciones y mapea campos vía JSON restringido.
- La respuesta se valida; si el libro coincide con el formato histórico, se contrasta con el lector determinístico y no se sustituye silenciosamente una respuesta incorrecta.
- Ejemplo sintético multisección, sin datos del libro original.
- 23 pruebas unitarias aprobadas; verificación de la respuesta simulada con el Excel original. Inferencia WebGPU real aún pendiente de hardware compatible.

## Web 1.3.5 — Negociación WebGPU
- El propio contexto que ejecuta Qwen selecciona el adaptador: alta potencia, preferencia predeterminada y bajo consumo, sin forzar adaptadores inseguros.
- El runtime WebLLM usa el adaptador seleccionado y el modelo FP16/FP32 vinculado a sus características.
- Si el worker no consigue adaptador, se reintenta con el motor WebLLM local en el contexto de página.
- Diagnóstico de adaptador y memoria separado; información de contexto, modelo y GPU; sugerencia de reducir tamaño solo ante errores de memoria.

## Web 1.3.6 — Reconocimiento LLM por etapas
- Clasificación de cada encabezado candidato y selección independiente de las seis columnas compartidas usando respuestas JSON restringidas a opciones existentes.
- Validación de cada respuesta, con hasta dos reintentos del campo o sección rechazado; nunca se completa una respuesta del modelo mediante reglas silenciosas.
- Detección de contradicciones con sinónimos explícitos y columnas duplicadas; validación histórica independiente y trazabilidad visible de coordenadas.
- Progreso por etapa, misma sesión WebGPU y pesos en RAM, sin descargar pesos para cada consulta.
- 31 pruebas automatizadas, incluyendo respuestas simuladas correctas e inválidas y reconciliación del ejemplo multisección. La inferencia real con NVIDIA queda pendiente de prueba en el equipo del usuario.

## Web 1.3.7 — Reconocimiento semántico de respuesta breve
- Las etiquetas inequívocas de clase de mineral se leen literalmente como datos, sin exigir que un modelo adivine información explícita; las clases ambiguas siguen requiriendo interpretación.
- Cada columna se selecciona mediante inferencia real de Qwen con opciones numeradas y salida textual breve, sin gramática JSON (las respuestas se comprueban contra las opciones y las etiquetas).
- Las opciones rechazadas por contradicción semántica no se reutilizan; se repite únicamente la decisión fallida. Nunca se completa un campo con reglas si Qwen no lo resuelve.
- Diagnóstico visible con origen de cada decisión, respuesta, selección y resultado de validación.
- 33 pruebas automatizadas de contrato y procesamiento con respuestas simuladas; reconciliación del archivo histórico y del ejemplo sintético. La calidad real de inferencia debe validarse en WebGPU.

## 2026-12-30 — Recuperación del código original / Original source recovery

- Recuperación del repositorio fuente de ChatGPT Sites, versión 7, commit `f44ef6a30a89de9419ad2f53e44e51da018d14d3`, conservando sus siete commits originales. / Recovered the ChatGPT Sites source repository, version 7, preserving its seven original commits.
- Instalación reproducible con `npm ci`, 33 pruebas automatizadas aprobadas y compilación sin diferencias en los recursos web recuperados. / Reproducible installation with `npm ci`, 33 passing automated tests and a build matching the recovered web assets.
- Documentación bilingüe, arquitectura y exclusiones de archivos locales. / Bilingual documentation, architecture and local file exclusions.

## 2026-12-30 — Mejora documental / Documentation improvement

- README bilingüe orientado al planeamiento diario de producción y al reporte operativo para el jefe de guardia mina. / Bilingual README centered on daily production planning and the mine shift supervisor's operational report.
- Capturas reales del inventario sintético, optimización matemática e inferencia Qwen2.5 1.5B FP16 validada mediante WebGPU en NVIDIA Ampere. / Actual screenshots of the synthetic inventory, mathematical optimization and validated Qwen2.5 1.5B FP16 inference through WebGPU on NVIDIA Ampere.
- Ejemplo PDF operativo generado desde la aplicación y vista previa en alta resolución, con datos sintéticos. / Operational PDF example generated in the application and high-resolution preview using synthetic data.
- Mejora documental de Web 1.3.7; código, algoritmos y archivos compilados de la versión publicada sin cambios. / Web 1.3.7 documentation improvement; published code, algorithms and build assets unchanged.
