const MAX_SOURCE_BYTES = 12 * 1024 * 1024;

/**
 * Converte a imagem escolhida em um JPEG quadrado de 512×512 (crop central).
 * Reduz o payload antes do upload e evita enviar metadados/arquivos grandes.
 */
export async function toSquareJpeg(file: File, size = 512): Promise<Blob> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Selecione um arquivo de imagem.");
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error("A imagem deve ter no máximo 12 MB.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    if (!image.naturalWidth || !image.naturalHeight) {
      throw new Error("Não foi possível ler a imagem.");
    }

    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Não foi possível processar a imagem.");
    }

    context.fillStyle = "#0b0b0b";
    context.fillRect(0, 0, size, size);

    const scale = Math.max(size / image.naturalWidth, size / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", 0.86);
    });
    if (!blob) {
      throw new Error("Não foi possível processar a imagem.");
    }
    return blob;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Formato de imagem não suportado."));
    image.src = src;
  });
}
