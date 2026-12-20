# Herramientas de corte en 3D

Visor interactivo para estudiar **geometría de herramientas de corte, formación de la viruta, fuerzas y problemas de mecanizado**. Está en español, es gratis y de código abierto.

### ▶ [Abrir el visor](https://rupertin123.github.io/herramientas-de-corte-3d/)

Funciona en cualquier navegador actual, en computadora o celular. No hay que instalar nada ni registrarse.

![Viruta](capturas/1_viruta.png)

## Usarlo sin conexión

Descargá `Herramientas_de_corte_3D.html` de la [última versión](https://github.com/rupertin123/herramientas-de-corte-3d/releases/latest) y abrilo con doble clic. Es un solo archivo de 1 MB que no necesita internet: se puede copiar a un pendrive o subir al aula virtual.

## Qué se puede hacer

- Mover α, β, γ (también negativo), λ, κ, κ', ε y R, y ver cómo cambia el sólido. Los ángulos se miden sobre el modelo.
- Ver la **viruta** desprenderse: cambia con los ángulos, el avance, la profundidad, la fricción, el material y el rompevirutas.
- Cortar el modelo por la sección A-A para ver la cuña y el plano de cizalladura.
- Ver las **fuerzas** sobre la herramienta y comparar "antes" y "ahora" al mover un control.
- Recorrer **24 problemas** de trabajos prácticos (torneado, limado, taladrado, fresado, rectificado, selección de plaquitas y de muelas), con la resolución oculta hasta que la pidas.
- Usar los modelos en SolidWorks u otro CAD: carpeta [`modelos_STEP`](modelos_STEP).

| Corte por la sección A-A | Fuerzas |
|---|---|
| ![Sección](capturas/2_corteAA.png) | ![Fuerzas](capturas/4_fuerzas.png) |
| **Tornillo sin fin** | **Problema resuelto** |
| ![Sin fin](capturas/5_sinfin.png) | ![TP1](capturas/6_tp1.png) |

## Alcance y límites

- Es material de estudio hecho por un estudiante. **No es una publicación oficial de la Universidad Nacional de Río Cuarto.**
- La viruta es un modelo geométrico basado en Merchant, no una simulación por elementos finitos. El radio de enrollamiento sin rompevirutas es cualitativo.
- Las fuerzas son estimaciones para comparar tendencias, no para dimensionar.
- α casi no modifica la viruta ni la fuerza de corte en este modelo: su efecto está en el roce y el desgaste del flanco.
- Varias resoluciones son propias y pueden admitir otras respuestas. Cada una lo aclara.

## Bibliografía

- G. Boothroyd, *Fundamentos del corte de metales y de las máquinas-herramienta*.
- R. Forn Valls, *Herramientas de corte*.
- M. Groover, *Fundamentos de manufactura moderna*.
- S. Kalpakjian, *Manufactura, ingeniería y tecnología*.
- Sandvik Coromant, *Tecnología de mecanizado de metal* y guía CoroKey.
- Presentaciones, clases y trabajos prácticos de Tecnología Mecánica (335), UNRC. No se redistribuyen acá.

## Compilar

```bash
npm install
python3 build.py   # genera index.html
```

## Errores y sugerencias

Si encontrás un error técnico, abrí un [issue](https://github.com/rupertin123/herramientas-de-corte-3d/issues). Licencia MIT: se puede usar, copiar y modificar citando al autor.
