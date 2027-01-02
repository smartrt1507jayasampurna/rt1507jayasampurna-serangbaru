"use client";

import { useState, useEffect } from "react";
import { AppIdentity, DEFAULT_IDENTITY } from "./identity-types";

function mergeIdentity(prev: AppIdentity, data: Partial<AppIdentity>): AppIdentity {
  return {
    rt_name: data.rt_name || prev.rt_name,
    rw_name: data.rw_name || prev.rw_name,
    wilayah_name: data.wilayah_name !== undefined ? data.wilayah_name : prev.wilayah_name,
    kecamatan: data.kecamatan !== undefined ? data.kecamatan : prev.kecamatan,
    kota_kabupaten: data.kota_kabupaten !== undefined ? data.kota_kabupaten : prev.kota_kabupaten,
    kodepos: data.kodepos !== undefined ? data.kodepos : prev.kodepos,
    app_title: data.app_title || prev.app_title,
    logo_url: data.logo_url || prev.logo_url,
    kop_logo_url: data.kop_logo_url !== undefined ? data.kop_logo_url : prev.kop_logo_url,
  };
}

export function useIdentity(initial?: Partial<AppIdentity>): AppIdentity {
  const [identity, setIdentity] = useState<AppIdentity>({
    ...DEFAULT_IDENTITY,
    ...initial,
  });

  useEffect(() => {
    const fetchIdentity = () => {
      fetch(`/api/settings/identity?t=${Date.now()}`, { cache: "no-store" })
        .then((res) => res.json())
        .then((data) => {
          if (data && typeof data === "object") {
            setIdentity((prev) => mergeIdentity(prev, data));
          }
        })
        .catch(() => {});
    };

    const handleIdentityUpdated = (event: Event) => {
      const customEvent = event as CustomEvent<Partial<AppIdentity> | undefined>;
      if (customEvent.detail && typeof customEvent.detail === "object") {
        setIdentity((prev) => mergeIdentity(prev, customEvent.detail!));
      }
      fetchIdentity();
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === "identity-updated-at") {
        fetchIdentity();
      }
    };

    fetchIdentity();
    window.addEventListener("identity-updated", handleIdentityUpdated);
    window.addEventListener("storage", handleStorage);
    window.addEventListener("focus", fetchIdentity);
    return () => {
      window.removeEventListener("identity-updated", handleIdentityUpdated);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", fetchIdentity);
    };
  }, []);

  return identity;
}
