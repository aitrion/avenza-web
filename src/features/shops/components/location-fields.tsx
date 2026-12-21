"use client";

import { Crosshair, ExternalLink, X } from "lucide-react";
import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";

import { FormAlert } from "@/components/forms/form-alert";
import { TextField } from "@/components/forms/text-field";
import { Button } from "@/components/ui/button";

import type { LocationFormInput } from "../form-schemas";

interface LocationFieldsProps {
  idPrefix: string;
  readOnly?: boolean;
}

function geolocationMessage(error: GeolocationPositionError): string {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return "Location access was blocked. Allow it in the browser, or type the coordinates.";
    case error.TIMEOUT:
      return "Finding your location took too long. Try again, or type the coordinates.";
    default:
      return "Your location isn't available right now. Type the coordinates instead.";
  }
}

/**
 * Optional shop location (D9): latitude and longitude inputs plus "Use my
 * location". The browser's location prompt only appears when that button is
 * pressed; nothing is requested on page load.
 */
export function LocationFields({ idPrefix, readOnly = false }: LocationFieldsProps) {
  const {
    register,
    setValue,
    control,
    formState: { errors },
  } = useFormContext<{ location: LocationFormInput }>();
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [lat, lng] = useWatch({ control, name: ["location.lat", "location.lng"] });
  const hasLocation = lat !== "" && lng !== "" && !errors.location;

  function locate() {
    setGeoError(null);
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGeoError("This browser can't share its location. Type the coordinates instead.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        const options = { shouldDirty: true, shouldValidate: true } as const;
        setValue("location.lat", position.coords.latitude.toFixed(6), options);
        setValue("location.lng", position.coords.longitude.toFixed(6), options);
      },
      (error) => {
        setLocating(false);
        setGeoError(geolocationMessage(error));
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  }

  function clear() {
    const options = { shouldDirty: true, shouldValidate: true } as const;
    setValue("location.lat", "", options);
    setValue("location.lng", "", options);
    setGeoError(null);
  }

  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="sr-only">Map location</legend>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id={`${idPrefix}-lat`}
          label="Latitude"
          labelSuffix="(optional)"
          inputMode="decimal"
          placeholder="e.g. 19.076090"
          readOnly={readOnly}
          error={errors.location?.lat?.message}
          {...register("location.lat")}
        />
        <TextField
          id={`${idPrefix}-lng`}
          label="Longitude"
          labelSuffix="(optional)"
          inputMode="decimal"
          placeholder="e.g. 72.877426"
          readOnly={readOnly}
          error={errors.location?.lng?.message}
          {...register("location.lng")}
        />
      </div>
      {readOnly ? null : (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={locate}
            disabled={locating}
            aria-busy={locating || undefined}
          >
            <Crosshair aria-hidden="true" />
            {locating ? "Finding location…" : "Use my location"}
          </Button>
          {lat !== "" || lng !== "" ? (
            <Button type="button" variant="ghost" onClick={clear}>
              <X aria-hidden="true" />
              Clear location
            </Button>
          ) : null}
          {hasLocation ? (
            <a
              href={`https://www.openstreetmap.org/?mlat=${encodeURIComponent(lat)}&mlon=${encodeURIComponent(lng)}#map=17/${encodeURIComponent(lat)}/${encodeURIComponent(lng)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-primary-dark hover:underline"
            >
              Check on map
              <ExternalLink aria-hidden="true" className="size-4" />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          ) : null}
        </div>
      )}
      {geoError ? <FormAlert tone="info">{geoError}</FormAlert> : null}
    </fieldset>
  );
}
