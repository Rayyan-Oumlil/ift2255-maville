const MAX_SIDE = 1600
const QUALITY = 0.85

/** Réduit une photo de téléphone avant l'envoi : plusieurs Mo deviennent quelques centaines de Ko. */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error(`« ${file.name} » n'est pas une photo lisible (JPEG ou PNG)`)
  })
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("La photo n'a pas pu être préparée"))), "image/jpeg", QUALITY),
  )
}
