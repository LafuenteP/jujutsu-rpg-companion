// Diminui uma imagem no navegador antes de salvar (fica leve pra guardar no banco)
export const reduzirImagem = (arquivo, maxW = 700, maxH = 900, qualidade = 0.82) =>
  new Promise((ok, erro) => {
    const img = new Image()
    img.onload = () => {
      const k = Math.min(1, maxH / img.height, maxW / img.width)
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * k)
      c.height = Math.round(img.height * k)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(img.src)
      ok(c.toDataURL('image/webp', qualidade))
    }
    img.onerror = erro
    img.src = URL.createObjectURL(arquivo)
  })
