# Component Inventory
Single implementation per component under `src/components/` (no per-portal duplicates). Built on Tailwind 4 tokens + Radix primitives (dialog, tabs, dropdown-menu) in the shadcn copy-in style (ADR-0016); no shadcn CLI was run and no `components.json` exists.

| Area | Component | File | Notes |
|---|---|---|---|
| Shell | PortalShell, Logo, NavList, breadcrumbs, mobile drawer, account menu, connectivity toggle, offline banner, skip link | `layouts/portal-shell.tsx`, `layouts/nav-config.ts, layouts/portal-layout.tsx` | one shell, nav config per portal |
| Buttons/links | Button (primary/secondary/danger/ghost), LinkButton | `ui/core.tsx` | 44 px min height |
| Layout | Card, CardHeader, PageHeader | `ui/core.tsx` | |
| Status | Tag, SeverityTag, StatusTag, SyncBadge, SimulatedMark | `ui/core.tsx`, `feedback/states.tsx` | icon + text, never color-only |
| KPI | Kpi | `ui/core.tsx` | |
| Timeline | Timeline | `ui/core.tsx` | |
| Forms | Field (label/hint/error/required/aria), Input, Textarea, Select (native) | `ui/core.tsx` | |
| Overlays | Dialog (modal + side drawer), Tabs/TabPanel, Menu/MenuItem | `ui/overlay.tsx` | Radix |
| Data | DataTable (search, filters, sort with aria-sort, pagination, empty state) | `ui/data-table.tsx` | |
| States | Skeleton, EmptyState, ErrorState, Banner (critical/warning/info/offline) | `feedback/states.tsx` | |
| Charts | TrendChart, SimpleBar, Donut | `charts/charts.tsx` | recharts; data table alternative on Analytics |
| Map | MapPanel (layers, legend, timestamp, simulated mark), MapShell + PakistanMap (Leaflet, OSM tiles, Pakistan boundaries; Phase 10.1, ADR-0035) | `maps/*.tsx` | client-only |
| Domain | OfficialAlertCard, UserReportLabel, AdvisoryMark, CapacityBar, FreshnessTag, AvailabilityTag, AssistanceProgress, area/team/org lookups | `shared/domain.tsx` | shared by both portals |
| Planner | PlannerPanel (context, 3 sections, evidence list, uncertainty, mode tags, authorization banner, loading/unavailable) | `features/ai-planner/planner-panel.tsx` | |
| Page-level shared | ReportForm (help + damage), NotificationsPage, SettingsPage | `features/*` | |
| Data/state | scenario (typed), store (`useProto`, actions) | `data/demo/*`, `data/demo/store.ts` | |

Not built (deferred/post-MVP): file uploader, toast system, tooltip, date-range picker, virtualized tables.
Dependencies added for this prototype: `lucide-react`, `leaflet`, `react-leaflet`, `recharts`, `clsx`, `tailwind-merge`, `@radix-ui/react-{dialog,tabs,dropdown-menu}`, dev `@types/leaflet`. (`class-variance-authority` and Radix select/tooltip were installed then removed unused.)
