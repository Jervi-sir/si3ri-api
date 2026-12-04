export async function compressImage(
    file: File,
    maxDimension = 1600,
    quality = 0.82,
): Promise<File> {
    if (!file.type.startsWith('image/')) {
        return file;
    }

    const objectUrl = URL.createObjectURL(file);

    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () => reject(new Error('Image load failed'));
            image.src = objectUrl;
        });

        let { naturalWidth: width, naturalHeight: height } = img;

        if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
                height = Math.round((height * maxDimension) / width);
                width = maxDimension;
            } else {
                width = Math.round((width * maxDimension) / height);
                height = maxDimension;
            }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return file;
        }

        ctx.drawImage(img, 0, 0, width, height);

        const toBlob = (mime: string): Promise<Blob | null> =>
            new Promise((resolve) => canvas.toBlob(resolve, mime, quality));

        let blob = await toBlob('image/webp');
        let ext = 'webp';

        if (!blob || blob.type !== 'image/webp') {
            blob = await toBlob('image/jpeg');
            ext = 'jpg';
        }

        if (!blob || blob.size >= file.size) {
            return file;
        }

        const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';

        return new File([blob], `${baseName}.${ext}`, {
            type: blob.type,
            lastModified: Date.now(),
        });
    } catch {
        return file;
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}

export function formatFileSize(bytes: number): string {
    if (bytes < 1024) {
        return `${bytes} o`;
    }
    if (bytes < 1024 * 1024) {
        return `${Math.round(bytes / 1024)} Ko`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}
