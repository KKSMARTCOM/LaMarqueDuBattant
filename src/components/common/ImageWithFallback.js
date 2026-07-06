import { useState } from "react";

export default function ImageWithFallback({
  src,
  fallbackSrc,
  alt,
  className,
  ...props
}) {
  const [error, setError] = useState(false);

  return (
    <img
      src={error ? fallbackSrc : src}
      alt={alt}
      className={className}
      onError={(e) => {
        console.error("Erreur lors du chargement :", e.target.src);
        if (!error) setError(true);
      }}
      {...props}
    />
  );
}
