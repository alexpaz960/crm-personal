import { supabase } from "./supabase.js";

/* Traduce las filas de la base de datos a la forma que usa la interfaz. */

export async function cargarTodo() {
  const [items, subtareas, procesos, hitos, registros, conteos, tests] = await Promise.all([
    supabase.from("items").select("*").order("creado_el"),
    supabase.from("subtareas").select("*").order("orden"),
    supabase.from("procesos").select("*").order("orden"),
    supabase.from("hitos").select("*").order("orden"),
    supabase.from("registros_racha").select("*"),
    supabase.from("conteos").select("*"),
    supabase.from("tests").select("*").order("creado_el"),
  ]);

  const error = items.error || subtareas.error || procesos.error || hitos.error
    || registros.error || conteos.error || tests.error;
  if (error) throw error;

  return {
    items: items.data.map((i) => ({
      id: i.id,
      titulo: i.titulo,
      areaId: i.area_id,
      estado: i.estado,
      bucket: i.bucket,
      hechaEl: i.hecha_el,
      subtareas: subtareas.data
        .filter((s) => s.item_id === i.id)
        .map((s) => ({ id: s.id, titulo: s.titulo, done: s.done })),
    })),
    procesos: procesos.data.map((p) => ({
      id: p.id,
      titulo: p.titulo,
      areaId: p.area_id,
      tipo: p.tipo,
      objetivo: p.objetivo,
      siguientePaso: p.siguiente_paso,
      hitos: hitos.data
        .filter((h) => h.proceso_id === p.id)
        .map((h) => ({ id: h.id, label: h.label, done: h.done })),
      log: registros.data.filter((r) => r.proceso_id === p.id).map((r) => r.fecha),
      conteos: Object.fromEntries(
        conteos.data.filter((c) => c.proceso_id === p.id).map((c) => [c.fecha, c.valor])
      ),
      tests: tests.data
        .filter((t) => t.proceso_id === p.id)
        .map((t) => ({ id: t.id, fecha: t.fecha, aprobado: t.aprobado })),
    })),
  };
}

export async function crearItem(userId, { titulo, areaId, bucket }) {
  const { data, error } = await supabase
    .from("items")
    .insert({ user_id: userId, titulo, area_id: areaId, bucket })
    .select()
    .single();
  if (error) throw error;
  return { id: data.id, titulo: data.titulo, areaId: data.area_id, estado: data.estado, bucket: data.bucket, hechaEl: data.hecha_el, subtareas: [] };
}

const CAMPOS = { titulo: "titulo", areaId: "area_id", estado: "estado", bucket: "bucket", hechaEl: "hecha_el" };

export async function actualizarItem(id, patch) {
  const fila = {};
  for (const k of Object.keys(patch)) if (CAMPOS[k]) fila[CAMPOS[k]] = patch[k];
  const { error } = await supabase.from("items").update(fila).eq("id", id);
  if (error) throw error;
}

export async function borrarItem(id) {
  const { error } = await supabase.from("items").delete().eq("id", id);
  if (error) throw error;
}

export async function crearSubtarea(userId, itemId, titulo, orden) {
  const { data, error } = await supabase
    .from("subtareas")
    .insert({ user_id: userId, item_id: itemId, titulo, orden })
    .select()
    .single();
  if (error) throw error;
  return { id: data.id, titulo: data.titulo, done: data.done };
}

export async function actualizarSubtarea(id, done) {
  const { error } = await supabase.from("subtareas").update({ done }).eq("id", id);
  if (error) throw error;
}

export async function actualizarProceso(id, patch) {
  const fila = {};
  if (patch.siguientePaso !== undefined) fila.siguiente_paso = patch.siguientePaso;
  if (patch.titulo !== undefined) fila.titulo = patch.titulo;
  const { error } = await supabase.from("procesos").update(fila).eq("id", id);
  if (error) throw error;
}

export async function actualizarHito(id, done) {
  const { error } = await supabase.from("hitos").update({ done }).eq("id", id);
  if (error) throw error;
}

export async function fijarConteo(userId, procesoId, fecha, valor) {
  const { error } = await supabase
    .from("conteos")
    .upsert({ user_id: userId, proceso_id: procesoId, fecha, valor }, { onConflict: "proceso_id,fecha" });
  if (error) throw error;
}

export async function crearTest(userId, procesoId, fecha, aprobado) {
  const { data, error } = await supabase
    .from("tests")
    .insert({ user_id: userId, proceso_id: procesoId, fecha, aprobado })
    .select()
    .single();
  if (error) throw error;
  return { id: data.id, fecha: data.fecha, aprobado: data.aprobado };
}

export async function borrarTest(id) {
  const { error } = await supabase.from("tests").delete().eq("id", id);
  if (error) throw error;
}

export async function marcarRacha(userId, procesoId, fecha, activar) {
  if (activar) {
    const { error } = await supabase
      .from("registros_racha")
      .insert({ user_id: userId, proceso_id: procesoId, fecha });
    if (error && error.code !== "23505") throw error; // 23505 = ya existía
  } else {
    const { error } = await supabase
      .from("registros_racha")
      .delete()
      .eq("proceso_id", procesoId)
      .eq("fecha", fecha);
    if (error) throw error;
  }
}
