import { redirect } from "next/navigation";
import { getSession } from "@/app/actions/auth";
import { getGastosDelDia, getResumenGastosDia } from "@/app/actions/gastos";
import { getCategoriasGasto } from "@/app/actions/configuracion";
import { GastosPanel } from "@/components/gastos/GastosPanel";
import { fechaMexico } from "@/lib/fecha";

// Hoy en México. Esta página se arma en el servidor (Railway, en UTC): sin la zona, desde las
// 18:00 de México ya sería "mañana" y los empleados verían otro día.
const fechaHoy = () => fechaMexico();

export default async function GastosPage({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const params = await searchParams;
  // Empleados siempre ven el día de hoy
  const fecha = session.rol === "EMPLEADO" ? fechaHoy() : (params.fecha ?? fechaHoy());

  const [gastos, resumen, categoriasRaw] = await Promise.all([
    getGastosDelDia(fecha),
    getResumenGastosDia(fecha),
    getCategoriasGasto(),
  ]);

  const categorias = categoriasRaw
    .filter(c => c.activa)
    .map(c => ({ id: c.id, nombre: c.nombre }));

  return (
    <div className="flex flex-col h-full gap-4">
      <div>
        <h1 className="text-xl font-bold text-white">Gastos</h1>
        <p className="text-sm text-gray-400">Registro de gastos del local</p>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto">
        <GastosPanel
          gastos={gastos}
          categorias={categorias}
          resumen={resumen}
          fecha={fecha}
          rol={session.rol}
        />
      </div>
    </div>
  );
}
