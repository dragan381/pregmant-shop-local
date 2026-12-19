"use client";

import { MapPin } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * The embedded map on `/kontakt` (FR-068, NFR-013): nothing is requested from Google until the
 * visitor activates "Prikaži mapu". The box keeps a fixed 4:3 size before and after, so the page
 * does not move (NFR-031). Focus moves to the map, because the button it replaces disappears.
 */
export default function MapConsent({ src }: { src: string }) {
  const [shown, setShown] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (shown) frameRef.current?.focus();
  }, [shown]);

  return (
    <div className="aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-muted" data-testid="map-box">
      {shown ? (
        <iframe
          ref={frameRef}
          src={src}
          title="Mapa: lokacija prodavnice"
          className="h-full w-full border-0"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          data-testid="map-frame"
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center">
          <MapPin className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
          <p id="mapa-napomena" className="max-w-xs text-sm text-foreground">
            Mapa se učitava sa Google servera. Kada je prikažete, Google prima vašu IP adresu i može da postavi kolačiće.
          </p>
          <button
            type="button"
            onClick={() => setShown(true)}
            aria-describedby="mapa-napomena"
            className="inline-flex h-11 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Prikaži mapu
          </button>
        </div>
      )}
    </div>
  );
}
