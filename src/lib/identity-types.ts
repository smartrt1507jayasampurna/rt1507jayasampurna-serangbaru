export interface AppIdentity {
  rt_name: string;
  rw_name: string;
  wilayah_name: string;
  app_title: string;
  logo_url: string;
}

export const DEFAULT_IDENTITY: AppIdentity = {
  rt_name: "RT 04",
  rw_name: "RW 016",
  wilayah_name: "MARGAHAYU",
  app_title: "SMART RT",
  logo_url: "/images/logo-rt.png",
};
