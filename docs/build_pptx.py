#!/usr/bin/env python3
"""
Genera Aventon.pptx — pitch deck NATIVO y editable (cajas de texto reales,
tablas reales), con branding del Tec de Monterrey.

Estructura: narrativa (gancho) → cómo funciona el software a detalle →
impacto cuantificado para 5,800 alumnos (tiempo, dinero, CO₂, calidad de vida).

Todas las métricas de impacto se calculan abajo con supuestos explícitos.

Uso:  .ppt-venv/bin/python docs/build_pptx.py
"""
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

# =============================================================================
# MODELO DE IMPACTO  —  supuestos explícitos y conservadores
# =============================================================================
ALUMNOS            = 5800          # población del campus
DIAS_CLASE_ANIO    = 180          # días hábiles escolares al año
ASISTENCIA         = 0.85         # un usuario viaja en promedio 85% de los días de clase
KM_PROMEDIO        = 11.0         # km por trayecto (casa ↔ campus), un sentido
TRAYECTOS_DIA      = 2            # ida y vuelta
CO2_KG_POR_KM      = 0.21         # mismo factor que usa el software
PRECIO_GASOLINA    = 24.0         # MXN por litro (referencia)
RENDIMIENTO_KM_L   = 12.0         # km por litro de un auto promedio
COSTO_KM           = PRECIO_GASOLINA / RENDIMIENTO_KM_L  # MXN por km recorrido (~$2/km)
MIN_AHORRO_TRAFICO = 10           # min/día ahorrados por menos tráfico y búsqueda de parqueo
VALOR_HORA         = 50.0         # MXN/hora (valor conservador del tiempo del estudiante)

# Ocupación: 1 conductor lleva en promedio 2 pasajeros (grupos de 3).
PASAJEROS_PROMEDIO = 2
# No todo pasajero tenía auto propio; factor conservador de autos realmente retirados.
FRAC_PASAJERO_CON_AUTO = 0.60

def km_usuario_anio():
    # km que cada usuario recorre al año en su commute (si fuera solo)
    return KM_PROMEDIO * TRAYECTOS_DIA * DIAS_CLASE_ANIO * ASISTENCIA

def escenario(tasa):
    usuarios = ALUMNOS * tasa
    grupos = usuarios / (1 + PASAJEROS_PROMEDIO)          # cada grupo = 1 conductor + pax
    pasajeros = grupos * PASAJEROS_PROMEDIO
    # autos realmente retirados de la calle (solo pasajeros que SÍ tenían auto)
    retirados = pasajeros * FRAC_PASAJERO_CON_AUTO
    # km del sistema que dejan de recorrerse = km de los autos retirados
    km_evitados = retirados * km_usuario_anio()
    # CO2 evitado
    co2_kg = km_evitados * CO2_KG_POR_KM
    co2_ton = co2_kg / 1000
    # Dinero AHORRADO NETO del sistema = costo de los km que ya no se recorren
    ahorro_dinero = km_evitados * COSTO_KM
    # Ahorro por alumno que deja su auto (para la slide de calidad de vida)
    costo_alumno = km_usuario_anio() * COSTO_KM
    # Tiempo: todos los usuarios ganan min/día (días efectivos = asistencia)
    horas_anio = usuarios * MIN_AHORRO_TRAFICO * DIAS_CLASE_ANIO * ASISTENCIA / 60
    valor_tiempo = horas_anio * VALOR_HORA
    # Árboles equivalentes (un árbol ~21 kg CO2/año)
    arboles = co2_kg / 21
    return {
        "tasa": tasa, "usuarios": usuarios, "retirados": retirados,
        "co2_ton": co2_ton, "ahorro_dinero": ahorro_dinero,
        "horas_anio": horas_anio, "valor_tiempo": valor_tiempo,
        "arboles": arboles, "costo_alumno": costo_alumno,
    }

ESC_CONS = escenario(0.30)
ESC_REAL = escenario(0.50)
ESC_AMB  = escenario(0.70)
ESC_TOT  = escenario(1.00)   # toda la escuela (techo)

