import type { Lang } from "./types";

type Dict = Record<string, { es: string; en: string }>;

export const STR: Dict = {
  appName: { es: "Aventón", en: "Aventón" },
  tagline: { es: "Carpooling con impacto · Tec de Monterrey", en: "Carpooling with impact · Tec de Monterrey" },

  // onboarding
  selectCampus: { es: "Selecciona tu campus", en: "Select your campus" },
  continue: { es: "Continuar", en: "Continue" },
  signInGoogle: { es: "Iniciar sesión con Google", en: "Sign in with Google" },
  onlyTec: { es: "Solo correos @tec.mx", en: "Only @tec.mx emails" },
  emailLabel: { es: "Correo institucional", en: "Institutional email" },
  invalidEmail: { es: "Correo inválido. Debe terminar en @tec.mx", en: "Invalid email. Must end in @tec.mx" },
  register: { es: "Registro completo", en: "Full registration" },
  documents: { es: "Documentos", en: "Documents" },
  driverLicense: { es: "Licencia de conducir", en: "Driver's license" },
  schoolId: { es: "ID escolar (@tec.mx)", en: "School ID (@tec.mx)" },
  plates: { es: "Placas", en: "Plates" },
  vehicle: { es: "Datos del coche", en: "Vehicle data" },
  make: { es: "Marca", en: "Make" },
  model: { es: "Modelo", en: "Model" },
  color: { es: "Color", en: "Color" },
  socialProfile: { es: "Perfil social", en: "Social profile" },
  objective: { es: "Objetivo en la app", en: "Goal in the app" },
  description: { es: "Descripción", en: "Description" },
  music: { es: "Gusto musical", en: "Music taste" },
  submitReg: { es: "Enviar registro", en: "Submit registration" },
  simulateAdmin: { es: "Simular aprobación de Admin", en: "Simulate Admin approval" },
  pendingApproval: { es: "Registro en revisión del administrador…", en: "Registration under admin review…" },
  goalLabel: { es: "Meta de horas", en: "Hours goal" },

  // género y preferencia de rondas
  gender: { es: "Género", en: "Gender" },
  genderFemale: { es: "Femenino", en: "Female" },
  genderMale: { es: "Masculino", en: "Male" },
  genderNonBinary: { es: "No binario", en: "Non-binary" },
  genderUndisclosed: { es: "Prefiero no decir", en: "Prefer not to say" },
  sameGenderOnly: { es: "Solo viajar con personas de mi mismo género", en: "Only ride with people of my same gender" },
  sameGenderHint: {
    es: "Al activarlo, en el mapa y en los viajes solo verás e interactuarás con personas de tu mismo género.",
    en: "When on, the map and trips only show and match you with people of your same gender.",
  },
  genderFilterActive: { es: "Filtro de género activo", en: "Gender filter on" },

  // aviso de privacidad
  privacyTitle: { es: "Aviso de privacidad", en: "Privacy notice" },
  privacyAccept: { es: "He leído y acepto el aviso de privacidad", en: "I have read and accept the privacy notice" },
  privacyRead: { es: "Leer aviso de privacidad", en: "Read privacy notice" },
  privacyRequired: { es: "Debes aceptar el aviso de privacidad para continuar.", en: "You must accept the privacy notice to continue." },

  // home
  home: { es: "Inicio", en: "Home" },
  driver: { es: "Conductor", en: "Driver" },
  passenger: { es: "Pasajero", en: "Passenger" },
  publish: { es: "Publicar", en: "Publish" },
  publishTrip: { es: "Publicar viaje", en: "Publish trip" },
  publishRequest: { es: "Publicar solicitud", en: "Publish request" },
  agenda: { es: "Agenda", en: "Schedule" },
  mapProximity: { es: "Mapa y proximidad", en: "Map & proximity" },
  lawOfGlass: { es: "Ley de Vaso", en: "Law of the Glass" },
  impact: { es: "Impacto", en: "Impact" },
  settings: { es: "Configuración", en: "Settings" },
  goal_meta: { es: "Meta (viaje activo)", en: "Goal (active trip)" },
  admin: { es: "Admin", en: "Admin" },
  activeTrip: { es: "Viaje activo", en: "Active trip" },
  noActiveTrip: { es: "No tienes un viaje activo", en: "No active trip" },

  // agenda
  futureTrips: { es: "Viajes agendados futuros", en: "Scheduled future trips" },
  seats: { es: "Cupo", en: "Seats" },
  maxSeats: { es: "Máx. 4 pasajeros", en: "Max. 4 passengers" },
  confirm: { es: "Confirmar", en: "Confirm" },
  cancel: { es: "Cancelar", en: "Cancel" },
  cancelled: { es: "Cancelado", en: "Cancelled" },
  full: { es: "Lleno", en: "Full" },

  // map / proximity
  barraHoras: { es: "Barra de horas", en: "Time bar" },
  nearby: { es: "cercanos", en: "nearby" },
  locked: { es: "Bloqueado", en: "Locked" },
  unlocked: { es: "Disponible", en: "Available" },
  lockedByProximity: { es: "Bloqueado por proximidad (>500 m y desvío >5 min)", en: "Locked by proximity (>500 m and detour >5 min)" },
  openChat: { es: "Abrir chat", en: "Open chat" },
  distance: { es: "Distancia", en: "Distance" },
  detour: { es: "Desvío", en: "Detour" },

  // chat
  chat: { es: "Chat", en: "Chat" },
  presetMsgs: { es: "Mensajes pre-pensados", en: "Preset messages" },
  openMsg: { es: "Mensaje abierto…", en: "Open message…" },
  send: { es: "Enviar", en: "Send" },
  viewProfile: { es: "Ver perfil", en: "View profile" },

  // profile
  profile: { es: "Perfil", en: "Profile" },
  vasoLevel: { es: "Nivel en el Vaso", en: "Glass level" },

  // vaso
  rules: { es: "Reglas de acreditación", en: "Accreditation rules" },
  rule5050: { es: "Regla 50% / 50%", en: "50% / 50% rule" },
  rule5050desc: { es: "Al menos 50% de tus horas como Pasajero y 50% como Conductor.", en: "At least 50% of your hours as Passenger and 50% as Driver." },
  bonusMatrix: { es: "Matriz de bonificación por pasajeros", en: "Passenger bonus matrix" },
  co2Saved: { es: "CO₂ ahorrado", en: "CO₂ saved" },
  pendingBalance: { es: "Saldo pendiente (desbalance)", en: "Pending balance (imbalance)" },
  pendingBalanceDesc: { es: "Horas de conductor en espera de equilibrar tu lado de pasajero.", en: "Driver hours waiting to balance your passenger side." },
  theGlass: { es: "El Vaso", en: "The Glass" },

  // settings
  language: { es: "Lenguaje", en: "Language" },
  spanish: { es: "Español", en: "Spanish" },
  english: { es: "Inglés", en: "English" },
  save: { es: "Guardar", en: "Save" },
  logout: { es: "Cerrar sesión", en: "Log out" },
  resetData: { es: "Reiniciar datos de prueba", en: "Reset demo data" },

  // meta
  metaFlow: { es: "Ejecución del viaje", en: "Trip execution" },
  step1pickup: { es: "Pasajero recogido — anotar hora", en: "Passenger picked up — log time" },
  step2evidence: { es: "Mandar evidencia", en: "Send evidence" },
  step3confirm: { es: "Se actualizan el vaso y el impacto", en: "The glass and impact are updated" },
  pickupLogged: { es: "Hora de recogida registrada", en: "Pickup time logged" },
  takePhoto: { es: "Tomar foto", en: "Take photo" },
  retake: { es: "Repetir", en: "Retake" },
  submitEvidence: { es: "Enviar evidencia", en: "Submit evidence" },
  evidenceSent: { es: "Evidencia enviada a revisión del admin", en: "Evidence sent to admin review" },
  cameraOnly: { es: "Solo cámara en vivo — no se permite galería", en: "Live camera only — gallery not allowed" },
  simCamera: { es: "Simular cámara (sin cámara física)", en: "Simulate camera (no physical camera)" },

  // verificación por GPS / swipe
  swipeStart: { es: "Desliza para iniciar el viaje", en: "Swipe to start the trip" },
  swipeEnd: { es: "Desliza para terminar el viaje", en: "Swipe to end the trip" },
  tripInProgress: { es: "Viaje en curso", en: "Trip in progress" },
  trackingLive: { es: "Ubicación en vivo activa", en: "Live location on" },
  trackingSim: { es: "Ubicación simulada (sin GPS)", en: "Simulated location (no GPS)" },
  pointsCaptured: { es: "puntos registrados", en: "points recorded" },
  locationPermission: {
    es: "Esta app usará tu ubicación solo durante el viaje para verificar que viajaron juntos.",
    en: "This app uses your location only during the trip to verify you traveled together.",
  },
  verifying: { es: "Verificando co-ubicación…", en: "Verifying co-location…" },
  verifPassed: { es: "Verificado por GPS: viajaron juntos", en: "GPS-verified: you traveled together" },
  verifLow: { es: "Coincidencia GPS baja — se requiere foto de respaldo", en: "Low GPS match — backup photo required" },
  togetherPct: { es: "Tiempo juntos", en: "Time together" },
  backupPhoto: { es: "Foto de respaldo (obligatoria)", en: "Backup photo (required)" },
  sendToReview: { es: "Enviar a revisión del admin", en: "Send to admin review" },
  gpsVerification: { es: "Verificación por ubicación", en: "Location verification" },
  whoRides: { es: "¿Con quién viajas?", en: "Who are you riding with?" },
  simTogether: { es: "Simular: SÍ fueron juntos", en: "Simulate: traveled together" },
  simApart: { es: "Simular: NO fueron juntos", en: "Simulate: did NOT travel together" },

  // buscador y recomendaciones
  search: { es: "Buscar", en: "Search" },
  searchPlaceholder: { es: "Buscar por nombre…", en: "Search by name…" },
  recommended: { es: "Recomendados para ti", en: "Recommended for you" },
  myPartners: { es: "Con quien me he subido", en: "People I've ridden with" },
  noPartnersYet: { es: "Aún no tienes compañeros de viaje.", en: "No ride partners yet." },
  ridesCount: { es: "viajes", en: "rides" },
  searchOnlyNearby: {
    es: "Solo puedes contactar a personas con proximidad (≤500 m) o ruta similar (≤5 min).",
    en: "You can only contact people with proximity (≤500 m) or similar route (≤5 min).",
  },
  reasonHistorial: { es: "Ya han viajado juntos", en: "You've ridden together" },
  reasonCercania: { es: "Muy cerca de ti", en: "Very close to you" },
  reasonRuta: { es: "En tu ruta", en: "On your route" },
  reasonMixto: { es: "Buena coincidencia", en: "Good match" },
  match: { es: "coincidencia", en: "match" },
  favorite: { es: "Favorito", en: "Favorite" },
  addFavorite: { es: "Marcar favorito", en: "Add favorite" },
  removeFavorite: { es: "Quitar favorito", en: "Remove favorite" },
  favorites: { es: "Favoritos", en: "Favorites" },
  noResults: { es: "Sin resultados en tu rango.", en: "No results in your range." },

  // admin
  adminPanel: { es: "Panel de administrador", en: "Admin panel" },
  pendingRegs: { es: "Registros pendientes", en: "Pending registrations" },
  pendingEvidence: { es: "Evidencias pendientes", en: "Pending evidence" },
  approve: { es: "Aprobar", en: "Approve" },
  reject: { es: "Rechazar", en: "Reject" },
  nothingPending: { es: "Nada pendiente", en: "Nothing pending" },
  approved: { es: "Aprobado", en: "Approved" },

  // misc
  back: { es: "Volver", en: "Back" },
  origin: { es: "Origen", en: "Origin" },
  dest: { es: "Destino", en: "Destination" },
  date: { es: "Fecha", en: "Date" },
  time: { es: "Hora", en: "Time" },
  km: { es: "km", en: "km" },
  hours: { es: "h", en: "h" },
  passengers: { es: "pasajeros", en: "passengers" },
};

export function t(key: keyof typeof STR, lang: Lang): string {
  const entry = STR[key];
  return entry ? entry[lang] : (key as string);
}
