import type { ComponentType } from "react";
import { Calendar, FileSpreadsheet, Radar, Settings, Target, Upload, Users, Zap } from "./icons";
import { DashboardIcon, DocumentsIcon, FlowIcon, LeadsIcon } from "@/components/nav-icons";

/*
 * The sidebar's icons, by page id. The sidebar and the search draw from the
 * same map, so a page looks the same in both. Sized by the nav row's CSS.
 */
const S = 14;
export const IconDashboard = () => <DashboardIcon size={S} />;
export const IconLeads = () => <LeadsIcon size={S} />;
export const IconDocuments = () => <DocumentsIcon size={S} />;
export const IconFlow = () => <FlowIcon size={S} />;
export const IconSettings = () => <Settings size={S} />;
export const IconImport = () => <Upload size={S} />;
export const IconSheet = () => <FileSpreadsheet size={S} />;

export const NAV_ICONS: Record<string, ComponentType> = {
  dashboard: IconDashboard,
  leads: IconLeads,
  documents: IconDocuments,
  prospectflow: IconFlow,
  settings: IconSettings,
  import: IconImport,
  "coming-up": () => <Calendar size={S} />,
  activities: () => <Zap size={S} />,
  team: () => <Users size={S} />,
  forecast: () => <Target size={S} />,
  sources: () => <Radar size={S} />,
};
