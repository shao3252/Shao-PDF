/* SHAO PDF - additional browser-side tools. Files are never uploaded. */
(() => {
"use strict";
const $ = id => document.getElementById(id);
const cards = document.querySelectorAll("[data-tool]");
const panel = $("extraWorkspace"), title = $("extraTitle"), desc = $("extraDescription");
const files = $("extraFiles"), options = $("extraOptions"), run = $("runExtra"), msg = $("extraMessage");
let active = document.body.dataset.tool || "image";
const definitions = {
 image:["Image to PDF","Use the Image to PDF workspace above to select, crop and convert pictures."],
 merge:["Merge PDF","Select two or more PDF files. They will be combined in the order selected."],
 split:["Split PDF","Choose one PDF and enter the page numbers to extract, for example: 1,3-5."],
 compress:["Compress PDF","Choose one PDF. Pages will be rasterized into a smaller image-based PDF."],
 toimage:["PDF to Image","Choose a format, then save each PDF page as an image."],
 organize:["Organize PDF Pages","Choose one PDF. Rotate all pages or enter a new page order, for example: 3,1,2."],
 imagecompress:["Image Compressor","Choose the output format, quality and maximum image width."]
};
function field(label,id,type="text",value="",hint=""){return '<label>'+label+'<input id="'+id+'" type="'+type+'" value="'+value+'" '+hint+'></label>'}
function select(label,id,choices){return '<label>'+label+'<select id="'+id+'">'+choices.map(x=>'<option value="'+x[0]+'">'+x[1]+'</option>').join("")+'</select></label>'}
function renderOptions(){
 const common={
 merge:"",
 split:field("Pages to extract","pageRanges","text","1-1",'placeholder="e.g. 1,3-5"') ,
 compress:select("Image quality","quality",[["0.55","Smaller file"],["0.7","Balanced"],["0.85","Higher quality"]])+select("Render scale","scale",[["0.8","Smaller"],["1","Standard"],["1.3","Sharper"]]),
 toimage:select("Image format","imgFormat",[["png","PNG"],["jpeg","JPG"],["webp","WEBP"]]),
 organize:select("Action","orgAction",[["rotate","Rotate all pages"],["reorder","Reorder pages"]])+field("Degrees (90, 180, 270)","degrees","number","90",'min="90" max="270" step="90"')+field("New page order","pageOrder","text","",'placeholder="e.g. 3,1,2"'),
 imagecompress:select("Output format","imgOutput",[["jpeg","JPG"],["png","PNG"],["webp","WEBP"]])+select("Output quality","imgQuality",[["0.65","Smaller"],["0.8","Balanced"],["0.92","Higher"]])+field("Maximum width (px)","maxWidth","number","2000",'min="100" max="10000"')
 };
 if(options.dataset.staticOptions!=="true") options.innerHTML=common[active]||"";
 files.accept=active==="imagecompress"?"image/*":"application/pdf";
 files.multiple=["merge","imagecompress"].includes(active);
 files.value="";
 run.disabled=active==="image";
 run.querySelector("span").textContent=({merge:"Merge PDF",split:"Extract pages",compress:"Compress PDF",toimage:"Download images",organize:"Save changes",imagecompress:"Compress images"})[active]||"Continue";
 msg.textContent="";
}
if(definitions[active]){ if(title) title.textContent=definitions[active][0]; if(desc) desc.textContent=definitions[active][1]; renderOptions(); }
const orgAction=$("orgAction");
if(orgAction){
 const syncOrganizeFields=()=>{
  const rotate=orgAction.value==="rotate";
  $("degrees").closest("label").hidden=!rotate;
  $("pageOrder").closest("label").hidden=rotate;
 };
 orgAction.addEventListener("change",syncOrganizeFields);
 syncOrganizeFields();
}
cards.forEach(card=>card.addEventListener("click",()=>{
 active=card.dataset.tool;
 if(title) title.textContent=definitions[active][0];if(desc) desc.textContent=definitions[active][1];
 panel.scrollIntoView({behavior:"smooth",block:"start"});renderOptions();
}));
function status(t){if(msg)msg.textContent=t}
function value(id){
 const el=$(id);
 if(!el) throw new Error("A required setting ("+id+") did not load. Please refresh this page and try again.");
 return el.value;
}
function loadScript(src,check){
 if(check())return Promise.resolve();
 return new Promise((resolve,reject)=>{const s=document.createElement("script");s.src=src;s.onload=()=>check()?resolve():reject(Error("Library did not initialize"));s.onerror=()=>reject(Error("Could not load the required PDF library. Check your internet connection and try again."));document.head.appendChild(s)});
}
async function pdfLib(){await loadScript("https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js",()=>!!window.PDFLib);return window.PDFLib}
async function pdfJs(){await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",()=>!!window.pdfjsLib);window.pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";return window.pdfjsLib}
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000)}
function safeName(s){return (s||"document").replace(/\.pdf$/i,"").replace(/[^a-z0-9_-]+/gi,"-").slice(0,50)||"document"}
async function runTool(){
 const required={split:["pageRanges"],organize:["orgAction","degrees","pageOrder"],toimage:["imgFormat"],compress:["quality","scale"],imagecompress:["imgOutput","imgQuality","maxWidth"]};
 const missing=(required[active]||[]).some(id=>!$(id));
 if(missing) renderOptions();
 const chosen=Array.from((files&&files.files)||[]);
 if(!chosen.length){status("Please choose the required file(s) first.");return}
 run.disabled=true;run.querySelector("span").textContent="PROCESSING…";
 try{
  if(active==="merge"){
   if(chosen.length<2)throw Error("Select at least two PDF files.");
   const P=await pdfLib(),out=await P.PDFDocument.create();
   for(let i=0;i<chosen.length;i++){status("Adding "+chosen[i].name+" ("+(i+1)+"/"+chosen.length+")");const src=await P.PDFDocument.load(await chosen[i].arrayBuffer());const pages=await out.copyPages(src,src.getPageIndices());pages.forEach(p=>out.addPage(p))}
   download(new Blob([await out.save()],{type:"application/pdf"}),"SHAO-PDF-Merged.pdf");status("PDF files merged successfully.");
  }else if(active==="split"){
   const P=await pdfLib(),src=await P.PDFDocument.load(await chosen[0].arrayBuffer()),count=src.getPageCount();
   const raw=value("pageRanges").trim();if(!raw)throw Error("Enter page numbers or ranges.");
   const nums=[];raw.split(",").forEach(part=>{const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!m)throw Error("Invalid page range. Example: 1,3-5");let a=+m[1],b=+(m[2]||m[1]);if(a<1||b<a||b>count)throw Error("Page numbers must be between 1 and "+count+".");for(let n=a;n<=b;n++)if(!nums.includes(n-1))nums.push(n-1)});
   const out=await P.PDFDocument.create(),pages=await out.copyPages(src,nums);pages.forEach(p=>out.addPage(p));download(new Blob([await out.save()],{type:"application/pdf"}),safeName(chosen[0].name)+"-pages.pdf");status("Extracted "+nums.length+" page(s).");
  }else if(active==="organize"){
   const P=await pdfLib(),doc=await P.PDFDocument.load(await chosen[0].arrayBuffer()),count=doc.getPageCount(),action=value("orgAction");
   if(action==="rotate"){const deg=Number(value("degrees"));if(![90,180,270].includes(deg))throw Error("Choose 90, 180 or 270 degrees.");doc.getPages().forEach(p=>p.setRotation(P.degrees((p.getRotation().angle+deg)%360)))}
   else{const raw=value("pageOrder").trim();if(!raw)throw Error("Enter the full page order, such as 3,1,2.");const order=raw.split(",").map(x=>Number(x.trim())-1);if(order.length!==count||order.some(n=>!Number.isInteger(n)||n<0||n>=count)||new Set(order).size!==count)throw Error("Enter every page exactly once. This PDF has "+count+" pages.");const out=await P.PDFDocument.create(),copied=await out.copyPages(doc,order);copied.forEach(p=>out.addPage(p));download(new Blob([await out.save()],{type:"application/pdf"}),safeName(chosen[0].name)+"-reordered.pdf");status("Pages reordered successfully.");return}
   download(new Blob([await doc.save()],{type:"application/pdf"}),safeName(chosen[0].name)+"-edited.pdf");status("PDF updated successfully.");
  }else if(active==="toimage"){
   const pdfjs=await pdfJs(),pdf=await pdfjs.getDocument({data:await chosen[0].arrayBuffer()}).promise,fmt=value("imgFormat");
   const mime=fmt==="jpeg"?"image/jpeg":fmt==="webp"?"image/webp":"image/png",ext=fmt==="jpeg"?"jpg":fmt;
   for(let n=1;n<=pdf.numPages;n++){status("Rendering page "+n+" of "+pdf.numPages+"…");const page=await pdf.getPage(n),vp=page.getViewport({scale:1.5}),canvas=document.createElement("canvas");canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);await page.render({canvasContext:canvas.getContext("2d"),viewport:vp}).promise;const blob=await new Promise(r=>canvas.toBlob(r,mime,.9));if(!blob)throw Error("This image format is not supported by your browser.");download(blob,safeName(chosen[0].name)+"-page-"+n+"."+ext);canvas.width=canvas.height=1}
   status("Exported "+pdf.numPages+" page image(s). Your browser may ask permission for multiple downloads.");
  }else if(active==="compress"){
   const pdfjs=await pdfJs(),P=await pdfLib(),pdf=await pdfjs.getDocument({data:await chosen[0].arrayBuffer()}).promise,out=await P.PDFDocument.create(),quality=Number(value("quality")),scale=Number(value("scale"));
   for(let n=1;n<=pdf.numPages;n++){status("Compressing page "+n+" of "+pdf.numPages+"…");const page=await pdf.getPage(n),vp=page.getViewport({scale}),canvas=document.createElement("canvas");canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);await page.render({canvasContext:canvas.getContext("2d"),viewport:vp}).promise;const data=canvas.toDataURL("image/jpeg",quality),img=await out.embedJpg(data),p=out.addPage([vp.width/scale,vp.height/scale]);p.drawImage(img,{x:0,y:0,width:vp.width/scale,height:vp.height/scale});canvas.width=canvas.height=1}
   download(new Blob([await out.save({useObjectStreams:true})],{type:"application/pdf"}),safeName(chosen[0].name)+"-compressed.pdf");status("Compressed copy created. Compare its quality and size with the original.");
  }else if(active==="imagecompress"){
   const q=Number(value("imgQuality")),max=Number(value("maxWidth")),fmt=value("imgOutput");if(!Number.isFinite(max)||max<100||max>10000)throw Error("Maximum width must be between 100 and 10000 pixels.");
   const mime=fmt==="png"?"image/png":fmt==="webp"?"image/webp":"image/jpeg",ext=fmt==="jpeg"?"jpg":fmt;
   for(let i=0;i<chosen.length;i++){status("Compressing image "+(i+1)+" of "+chosen.length+"…");const img=await createImageBitmap(chosen[i]),scale=Math.min(1,max/img.width),canvas=document.createElement("canvas");canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);const blob=await new Promise(r=>canvas.toBlob(r,mime,q));if(!blob)throw Error("This image format is not supported by your browser.");download(blob,safeName(chosen[i].name)+"."+ext);img.close();canvas.width=canvas.height=1}
   status("Compressed "+chosen.length+" image(s).");
  }
 }catch(e){console.error(e);status(e.message||"Something went wrong. Please try another file.")}
 finally{run.disabled=false;run.querySelector("span").textContent=({merge:"Merge PDF",split:"Extract pages",compress:"Compress PDF",toimage:"Download images",organize:"Save changes",imagecompress:"Compress images"})[active]||"Continue"}
}
run.addEventListener("click",runTool);
})();
