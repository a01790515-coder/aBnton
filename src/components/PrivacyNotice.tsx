import { X } from "lucide-react";
import { useApp } from "../store/AppStore";

/**
 * Aviso de privacidad (borrador conforme a la LFPDPPP mexicana).
 * IMPORTANTE: este texto debe ser revisado por el área legal / de protección de
 * datos del Tec antes del lanzamiento. Se incluye como base funcional del piloto.
 */
export function PrivacyNotice({ onClose }: { onClose: () => void }) {
  const { lang } = useApp();
  const es = lang === "es";

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50" onClick={onClose}>
      <div
        className="flex max-h-[85vh] w-full max-w-md flex-col rounded-t-3xl bg-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 p-4">
          <h2 className="text-lg font-extrabold text-slate-800">{es ? "Aviso de privacidad" : "Privacy notice"}</h2>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full bg-slate-100 text-slate-500">
            <X size={18} />
          </button>
        </div>

        <div className="scroll-area space-y-3 p-5 text-sm leading-relaxed text-slate-700">
          {es ? <SpanishBody /> : <EnglishBody />}
          <p className="pt-2 text-[11px] italic text-slate-400">
            {es
              ? "Borrador para la prueba piloto. Pendiente de revisión por el área legal/protección de datos del Tec."
              : "Draft for the pilot. Pending review by the Tec's legal / data-protection office."}
          </p>
        </div>
      </div>
    </div>
  );
}

function P({ h, children }: { h: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-0.5 font-bold text-tec">{h}</h3>
      <p>{children}</p>
    </div>
  );
}

function SpanishBody() {
  return (
    <>
      <p>
        <b>Aventón</b> (“la Plataforma”), proyecto de movilidad compartida para la comunidad del
        Tecnológico de Monterrey, es responsable del tratamiento de tus datos personales conforme a
        la Ley Federal de Protección de Datos Personales en Posesión de los Particulares.
      </p>
      <P h="1. Datos que recabamos">
        Correo institucional @tec.mx, nombre, matrícula (ID escolar), género, fotografía de perfil
        opcional, datos del vehículo (marca, modelo, color, placas), licencia de conducir, ubicación
        aproximada de origen/destino, historial de viajes, mensajes dentro del chat y fotografías de
        evidencia de los viajes.
      </P>
      <P h="2. Finalidades">
        Verificar tu pertenencia a la comunidad del Tec; coordinar viajes compartidos; calcular y
        acreditar horas de servicio social; estimar el impacto ambiental; validar evidencias; y dar
        seguridad y soporte a la comunidad. No usamos tus datos con fines comerciales ni los
        vendemos.
      </P>
      <P h="3. Datos sensibles y ubicación">
        El género y tu ubicación aproximada se tratan con tu consentimiento para habilitar el
        emparejamiento por cercanía y la preferencia de viajar con personas de tu mismo género. La
        ubicación precisa no se comparte públicamente; solo se usa para calcular proximidad.
      </P>
      <P h="4. Verificación de viajes por ubicación">
        Para acreditar un viaje, mientras esté en curso (desde que deslizas “iniciar” hasta
        “terminar”) la Plataforma registra periódicamente la ubicación GPS de tu dispositivo y la
        del otro participante, con el único fin de confirmar que viajaron juntos. El rastreo
        <b> se detiene al terminar el viaje</b> y no continúa después. Solo se guarda la traza del
        trayecto, no tu ubicación permanente.
      </P>
      <P h="5. Fotografía de respaldo">
        Si la coincidencia de ubicación es baja, se solicita una fotografía tomada en el momento
        como respaldo. Esa foto se usa únicamente para que un administrador valide el viaje; no se
        publica.
      </P>
      <P h="6. Compromiso de puntualidad y penalizaciones">
        Al confirmar un viaje adquieres un compromiso con el resto de los participantes. Para
        proteger la seriedad de la comunidad aplican las siguientes penalizaciones por
        incumplimiento, que aceptas expresamente al registrarte:
        <span className="mt-1 block rounded-lg bg-amber-50 px-3 py-2 text-amber-800 ring-1 ring-amber-200">
          • <b>No presentarte</b> a un viaje confirmado: <b>$100 MXN</b>.<br />
          • <b>Llegar tarde</b> al punto de encuentro: <b>$50 MXN</b>.
        </span>
        Durante la prueba piloto estas penalizaciones <b>no se cobran automáticamente</b>; se
        registran como adeudo y strikes de reputación que afectan tu prioridad en los
        emparejamientos. El mecanismo de cobro, en su caso, se informará antes de activarse.
      </P>
      <P h="7. Transferencias">
        Usamos proveedores de infraestructura (p. ej. servicios de base de datos y autenticación)
        que procesan datos por cuenta de la Plataforma bajo obligaciones de confidencialidad. No se
        realizan transferencias a terceros para fines distintos a los aquí descritos.
      </P>
      <P h="8. Tus derechos (ARCO)">
        Puedes Acceder, Rectificar, Cancelar u Oponerte al tratamiento de tus datos, así como
        revocar tu consentimiento, escribiendo al correo de contacto del proyecto. Puedes eliminar
        tu cuenta desde Configuración.
      </P>
      <P h="9. Conservación">
        Conservamos tus datos mientras mantengas tu cuenta activa y el tiempo necesario para la
        acreditación de horas. Las evidencias pueden conservarse para fines de auditoría del piloto.
      </P>
      <P h="10. Cambios">
        Este aviso puede actualizarse; te notificaremos los cambios relevantes dentro de la
        Plataforma.
      </P>
    </>
  );
}

