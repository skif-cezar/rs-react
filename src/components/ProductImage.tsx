import { useState } from 'react';

interface ProductImageProps {
  src: string;
  alt: string;
  size: number;
}

export const ProductImage = ({ src, alt, size }: ProductImageProps) => {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div className="image-fallback" style={{ width: size, height: size }}>
        <span>{`Изображение недоступно: ${alt}`}</span>
      </div>
    );
  }

  return <img src={src} alt={alt} width={size} height={size} onError={() => setHasError(true)} />;
};