def money(x):
    return "$" + f"{x:,.0f}"

def num(x):
    return f"{x:,.0f}"


# =============================================================================
# ESTILO
# =============================================================================
TEC_BLUE = RGBColor(0x00, 0x33, 0xA0)
TEC_DARK = RGBColor(0x00, 0x20, 0x5C)
ACCENT   = RGBColor(0x00, 0xA6, 0xD6)
GREEN    = RGBColor(0x10, 0xB9, 0x81)
GREEN_DK = RGBColor(0x05, 0x7A, 0x55)
AMBER    = RGBColor(0xF5, 0x9E, 0x0B)
WHITE    = RGBColor(0xFF, 0xFF, 0xFF)
INK      = RGBColor(0x0F, 0x17, 0x2A)
SLATE    = RGBColor(0x47, 0x55, 0x69)
LIGHT    = RGBColor(0xEE, 0xF2, 0xF9)
PALE     = RGBColor(0xDC, 0xE7, 0xFB)

prs = Presentation()
prs.slide_width  = Inches(13.333)
prs.slide_height = Inches(7.5)
SW, SH = prs.slide_width, prs.slide_height
BLANK = prs.slide_layouts[6]


def slide():
    return prs.slides.add_slide(BLANK)

def rect(s, x, y, w, h, fill, line=None, shape=MSO_SHAPE.RECTANGLE):
    shp = s.shapes.add_shape(shape, x, y, w, h)
    shp.fill.solid(); shp.fill.fore_color.rgb = fill
    if line is None: shp.line.fill.background()
    else: shp.line.color.rgb = line
    shp.shadow.inherit = False
    return shp

def tbox(s, x, y, w, h, anchor=MSO_ANCHOR.TOP):
    tb = s.shapes.add_textbox(x, y, w, h)
    tf = tb.text_frame; tf.word_wrap = True; tf.vertical_anchor = anchor
    return tb, tf

def para(p, text, size, color, bold=False, align=PP_ALIGN.LEFT, after=8):
    p.text = text; p.alignment = align; p.space_after = Pt(after)
    for r in p.runs:
        r.font.size = Pt(size); r.font.bold = bold
        r.font.color.rgb = color; r.font.name = "Calibri"
    return p

def band(s, color=TEC_BLUE):
    rect(s, 0, 0, SW, Inches(0.28), color)

def footer(s, n, dark=False):
    _, tf = tbox(s, Inches(11.6), Inches(7.05), Inches(1.5), Inches(0.35))
    para(tf.paragraphs[0], f"Aventón · {n}", 9,
         RGBColor(0xBF,0xD3,0xFF) if dark else SLATE, align=PP_ALIGN.RIGHT, after=0)

def header(title, subtitle=None):
    s = slide(); rect(s, 0, 0, SW, SH, WHITE); band(s)
    _, tf = tbox(s, Inches(0.7), Inches(0.42), Inches(12), Inches(1.1))
    para(tf.paragraphs[0], title, 30, TEC_BLUE, bold=True, after=2)
    if subtitle:
        p = tf.add_paragraph(); para(p, subtitle, 15, SLATE, after=0)
    rect(s, Inches(0.72), Inches(1.5), Inches(1.5), Inches(0.06), ACCENT)
    return s

def bullets(s, items, x=Inches(0.8), y=Inches(1.8), w=Inches(11.8), h=Inches(5.0),
            size=18, gap=12):
    _, tf = tbox(s, x, y, w, h)
    first = True
    for it in items:
        p = tf.paragraphs[0] if first else tf.add_paragraph(); first = False
        if isinstance(it, tuple): txt, color, bold = it
        else: txt, color, bold = it, INK, False
        para(p, "•  " + txt, size, color, bold=bold, after=gap)

