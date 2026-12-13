import { useEffect, useState } from 'react';

interface DeveloperOrbMediaProps {
  photoUrl?: string;
  initial: string;
  alt: string;
  imgClassName: string;
  initialClassName: string;
}

/**
 * Renders a developer's photo inside a glowing orb or pill, falling back
 * seamlessly to their stylized initial if no photo is set or if loading fails.
 */
export function DeveloperOrbMedia({
  photoUrl,
  initial,
  alt,
  imgClassName,
  initialClassName,
}: DeveloperOrbMediaProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [photoUrl]);

  if (photoUrl && !hasError) {
    return (
      <img
        src={photoUrl}
        alt={alt}
        className={imgClassName}
        loading="eager"
        decoding="async"
        draggable={false}
        onError={() => setHasError(true)}
      />
    );
  }

  return <span className={initialClassName}>{initial}</span>;
}
