import assert from "node:assert/strict";
import {registerHooks,createRequire} from "node:module";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {performance} from "node:perf_hooks";
const local = createRequire(resolve("package.json"));
const importFromProject = (file) => import(pathToFileURL(resolve(file)).href);
registerHooks({resolve(spec,ctx,next){
 if (spec === "@/lib/db") return {url:"data:text/javascript,export const pool = new Proxy({}, {get(){throw Error(123)}})",shortCircuit:true};
 if (spec.startsWith("@/")) {
  const route=resolve(spec.slice(2));
  try {return next(pathToFileURL(route+".ts").href,ctx);}
  catch (e) {if(e.code!=="ERR_MODULE_NOT_FOUND")throw e;return next(pathToFileURL(resolve(route,"index.ts")).href,ctx);}
 }
 if (spec.startsWith("./") || spec.startsWith("../")) { try { return next(spec,ctx); } catch (e) { if(e.code!=="ERR_MODULE_NOT_FOUND")throw e; return next(spec+".ts",ctx); } }
 return next(spec,ctx);
}});
const {errorDeArchivo}=await importFromProject("lib/aportes/archivo.ts");
const {limpiarArchivo}=await importFromProject("lib/aportes/limpiar-archivo.ts");
const {tablaDeAportesCsv}=await importFromProject("lib/open-data-csv.ts");
const {cumpleReglasDeContrasena}=await importFromProject("lib/reglas-contrasena.ts");
const sharp=local("sharp");
const {PDFDocument}=local("pdf-lib");
const file=(n,k,t)=>new File([Buffer.alloc(k)],n,{type:t});
const cases=[];
async function check(id, entrada, esperado, src, run){
 const start=performance.now();
 let obtenido,estado;
 try { obtenido=await run();estado="Aprobada"; }catch(e){obtenido=e.message;estado="Fallida";}
 cases.push({id,entrada,esperado,obtenido,src,estado,ms:+(performance.now()-start).toFixed(2)});
}
await check("UNI-01","JPEG sintético de 10 000 001 bytes","Rechazo por tamaño","lib/aportes/archivo.ts",()=>{
 const error=errorDeArchivo(file("qa.jpg",10000001,"image/jpeg"),["foto"]);assert.match(error,/máximo para fotos/);return "Rechazo por tamaño";});
await check("UNI-02","JPEG declarado en campaña que acepta audio","Rechazo de modalidad","lib/aportes/archivo.ts",()=>{
 assert.match(errorDeArchivo(file("qa.jpg",2000,"image/jpeg"),["audio"]),/Formato no válido/);return "Rechazo de modalidad";});
await check("UNI-03","MP4 declarado, 50 000 000 y 50 000 001 bytes","Acepta el límite, rechaza un byte adicional","lib/aportes/archivo.ts",()=>{
 assert.equal(errorDeArchivo(file("qa.mp4",50000000,"video/mp4"),["video"]),null);
 assert.match(errorDeArchivo(file("qa.mp4",50000001,"video/mp4"),["video"]),/máximo para videos/);return "Coincide en ambos límites";});
await check("UNI-04","WAV declarado de 20 000 001 bytes","Rechazo por tamaño","lib/aportes/archivo.ts",()=>{
 assert.match(errorDeArchivo(file("qa.wav",20000001,"audio/wav"),["audio"]),/máximo para audios/);return "Rechazo por tamaño";});
await check("UNI-05","JPEG de 8 × 8 con EXIF sintético","Salida JPEG sin EXIF","lib/aportes/limpiar-archivo.ts; lib/aportes/imagen.ts",async()=>{
 const generated=await sharp({create:{width:8,height:8,channels:3,background:"white"}}).withMetadata({exif:{IFD0:{Artist:"Nota sintética QA"}}}).jpeg().toBuffer();
 assert.ok((await sharp(generated).metadata()).exif);
 const result=await limpiarArchivo(new File([generated],"qa.jpg",{type:"image/jpeg"}),["foto"]);assert.equal(result.ok,true);
 assert.equal((await sharp(result.archivo.contenido).metadata()).exif,undefined);return "JPEG válido sin EXIF";});
await check("UNI-06","Texto ordinario seleccionado con extensión JPEG","Rechaza contenido no decodificable como imagen","lib/aportes/limpiar-archivo.ts",async()=>{
 const result=await limpiarArchivo(new File(["Muestra de oficina"],"qa.jpg",{type:"image/jpeg"}),["foto"]);
 assert.equal(result.ok,false);return "Rechazo de imagen";});
await check("UNI-07","TXT seleccionado en campaña configurada solo para PDF","Rechazo por formato de campaña","lib/aportes/archivo.ts",()=>{
 assert.match(errorDeArchivo(file("qa.txt",100,"text/plain"),["documento"],["pdf"]),/Formato no válido/);return "Rechazo de formato";});
await check("UNI-08","PDF declarado de 20 000 001 bytes","Rechazo por tamaño","lib/aportes/archivo.ts",()=>{
 assert.match(errorDeArchivo(file("qa.pdf",20000001,"application/pdf"),["documento"]),/máximo para archivos/);return "Rechazo por tamaño";});
await check("UNI-09","Dos filas sintéticas de una misma cuenta y una anónima","Seudónimo consistente y encabezado sin datos identificativos","lib/open-data-csv.ts",()=>{
 const row={archivo:"",campana:"QA",ubicacion:"Tepic",descripcion:"Muestra",tipo:"texto"};
 const csv=tablaDeAportesCsv([{...row,numero:1,usuarioId:901,sinCuenta:false},{...row,numero:2,usuarioId:901,sinCuenta:false},{...row,numero:3,usuarioId:null,sinCuenta:true}]);
 assert.equal((csv.match(/Participante 1/g)||[]).length,2);assert.match(csv,/Anónimo/);assert.doesNotMatch(csv,/901|correo/);return "Dos seudónimos iguales y una fila anónima";});
await check("UNI-10","PDF de una página con autor sintético","Salida PDF sin autor ni título del original","lib/aportes/limpiar-archivo.ts",async()=>{
 const pdf=await PDFDocument.create();pdf.addPage();pdf.setAuthor("Etiqueta sintética");pdf.setTitle("Título sintético");
 const result=await limpiarArchivo(new File([await pdf.save()],"qa.pdf",{type:"application/pdf"}),["documento"]);assert.equal(result.ok,true);
 const clean=await PDFDocument.load(result.archivo.contenido,{updateMetadata:false});assert.equal(clean.getAuthor(),undefined);assert.equal(clean.getTitle(),undefined);return "PDF de una página sin autor ni título";});
await check("UNI-11","Dos entradas sintéticas con distinta fortaleza","Distingue una entrada válida y una corta","lib/reglas-contrasena.ts",()=>{
 assert.equal(cumpleReglasDeContrasena("A".repeat(2)),false);assert.equal(cumpleReglasDeContrasena("Prueba_Aislada_27!"),true);return "Aceptación y rechazo coinciden";});
console.log(JSON.stringify(cases));



