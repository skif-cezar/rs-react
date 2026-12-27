import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { ProductImage } from './ProductImage';

const defaultProps = {
  src: '/images/product.jpg',
  alt: 'Красная куртка',
  size: 200,
};

function renderProductImage(size = defaultProps.size) {
  return render(<ProductImage {...defaultProps} size={size} />);
}

function triggerImageError() {
  fireEvent.error(screen.getByRole('img', { name: defaultProps.alt }));
}

function testImageAttributes() {
  renderProductImage();

  const image = screen.getByRole('img', {
    name: defaultProps.alt,
  });

  expect(image).toBeInTheDocument();
  expect(image).toHaveAttribute('src', defaultProps.src);
  expect(image).toHaveAttribute('alt', defaultProps.alt);
  expect(image).toHaveAttribute('width', '200');
  expect(image).toHaveAttribute('height', '200');
}

function testImageBeforeError() {
  renderProductImage();

  expect(screen.getByRole('img', { name: defaultProps.alt })).toBeInTheDocument();

  expect(screen.queryByText('Нет фото')).not.toBeInTheDocument();
}

function testFallbackAfterError() {
  renderProductImage();
  triggerImageError();

  expect(screen.queryByRole('img')).not.toBeInTheDocument();
  expect(screen.getByText(/Изображение недоступно/u)).toBeInTheDocument();
}

function testFallbackAltText() {
  renderProductImage();
  triggerImageError();

  expect(screen.getByText('Изображение недоступно: Красная куртка')).toBeInTheDocument();
}

function testFallbackSize() {
  const { container } = renderProductImage();
  triggerImageError();

  const fallback = container.querySelector('.image-fallback');

  expect(fallback).toBeInTheDocument();
  expect(fallback).toHaveStyle({
    width: '200px',
    height: '200px',
  });
}

function testCustomImageSize() {
  renderProductImage(300);

  const image = screen.getByRole('img', {
    name: defaultProps.alt,
  });

  expect(image).toHaveAttribute('width', '300');
  expect(image).toHaveAttribute('height', '300');
}

function testFallbackBeforeError() {
  renderProductImage();

  expect(screen.queryByText(/Изображение недоступно/u)).not.toBeInTheDocument();
}

function testImageAfterError() {
  renderProductImage();
  triggerImageError();

  expect(screen.queryByRole('img')).not.toBeInTheDocument();
}

describe('ProductImage', () => {
  it('рендерит изображение с правильными атрибутами', testImageAttributes);

  it('показывает изображение до возникновения ошибки', testImageBeforeError);

  it('показывает fallback при ошибке загрузки изображения', testFallbackAfterError);

  it('показывает alt-текст в fallback', testFallbackAltText);

  it('применяет правильные размеры к fallback', testFallbackSize);

  it('использует переданный размер изображения', testCustomImageSize);

  it('не показывает fallback до ошибки загрузки', testFallbackBeforeError);

  it('не рендерит изображение после возникновения ошибки', testImageAfterError);
});