def stat_card(s, x, y, w, h, big, label, fill=TEC_BLUE, big_color=WHITE,
              label_color=None, big_size=36):
    rect(s, x, y, w, h, fill)
    _, tf = tbox(s, x, y + Inches(0.12), w, h - Inches(0.2), MSO_ANCHOR.MIDDLE)
    para(tf.paragraphs[0], big, big_size, big_color, bold=True, align=PP_ALIGN.CENTER, after=4)
    p = tf.add_paragraph()
    para(p, label, 13, label_color or PALE, align=PP_ALIGN.CENTER, after=0)


n = 0

# ============================================================ 1 · PORTADA
n += 1
s = slide()
rect(s, 0, 0, SW, SH, TEC_BLUE)
rect(s, 0, SH-Inches(2.3), SW, Inches(2.3), TEC_DARK)
rect(s, 0, SH-Inches(2.3), Inches(4.4), Inches(0.1), ACCENT)
_, tf = tbox(s, Inches(0.9), Inches(1.5), Inches(11.6), Inches(2.6))
para(tf.paragraphs[0], "Aventón", 66, WHITE, bold=True, after=4)
p = tf.add_paragraph(); para(p, "El campus que viaja junto.", 30, ACCENT, bold=True, after=10)
p = tf.add_paragraph()
para(p, "Carpooling exclusivo del Tec que convierte tu camino diario en horas de servicio social.",
     19, WHITE, after=0)
_, tf = tbox(s, Inches(0.9), SH-Inches(1.95), Inches(11.6), Inches(1.6))
para(tf.paragraphs[0], "Menos autos. Menos CO₂. Más comunidad.", 20, WHITE, bold=True, after=4)
p = tf.add_paragraph()
para(p, "Propuesta de prueba piloto · Tecnológico de Monterrey", 14, RGBColor(0x9F,0xC9,0xFF), after=0)

# ============================================================ 2 · GANCHO / PROBLEMA
n += 1
s = header("Cada mañana, el mismo desperdicio")
cards = [
    ("5,800", "alumnos llegan al\nmismo campus", TEC_BLUE),
    ("1 por auto", "la mayoría viaja\nsolo", AMBER),
    ("= tráfico, gasto\ny CO₂", "multiplicado por\nmiles, cada día", GREEN_DK),
]
x = Inches(0.8)
for big, lab, col in cards:
    stat_card(s, x, Inches(2.1), Inches(3.75), Inches(2.2), big, lab, fill=col, big_size=30)
    x += Inches(4.0)
rect(s, Inches(0.8), Inches(4.9), Inches(11.75), Inches(1.5), LIGHT)
_, tf = tbox(s, Inches(1.1), Inches(5.0), Inches(11.2), Inches(1.3), MSO_ANCHOR.MIDDLE)
para(tf.paragraphs[0],
     "Los estudiantes ya hacen el viaje. Solo falta hacerlo juntos —",
     21, INK, bold=True, after=4)
p = tf.add_paragraph()
para(p, "y que ese viaje valga como impacto comunitario.", 21, TEC_BLUE, bold=True, after=0)
footer(s, n)

# ============================================================ 3 · LA IDEA
n += 1
s = header("La idea", "Una frase lo resume")
rect(s, Inches(1.3), Inches(2.2), Inches(10.7), Inches(1.8), TEC_BLUE)
_, tf = tbox(s, Inches(1.7), Inches(2.3), Inches(9.9), Inches(1.6), MSO_ANCHOR.MIDDLE)
para(tf.paragraphs[0],
     "Comparte el camino al Tec y acredita horas de servicio social por hacerlo.",
     26, WHITE, bold=True, align=PP_ALIGN.CENTER, after=0)
bullets(s, [
    ("Exclusivo @tec.mx — una comunidad cerrada y de confianza.", INK, True),
    "Sin dinero de por medio: el valor es el impacto, no el cobro.",
    "Equilibra tu rol: a veces llevas, a veces te llevan (regla 50/50).",
    "Cada viaje validado suma horas y resta CO₂, de forma medible.",
], y=Inches(4.3), size=18, gap=13)
footer(s, n)

