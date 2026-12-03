// Persistent on every page (TS-3, FR-8): scenario data is simulated, never live.
export function SimulatedBanner() {
  return (
    <div role="status" className="bg-amber-400 px-4 py-2 text-center text-sm font-semibold text-black">
      SIMULATED DEMONSTRATION — all data is fictional scenario data, not live flood or emergency information. In a real emergency contact
      official emergency services.
    </div>
  );
}
