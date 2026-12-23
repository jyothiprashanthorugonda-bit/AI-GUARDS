import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { fetchAuthorizedImageBlobUrl } from '../lib/api';

interface AuthImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function AuthImage({ src, alt, className = '' }: AuthImageProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    let currentUrl: string | null = null;
    setFailed(false);

    if (!src.startsWith('/api/verify/file/')) {
      setBlobUrl(src);
      return;
    }

    fetchAuthorizedImageBlobUrl(src)
      .then((url) => {
        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }
        currentUrl = url;
        setBlobUrl(url);
      })
      .catch(() => {
        if (active) setFailed(true);
      });

    return () => {
      active = false;
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, [src]);

  if (failed || !blobUrl) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-200/60 dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 ${className}`}
        aria-label={alt}
      >
        <ImageOff className="h-5 w-5 opacity-70" />
      </div>
    );
  }

  return (
    <img
      src={blobUrl}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