# ============================================================ 4 · CÓMO FUNCIONA (recorrido)
n += 1
s = header("Cómo funciona el software", "El recorrido del estudiante, de inicio a fin")
steps = [
    ("1", "Acceso", "Entra solo con @tec.mx vía Google. Ningún correo externo pasa."),
    ("2", "Registro", "Licencia, placas, datos del coche y perfil. Un admin lo valida."),
    ("3", "Publica / busca", "Como conductor ofrece ruta; como pasajero pide aventón."),
    ("4", "Match por cercanía", "Solo ves a quien se queda de paso: ≤ 500 m o ≤ 5 min de desvío."),
    ("5", "Coordinan", "Chat con mensajes rápidos; ruta y distancia en el mapa."),
    ("6", "Cierran el viaje", "Foto en vivo + hora → el admin valida → suben horas y CO₂."),
]
y = Inches(1.95)
for num_, head, desc in steps:
    rect(s, Inches(0.8), y, Inches(0.62), Inches(0.62), TEC_BLUE, shape=MSO_SHAPE.OVAL)
    _, tf = tbox(s, Inches(0.8), y, Inches(0.62), Inches(0.62), MSO_ANCHOR.MIDDLE)
    para(tf.paragraphs[0], num_, 20, WHITE, bold=True, align=PP_ALIGN.CENTER, after=0)
    _, tf = tbox(s, Inches(1.65), y-Inches(0.02), Inches(10.9), Inches(0.72), MSO_ANCHOR.MIDDLE)
    para(tf.paragraphs[0], head, 17, INK, bold=True, after=1)
    p = tf.add_paragraph(); para(p, desc, 14, SLATE, after=0)
    y += Inches(0.83)
footer(s, n)

# ============================================================ 5 · PRIVACIDAD / PROXIMIDAD
n += 1
s = header("Privacidad por diseño: la regla de proximidad",
           "El mapa y el chat están bloqueados por defecto")
_, tf = tbox(s, Inches(0.8), Inches(1.85), Inches(11.7), Inches(0.8))
para(tf.paragraphs[0],
     "Solo se desbloquea el contacto entre personas cuyo viaje realmente coincide:",
     18, INK, after=0)
stat_card(s, Inches(1.3), Inches(2.9), Inches(4.9), Inches(1.7), "≤ 500 m",
          "entre el pasajero y la ruta del conductor", fill=TEC_BLUE, big_size=38)
stat_card(s, Inches(7.1), Inches(2.9), Inches(4.9), Inches(1.7), "≤ 5 min",
          "de desvío para recogerlo", fill=ACCENT, big_size=38, label_color=WHITE)
bullets(s, [
    "Evita contactos irrelevantes y protege la ubicación de cada quien.",
    "Hace que cada match sea útil: alguien que de verdad te queda de paso.",
], y=Inches(4.95), size=17, gap=11)
footer(s, n)

# ============================================================ 6 · EL VASO (motor)
n += 1
s = header("El motor “El Vaso”: acreditación justa",
           "Horas visibles, equilibradas y con incentivo a compartir más")
bullets(s, [
    ("Metas graduadas de 60, 120 y 180 horas, visualizadas como un vaso que se llena.", INK, True),
    "Regla 50/50: la mitad de tus horas como pasajero y la mitad como conductor.",
    "El excedente desbalanceado queda pendiente hasta que equilibras tu rol.",
], y=Inches(1.85), size=18, gap=11)
# tabla de bonificación
rows, cols = 4, 5
tshape = s.shapes.add_table(rows, cols, Inches(1.5), Inches(3.9), Inches(10.3), Inches(2.5))
table = tshape.table
for c, h in enumerate(["Meta", "1 pax", "2 pax", "3 pax", "4 pax"]):
    cell = table.cell(0, c); cell.fill.solid(); cell.fill.fore_color.rgb = TEC_BLUE
    cell.vertical_anchor = MSO_ANCHOR.MIDDLE
    para(cell.text_frame.paragraphs[0], h, 16, WHITE, bold=True, align=PP_ALIGN.CENTER, after=0)
