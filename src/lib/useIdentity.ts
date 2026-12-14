"use client";

import { useState, useEffect } from "react";
import { AppIdentity, DEFAULT_IDENTITY } from "./identity-types";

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
          if (data) {
            setIdentity((prev) => ({
              rt_name: data.rt_name || prev.rt_name,
              rw_name: data.rw_name || prev.rw_name,
              wilayah_name: data.wilayah_name || prev.wilayah_name,
              app_title: data.app_title || prev.app_title,
              logo_url: data.logo_url || prev.logo_url,
            }));
          }
        })
        .catch(() => {});
    };

    fetchIdentity();
    window.addEventListener("identity-updated", fetchIdentity);
    window.addEventListener("focus", fetchIdentity);
    return () => {
      window.removeEventListener("identity-updated", fetchIdentity);
      window.removeEventListener("focus", fetchIdentity);
    };
  }, []);

  return identity;
}
