export type MorpheusAppId =
  | "workspace"
  | "tools"
  | "docs"
  | "sheets"
  | "slides"
  | "pdf"
  | "draw";

export type MorpheusApp = {
  id: MorpheusAppId;
  name: string;
  role: string;
  href: string;
  departments: string[];
};

/**
 * The shipped Morpheus sites. Keep this list to deployments that answer today:
 * an app that is not live belongs in the catalog as "Under Development &
 * Stay Tuned", never as a link to a page that does not exist.
 */
export const apps: MorpheusApp[] = [
  {
    id: "workspace",
    name: "Workspace",
    role: "Pins, notes, recent work",
    href: "https://morpheus-workspace-cero.pages.dev/",
    departments: [],
  },
  {
    id: "tools",
    name: "Tools",
    role: "Everyday utilities",
    href: "https://morpheus-tools-cero.pages.dev/",
    departments: ["everyday-utilities"],
  },
  {
    id: "docs",
    name: "Docs",
    role: "Document editing",
    href: "https://morpheus-docs-cero.pages.dev/",
    departments: ["document-editing"],
  },
  {
    id: "sheets",
    name: "Sheets",
    role: "Spreadsheets",
    href: "https://morpheus-spreadsheet-cero.pages.dev/",
    departments: ["spreadsheets"],
  },
  {
    id: "slides",
    name: "Slides",
    role: "Presentations",
    href: "https://morpheus-slides-cero.pages.dev/",
    departments: ["presentations"],
  },
  {
    id: "pdf",
    name: "PDF",
    role: "PDF workbench",
    href: "https://morpheus-pdf-cero.pages.dev/",
    departments: ["pdf-workbench"],
  },
  {
    id: "draw",
    name: "Whiteboard",
    role: "Freeform drawing",
    href: "https://morpheus-draw-cero.pages.dev/",
    departments: ["whiteboard"],
  },
];

export const appsById = Object.fromEntries(
  apps.map((app) => [app.id, app]),
) as Record<MorpheusAppId, MorpheusApp>;

export function appForDepartment(departmentId: string) {
  return apps.find((app) => app.departments.includes(departmentId));
}

/** The six catalog departments that open a shipped app today. */
export const liveDepartmentCount = apps.reduce(
  (count, app) => count + app.departments.length,
  0,
);
