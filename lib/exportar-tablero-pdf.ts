// Se carga bajo demanda en el navegador. Captura los mismos bloques que ve el usuario,
// con sus fuentes y colores, y los pagina sin cortar las métricas ni las gráficas.
import { hoyEnTepic } from "@/lib/fecha-de-tepic";
import { BASE_PATH } from "@/lib/base-path";
import { textoDelRango, type Periodo } from "@/lib/periodo";

/** Usa los trazos originales: no depende de las fuentes, el tema ni las animaciones de la interfaz. */
async function imagenDelLogo(): Promise<string> {
  const respuesta = await fetch(`${BASE_PATH}/logo-reporte.svg`);
  if (!respuesta.ok) throw new Error("No se pudo cargar el logo del reporte.");
  const url = URL.createObjectURL(await respuesta.blob());
  try {
    const imagen = new Image();
    imagen.src = url;
    await imagen.decode();
    const lienzo = document.createElement("canvas");
    // Cuatro veces el tamaño original para conservar la nitidez al imprimir.
    lienzo.width = 940;
    lienzo.height = 144;
    const contexto = lienzo.getContext("2d");
    if (!contexto) throw new Error("No se pudo preparar el logo del reporte.");
    contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
    return lienzo.toDataURL("image/png");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function descargarPdfDeTablero({ idTablero, titulo, nombreArchivo, periodo }: {
  idTablero: string;
  titulo: string;
  nombreArchivo: string;
  periodo: Periodo;
}): Promise<void> {
  const tablero = document.getElementById(idTablero);
  if (!tablero) throw new Error("El tablero no está disponible.");

  const [{ toPng, getFontEmbedCSS }, { PDFDocument, StandardFonts, rgb }] = await Promise.all([
    import("html-to-image"),
    import("pdf-lib"),
  ]);
  await document.fonts.ready;
  const fontEmbedCSS = await getFontEmbedCSS(tablero);
  const opciones = {
    pixelRatio: 2,
    backgroundColor: "#ffffff",
    fontEmbedCSS,
    filter: (nodo: HTMLElement) => !nodo.hasAttribute?.("data-reporte-omitir"),
  };
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${titulo} - DataForGood`);
  pdf.setCreator("DataForGood");
  const fuente = await pdf.embedFont(StandardFonts.Helvetica);
  const negrita = await pdf.embedFont(StandardFonts.HelveticaBold);
  const logo = await pdf.embedPng(await imagenDelLogo());

  const ancho = 841.89;
  const alto = 595.28;
  const margen = 28;
  const inicio = alto - 105;
  const anchoUtil = ancho - margen * 2;
  const altoUtil = inicio - margen - 14;
  const fecha = hoyEnTepic();
  function agregarPagina() {
    const pagina = pdf.addPage([ancho, alto]);
    const tamanoLogo = logo.scaleToFit(155, 30);
    pagina.drawImage(logo, { x: margen, y: alto - margen - tamanoLogo.height, ...tamanoLogo });
    pagina.drawText(titulo, {
      x: margen, y: alto - 75, size: 17, font: negrita, color: rgb(0.06, 0.09, 0.15),
    });
    pagina.drawText(textoDelRango(periodo), {
      x: margen, y: alto - 92, size: 10, font: fuente, color: rgb(0.35, 0.38, 0.43),
    });
    return pagina;
  }

  let pagina = agregarPagina();
  let posicion = inicio;
  const bloques = Array.from(tablero.querySelectorAll<HTMLElement>("[data-reporte-bloque]"));
  if (bloques.length === 0) throw new Error("No hay métricas para exportar.");
  for (const bloque of bloques) {
    // En móvil cada panel ocupa una fila. Se conserva ese diseño y se pagina
    // por panel para que una fila muy alta no reduzca toda la gráfica.
    const elementos = bloque.dataset.reporteBloque === "graficas"
      && getComputedStyle(bloque).gridTemplateColumns.split(" ").length === 1
      ? Array.from(bloque.children) as HTMLElement[]
      : [bloque];
    for (const elemento of elementos) {
      const captura = await pdf.embedPng(await toPng(elemento, opciones));
      const escala = Math.min(anchoUtil / captura.width, altoUtil / captura.height);
      const dimensiones = captura.scale(escala);
      if (posicion - dimensiones.height < margen + 14) {
        pagina = agregarPagina();
        posicion = inicio;
      }
      pagina.drawImage(captura, {
        x: margen + (anchoUtil - dimensiones.width) / 2,
        y: posicion - dimensiones.height,
        ...dimensiones,
      });
      posicion -= dimensiones.height + 12;
    }
  }

  const paginas = pdf.getPages();
  paginas.forEach((hoja, indice) => {
    hoja.drawText(`DataForGood | ${fecha} | Página ${indice + 1} de ${paginas.length}`, {
      x: margen, y: 17, size: 8, font: fuente, color: rgb(0.4, 0.43, 0.48),
    });
  });
  const archivo = new Blob([new Uint8Array(await pdf.save())], { type: "application/pdf" });
  const url = URL.createObjectURL(archivo);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = `${nombreArchivo}-${fecha}.pdf`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