for r, row in enumerate([["60 h","30","60","60","90"],
                         ["120 h","60","90","120","180"],
                         ["180 h","90","120","180","180"]], 1):
    for c, v in enumerate(row):
        cell = table.cell(r, c); cell.fill.solid()
        cell.fill.fore_color.rgb = LIGHT if r % 2 else WHITE
        cell.vertical_anchor = MSO_ANCHOR.MIDDLE
        para(cell.text_frame.paragraphs[0], v, 15, TEC_BLUE if c==0 else INK,
             bold=(c==0), align=PP_ALIGN.CENTER, after=0)
_, tf = tbox(s, Inches(1.5), Inches(6.55), Inches(10.3), Inches(0.5))
para(tf.paragraphs[0], "Más pasajeros por viaje = más crédito. Entre más compartes, más vale.",
     14, SLATE, bold=True, align=PP_ALIGN.CENTER, after=0)
footer(s, n)

# ============================================================ 7 · EVIDENCIA / CONFIANZA
n += 1
s = header("Evidencia verificada: que las horas sean reales")
bullets(s, [
    ('Al cerrar: se registra la hora de recogida y se toma una foto en vivo (sin galería).', INK, False),
    "La foto muestra a los participantes del viaje con su credencial visible.",
    "La evidencia entra en estado “en revisión del administrador”.",
    ("Solo tras la validación del admin se actualizan el Vaso y el CO₂ ahorrado.", TEC_BLUE, True),
], y=Inches(1.9), size=18, gap=14)
rect(s, Inches(0.8), Inches(5.4), Inches(11.75), Inches(1.0), LIGHT)
_, tf = tbox(s, Inches(1.1), Inches(5.5), Inches(11.2), Inches(0.8), MSO_ANCHOR.MIDDLE)
para(tf.paragraphs[0],
     "Hoja de ruta: apoyo automático (visión por computadora) para verificar caras y credenciales.",
     15, SLATE, after=0)
footer(s, n)

# ============================================================ 8 · ARQUITECTURA (cómo está hecho)
n += 1
s = header("Cómo está construido", "Listo para piloto, pensado para escalar")
left = [
    ("Aplicación", TEC_BLUE, True),
    "Web/móvil (React) — funciona en cualquier teléfono, sin instalar.",
    "Mapa con OpenStreetMap y rutas en vivo.",
    "Cámara nativa para la evidencia del viaje.",
]
right = [
    ("Plataforma", TEC_BLUE, True),
    "Base de datos segura (Supabase) con reglas de acceso por usuario.",
    "Login Google restringido a @tec.mx.",
    "Publicación en la nube (Vercel), actualizaciones inmediatas.",
]
bullets(s, left, x=Inches(0.8), y=Inches(1.95), w=Inches(5.8), size=15, gap=10)
bullets(s, right, x=Inches(6.9), y=Inches(1.95), w=Inches(5.6), size=15, gap=10)
rect(s, Inches(0.8), Inches(5.3), Inches(11.75), Inches(1.1), TEC_BLUE)
_, tf = tbox(s, Inches(1.1), Inches(5.4), Inches(11.2), Inches(0.9), MSO_ANCHOR.MIDDLE)
para(tf.paragraphs[0],
     "Costo de infraestructura para el piloto: prácticamente cero (planes gratuitos).",
     17, WHITE, bold=True, after=0)
footer(s, n)

# ============================================================ 9 · IMPACTO — intro / supuestos
n += 1
s = header("El impacto, en números", "Si el campus de 5,800 alumnos lo adopta")
bullets(s, [
    ("Supuestos conservadores y transparentes:", INK, True),
    f"{num(KM_PROMEDIO)} km por trayecto · {TRAYECTOS_DIA} trayectos/día · {DIAS_CLASE_ANIO} días de clase (asistencia {int(ASISTENCIA*100)}%).",
    f"Al compartir, 1 conductor lleva en promedio {PASAJEROS_PROMEDIO} pasajeros; solo contamos como retirado al {int(FRAC_PASAJERO_CON_AUTO*100)}% que sí tenía auto.",
    f"Ahorro medido como km que el sistema deja de recorrer × ${COSTO_KM:.1f}/km · factor {CO2_KG_POR_KM} kg CO₂/km.",
    f"Tiempo ahorrado por menos tráfico/parqueo: {MIN_AHORRO_TRAFICO} min/día por usuario.",
], y=Inches(1.9), size=16, gap=12)
rect(s, Inches(0.8), Inches(5.3), Inches(11.75), Inches(1.1), LIGHT)
_, tf = tbox(s, Inches(1.1), Inches(5.4), Inches(11.2), Inches(0.9), MSO_ANCHOR.MIDDLE)
para(tf.paragraphs[0],
     "Modelamos 3 niveles de adopción. Las cifras que siguen son del escenario realista (50%).",
     16, TEC_BLUE, bold=True, after=0)
