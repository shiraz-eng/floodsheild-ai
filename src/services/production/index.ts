// Production adapter placeholder. Deliberately NOT implemented in Phase 5: real data access needs authentication and
// RLS-backed queries (Phase 6). Every call fails with a clear, safe error instead of returning fake or empty data.
import { AppError } from "@/lib/errors";
import type { ReadServices } from "@/services/types";

const notImplemented = (): never => {
  throw new AppError("NOT_IMPLEMENTED", "Production data access is not available yet (planned for Phase 6).");
};

export const productionServices: ReadServices = {
  mode: "production",
  alerts: { listPublished: notImplemented, get: notImplemented },
  shelters: { list: notImplemented },
  requests: { listOwn: notImplemented, listAll: notImplemented },
  needs: { list: notImplemented },
};
