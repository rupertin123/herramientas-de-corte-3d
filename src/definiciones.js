// Definiciones textuales de la cátedra (presentación "Geometría de las Herramientas de Corte" y TP3).
export const DEFINICIONES = {
  desprendimiento: 'Superficie de la herramienta sobre la cual desliza la viruta. Con el plano de referencia forma el ángulo de desprendimiento γ.',
  incidencia_p: 'Superficie de la herramienta que enfrenta a la superficie de corte de la pieza. Con el plano de filo forma el ángulo de incidencia α.',
  incidencia_s: 'Superficie de la herramienta que enfrenta a la superficie ya trabajada. Forma el ángulo de incidencia frontal α\'.',
  punta: 'Radio de enlace entre el filo principal y el secundario. Influye en el acabado superficial y en la resistencia de la punta.',
  plano_punta: 'Pequeño plano entre los filos (plaquitas "wiper"; TP3 fig. 4: 0,8 a 1,6 mm a 5–10°). Permite aumentar el avance o mejorar el acabado.',
  cuerpo: 'Cuerpo o vástago: parte de la herramienta (de sección cuadrada o circular) que sirve para fijarla a la máquina.',
  base: 'Base: apoya en el portaherramientas. El plano de referencia es paralelo a la base y pasa por la punta.',
  hombro: 'Hombro: escalón entre el mango y la parte cortante afilada.',
  hombro_c: 'Hombro: escalón entre el mango y la parte cortante afilada.',
  rompevirutas: 'Rompevirutas integral de escalón (clase de control de viruta): modificación de la cara de desprendimiento que obliga a la viruta a curvarse más que en su formación natural, para que el material endurecido se rompa. Cotas: bisel eₙ (desde el filo), longitud lₙ y profundidad. Buscado: viruta arqueada conexa (forma de C o de 9, que entre en un cuadrado de 1 pulgada).',
  asiento: 'Asiento donde se apoya la plaquita.',
};

export const TEXTO_ANGULOS = [
  ['α', 'Incidencia', 'Entre la superficie de incidencia y la superficie de corte (o el plano de filo), medido en el plano de definición. Siempre > 0. Evita el rozamiento con la pieza. Aceros: ≈8° HSS, ≈6° metal duro. Menor en desbaste (más avance ⇒ más fuerza) y con herramientas menos tenaces. Condición de trabajo: α > φ (hélice del avance, crítica en el roscado).'],
  ['β', 'Filo', 'Entre la superficie de incidencia y la de desprendimiento. Da robustez al filo. α + β + γ = 90°: no se elige, resulta de α y γ. Mayor para piezas duras, menor para blandas. β chico penetra mejor pero conduce menos calor y puede romperse.'],
  ['γ', 'Desprendimiento', 'Entre la cara de desprendimiento y el plano de referencia. Puede ser + o −. Influye en los esfuerzos, la potencia y el tipo de viruta. Metal duro −6 a 25°, HSS 0 a 30°. γ negativo ⇒ el filo trabaja a compresión (metal duro en corte interrumpido, cerámica, fundición); no se usa con HSS (sólo resiste 500–600 °C).'],
  ['λ', 'Inclinación de filo', 'Entre el filo principal y el plano de referencia (se ve en el plano de filo). λ > 0: el filo está por debajo del plano de referencia (desciende desde la punta hacia el mango) y la viruta se aleja de la pieza; λ < 0: la viruta se enrosca hacia la pieza y la punta queda protegida (el primer contacto no es en la punta). Valores −10° a +10°; negativo para materiales duros y frágiles, 0° en acabado; 5–8° alcanzan para dirigir la viruta. Ojo: el libro de Forn Valls usa la convención OPUESTA para el signo de λ.'],
  ['κ', 'Situación (posición) de filo', 'Entre la proyección del filo principal en el plano de referencia y la generatriz de la superficie trabajada (dirección del avance). Modifica las dimensiones de la viruta (no su sección S = a·p), la entrada gradual y la fuerza radial.'],
  ['κ\'', 'Situación del filo secundario', 'Entre la proyección del filo secundario y la generatriz. Evita el roce del flanco secundario con la superficie trabajada; no menor de 5°. Cuanto menor, mejor acabado y más calor conducido.'],
  ['ε', 'Punta', 'Entre las proyecciones de los filos en el plano de referencia. κ + ε + κ\' = 180°. Desbaste 80–90°, semiacabado 55–60°, acabado 35°.'],
  ['α\'', 'Incidencia frontal', 'Entre la superficie de incidencia secundaria y un plano perpendicular al de referencia que pasa por el filo secundario.'],
  ['R', 'Radio de punta', 'Arco tangente a los dos filos. HSS: R ≈ 4a o p/4; metal duro: R ≈ 2a o p/8. Se toma el mayor de los dos. Placas de metal duro: 0,2 a 2,4 mm. Rugosidad máx. ≈ a²/(8R). Un R muy grande ⇒ roce y vibraciones.'],
];