footer(s, n)

# ============================================================ 10 · IMPACTO — tarjetas clave (50%)
n += 1
s = header("Impacto anual · escenario realista (50% de adopción)",
           f"{num(ESC_REAL['usuarios'])} estudiantes usando Aventón")
cards = [
    (money(ESC_REAL["ahorro_dinero"]), "ahorrados en gasolina\nal año", GREEN_DK),
    (f"{num(ESC_REAL['co2_ton'])} ton", "de CO₂ que no se\nemiten al año", TEC_BLUE),
    (f"{num(ESC_REAL['horas_anio'])}", "horas de vida recuperadas\n(menos tráfico)", ACCENT),
    (f"{num(ESC_REAL['retirados'])}", "autos menos circulando\nal campus", AMBER),
]
x = Inches(0.7)
for big, lab, col in cards:
    stat_card(s, x, Inches(2.2), Inches(2.95), Inches(2.5), big, lab, fill=col,
              big_size=26, label_color=WHITE)
    x += Inches(3.05)
rect(s, Inches(0.7), Inches(5.2), Inches(11.95), Inches(1.2), LIGHT)
_, tf = tbox(s, Inches(1.0), Inches(5.3), Inches(11.4), Inches(1.0), MSO_ANCHOR.MIDDLE)
para(tf.paragraphs[0],
     f"Equivale a plantar ~{num(ESC_REAL['arboles'])} árboles al año — y a devolver "
     f"{money(ESC_REAL['valor_tiempo'])} en tiempo a los estudiantes.",
     17, TEC_BLUE, bold=True, after=0)
footer(s, n)

# ============================================================ 11 · IMPACTO — escenarios (tabla)
n += 1
s = header("Cuánto crece el impacto con la adopción",
           "Del arranque al techo si todo el campus participa")
rows, cols = 5, 5
tshape = s.shapes.add_table(rows, cols, Inches(0.8), Inches(2.0), Inches(11.75), Inches(3.5))
table = tshape.table
heads = ["Adopción", "Usuarios", "Ahorro gasolina/año", "CO₂ evitado/año", "Horas de vida/año"]
for c, h in enumerate(heads):
    cell = table.cell(0, c); cell.fill.solid(); cell.fill.fore_color.rgb = TEC_BLUE
    cell.vertical_anchor = MSO_ANCHOR.MIDDLE
    para(cell.text_frame.paragraphs[0], h, 14, WHITE, bold=True, align=PP_ALIGN.CENTER, after=0)
rowsdata = [
    ("30% (conservador)", ESC_CONS),
    ("50% (realista)",     ESC_REAL),
    ("70% (ambicioso)",    ESC_AMB),
    ("100% (todo el campus)", ESC_TOT),
]
for r, (name, e) in enumerate(rowsdata, 1):
    vals = [name, num(e["usuarios"]), money(e["ahorro_dinero"]),
            f"{num(e['co2_ton'])} ton", num(e["horas_anio"])]
    highlight = name.startswith("50")
    for c, v in enumerate(vals):
        cell = table.cell(r, c); cell.fill.solid()
        cell.fill.fore_color.rgb = PALE if highlight else (LIGHT if r % 2 else WHITE)
        cell.vertical_anchor = MSO_ANCHOR.MIDDLE
        para(cell.text_frame.paragraphs[0], v, 13,
             TEC_BLUE if (c == 0 or highlight) else INK,
             bold=(c == 0 or highlight), align=PP_ALIGN.CENTER, after=0)
