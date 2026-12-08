import { IonIcon, IonSkeletonText } from '@ionic/react';
import { imageOutline } from 'ionicons/icons';
import { useEffect, useRef, useState } from 'react';
import { logger } from '../../lib/logger';
import { downloadPhotoBlob } from './photoStorage';
import { getCachedThumbnail, putThumbnail, type ThumbnailSize } from './thumbnailCache';

export interface AuthedImageProps {
  /** Đường dẫn object trong bucket `place-photos`. */
  storagePath: string;
  size: ThumbnailSize;
  alt: string;
  className?: string;
}

type LoadState = 'loading' | 'loaded' | 'error';

/**
 * Ảnh riêng tư lấy từ Supabase Storage (đã thu nhỏ bằng imgproxy), tra Cache
 * Storage trước, chỉ tải khi lọt vào màn hình.
 */
export function AuthedImage({
  storagePath,
  size,
  alt,
  className,
}: AuthedImageProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [state, setState] = useState<LoadState>('loading');
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  // Chỉ tải khi phần tử lọt vào màn hình.
  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Tải ảnh: cache trước, không có thì tải từ Storage rồi lưu cache.
  useEffect(() => {
    if (!isVisible) {
      return;
    }
    let cancelled = false;

    async function load(): Promise<void> {
      setState('loading');

      const cached = await getCachedThumbnail(storagePath, size);
      if (cancelled) {
        return;
      }
      if (cached) {
        setObjectUrl(URL.createObjectURL(cached));
        setState('loaded');
        return;
      }

      try {
        const blob = await downloadPhotoBlob(storagePath, size);
        if (cancelled) {
          return;
        }
        await putThumbnail(storagePath, size, blob);
        setObjectUrl(URL.createObjectURL(blob));
        setState('loaded');
      } catch {
        if (cancelled) {
          return;
        }
        logger.error('authed_image_load_failed', { storagePath, size });
        setState('error');
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, [isVisible, storagePath, size]);

  // Giải phóng object URL khi đổi ảnh hoặc unmount.
  useEffect(() => {
    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [objectUrl]);

  return (
    <div ref={containerRef} className={className}>
      {state === 'loading' && <IonSkeletonText animated aria-label="Đang tải ảnh" />}
      {state === 'loaded' && objectUrl && <img src={objectUrl} alt={alt} />}
      {state === 'error' && <IonIcon icon={imageOutline} aria-label="Không tải được ảnh" />}
    </div>
  );
}
