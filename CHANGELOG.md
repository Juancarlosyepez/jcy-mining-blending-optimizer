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