_, tf = tbox(s, Inches(0.8), Inches(5.7), Inches(11.75), Inches(0.9))
para(tf.paragraphs[0],
     f"Techo con todo el campus: {money(ESC_TOT['ahorro_dinero'])} y "
     f"{num(ESC_TOT['co2_ton'])} toneladas de CO₂ evitadas al año.",
     16, GREEN_DK, bold=True, align=PP_ALIGN.CENTER, after=0)
footer(s, n)

# ============================================================ 12 · CALIDAD DE VIDA
n += 1
s = header("Más que números: calidad de vida",
           "Lo que cambia para cada estudiante")
bullets(s, [
    (f"Recupera ~{MIN_AHORRO_TRAFICO} min cada día — tiempo para dormir, estudiar o descansar.", INK, True),
    f"Ahorra alrededor de {money(ESC_REAL['costo_alumno'])} al año en gasolina si deja el auto.",
    "Llega menos estresado: sin buscar parqueo ni pelear el tráfico solo.",
    "Conoce gente de su propia comunidad — red y pertenencia.",
    "Cumple su servicio social sin trámites extra: el camino diario ya cuenta.",
], y=Inches(1.95), size=18, gap=15)
footer(s, n)

# ============================================================ 13 · POR QUÉ AHORA / PILOTO
n += 1
s = header("La prueba piloto", "Bajo riesgo, aprendizaje rápido")
bullets(s, [
    ("Qué pedimos: aval de Servicio Social y difusión a un grupo inicial.", INK, True),
    "Qué medimos: adopción, calidad de los matches, horas acreditadas, CO₂.",
    "Costo de infraestructura: cercano a cero durante el piloto.",
    "Riesgo controlado: comunidad cerrada @tec.mx y validación por admin.",
    "Resultado esperado: evidencia real para decidir el despliegue a todo el campus.",
], y=Inches(1.95), size=18, gap=14)
footer(s, n)

# ============================================================ 14 · CIERRE / CTA
n += 1
s = slide()
rect(s, 0, 0, SW, SH, TEC_BLUE)
rect(s, 0, SH-Inches(0.12), SW, Inches(0.12), ACCENT)
_, tf = tbox(s, Inches(0.9), Inches(2.0), Inches(11.6), Inches(3.0), MSO_ANCHOR.MIDDLE)
para(tf.paragraphs[0], "El campus ya hace el viaje.", 40, WHITE, bold=True, after=6)
p = tf.add_paragraph(); para(p, "Hagámoslo juntos — y que cuente.", 40, ACCENT, bold=True, after=18)
p = tf.add_paragraph()
para(p, f"Hasta {num(ESC_TOT['co2_ton'])} toneladas de CO₂ y {money(ESC_TOT['ahorro_dinero'])} "
        "al año de potencial para el Tec.", 18, WHITE, after=4)
p = tf.add_paragraph()
para(p, "Aventón · Carpooling con impacto · Tecnológico de Monterrey", 15,
     RGBColor(0x9F,0xC9,0xFF), after=0)

prs.save("docs/Aventon.pptx")
print("OK ·", len(prs.slides._sldIdLst), "diapositivas → docs/Aventon.pptx")
print("\n--- Verificación de métricas (escenario realista 50%) ---")
print("Usuarios:", num(ESC_REAL["usuarios"]))
print("Autos retirados/día:", num(ESC_REAL["retirados"]))
print("Ahorro gasolina/año:", money(ESC_REAL["ahorro_dinero"]))
print("CO2 evitado/año (ton):", num(ESC_REAL["co2_ton"]))
print("Horas de vida/año:", num(ESC_REAL["horas_anio"]))
print("Árboles eq.:", num(ESC_REAL["arboles"]))
print("--- Techo 100% ---")
print("Ahorro:", money(ESC_TOT["ahorro_dinero"]), "| CO2 ton:", num(ESC_TOT["co2_ton"]))
