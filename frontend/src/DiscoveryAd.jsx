import { useEffect, useRef, useState } from "react";

const enabled = import.meta.env.VITE_ADSENSE_ENABLED === "true";
const publisherId = import.meta.env.VITE_ADSENSE_PUBLISHER_ID || "";
const slotId = import.meta.env.VITE_ADSENSE_SLOT_ID || "";
const configured = /^ca-pub-\d{16}$/.test(publisherId) && /^\d+$/.test(slotId);

if (enabled && !configured) {
  console.error("AdSense is enabled but the publisher ID or ad unit ID is invalid.");
}

export const discoveryAdsEnabled = enabled && configured;

let scriptPromise;
function loadAdScript() {
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.async = true;
      script.crossOrigin = "anonymous";
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`;
      script.onload = resolve;
      script.onerror = () => reject(new Error("Could not load Google AdSense."));
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

export default function DiscoveryAd() {
  const submitted = useRef(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    loadAdScript().then(() => {
      if (!active || submitted.current) return;
      submitted.current = true;
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    }).catch((error) => {
      console.error("Could not display a discovery ad:", error);
      if (active) setFailed(true);
    });
    return () => { active = false; };
  }, []);

  if (failed) return null;
  return (
    <aside className="discovery-ad" aria-label="Advertisement">
      <span>Advertisement</span>
      <ins className="adsbygoogle" style={{ display: "block" }}
        data-ad-client={publisherId} data-ad-slot={slotId}
        data-ad-format="auto" data-full-width-responsive="false" />
    </aside>
  );
}
