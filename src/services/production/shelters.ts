import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { unwrap } from "./errors";

export const SHELTER_FRESH_MIN = 6 * 60; // proposed freshness window (docs/DATABASE_SCHEMA.md, TS-6)

export const occupancySchema = z.object({
  id: z.uuid(),
  occupancy: z.coerce
    .number({ error: "Enter a whole number." })
    .int("Enter a whole number.")
    .min(0, "Occupancy cannot be negative.")
    .max(100000),
});

export interface ShelterRow {
  id: string;
  name: string;
  location: string;
  capacity: number;
  occupancy: number;
  verified: boolean;
  updatedAt: string;
  fresh: boolean;
  available: boolean;
  simulated: boolean;
  /** Public facility position (null when none recorded). Shelters are public once verified; never used for private requests. */
  latitude: number | null;
  longitude: number | null;
}
type Raw = {
  id: string;
  name: string;
  location: string;
  capacity: number;
  occupancy: number;
  verification_status: string;
  updated_at: string;
  simulated: boolean;
  latitude: number | string | null;
  longitude: number | string | null;
};

/** RLS: public roles see verified shelters only; responders/government see all. "available" requires verified AND fresh AND free space. */
export async function listShelters(): Promise<ShelterRow[]> {
  const sb = await createClient();
  const rows = unwrap(
    await sb
      .from("shelters")
      .select("id,name,location,capacity,occupancy,verification_status,updated_at,simulated,latitude,longitude")
      .order("name"),
  ) as Raw[];
  const now = Date.now();
  return rows.map((r) => {
    const fresh = (now - new Date(r.updated_at).getTime()) / 60000 <= SHELTER_FRESH_MIN;
    const verified = r.verification_status === "verified";
    return {
      id: r.id,
      name: r.name,
      location: r.location,
      capacity: r.capacity,
      occupancy: r.occupancy,
      verified,
      updatedAt: r.updated_at,
      fresh,
      available: verified && fresh && r.occupancy < r.capacity,
      simulated: r.simulated,
      latitude: r.latitude == null ? null : Number(r.latitude),
      longitude: r.longitude == null ? null : Number(r.longitude),
    };
  });
}
export async function updateOccupancy(raw: unknown) {
  const i = occupancySchema.parse(raw);
  const sb = await createClient();
  unwrap(await sb.from("shelters").update({ occupancy: i.occupancy, updated_at: new Date().toISOString() }).eq("id", i.id));
}
export async function verifyShelter(id: string) {
  const sb = await createClient();
  unwrap(
    await sb
      .from("shelters")
      .update({ verification_status: "verified", updated_at: new Date().toISOString() })
      .eq("id", z.uuid().parse(id)),
  );
}