function EnglishBody() {
  return (
    <>
      <p>
        <b>Aventón</b> (“the Platform”), a shared-mobility project for the Tec de Monterrey
        community, is responsible for processing your personal data under Mexico's data-protection
        law (LFPDPPP).
      </p>
      <P h="1. Data we collect">
        @tec.mx email, name, student ID, gender, optional profile photo, vehicle data, driver's
        license, approximate origin/destination, trip history, in-app chat messages and trip
        evidence photos.
      </P>
      <P h="2. Purposes">
        Verify you belong to the Tec community; coordinate shared rides; compute and credit
        community-service hours; estimate environmental impact; validate evidence; and keep the
        community safe. We do not sell your data.
      </P>
      <P h="3. Sensitive data and location">
        Gender and approximate location are processed with your consent to enable proximity matching
        and the same-gender ride preference. Precise location is never shared publicly.
      </P>
      <P h="4. Location-based trip verification">
        While a trip is in progress (from “start” to “end”), the Platform periodically records your
        device's GPS location and the other participant's, solely to confirm you traveled together.
        Tracking <b>stops when the trip ends</b> and does not continue afterward.
      </P>
      <P h="5. Backup photo">
        If the location match is low, a live photo is requested as backup, used only for an admin to
        validate the trip. It is never published.
      </P>
      <P h="6. Punctuality commitment and penalties">
        Confirming a trip is a commitment to the other participants. The following penalties apply
        and you accept them upon registering:
        <span className="mt-1 block rounded-lg bg-amber-50 px-3 py-2 text-amber-800 ring-1 ring-amber-200">
          • <b>No-show</b> on a confirmed trip: <b>$100 MXN</b>.<br />
          • <b>Arriving late</b> to the meeting point: <b>$50 MXN</b>.
        </span>
        During the pilot these penalties are <b>not charged automatically</b>; they are recorded as
        a debt and reputation strikes that affect your matching priority.
      </P>
      <P h="7. Your rights">
        You may access, rectify, cancel or object to the processing of your data, and withdraw
        consent, by contacting the project. You can delete your account in Settings.
      </P>
      <P h="8. Changes">
        This notice may change; we will notify relevant updates inside the Platform.
      </P>
    </>
  );
}
