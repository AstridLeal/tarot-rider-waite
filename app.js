/* Tarot Rider-Waite — lógica local (sin servidor) */
(function(){
"use strict";
var CARDS = window.TAROT_CARDS || [];
var META = window.TAROT_META || { palos:{}, romanos:[] };
var DIARY_KEY = "tarot_rider_waite_diary_v1";
var SETTINGS_KEY = "tarot_rider_waite_settings_v1";
var settings = { showGuide: true };
try { var s = JSON.parse(localStorage.getItem(SETTINGS_KEY)||"null"); if(s) settings = Object.assign(settings, s); } catch(e){}

var AMBITOS = {
  general: "Lectura general",
  amor: "Amor y relaciones",
  trabajo: "Trabajo y finanzas",
  salud: "Salud"
};
function currentAmbito(){
  if(state.ambito && state.ambito!=="general") return state.ambito;
  // Si es General, se detecta por la pregunta; si no se detecta nada, queda general
  return contextForQuestion($("question").value.trim()||"");
}
var state = {
  filter: "todos", search: "",
  spread: "3", rows: 3, cols: 3,
  ambito: "general",
  question: "",
  positions: [], // {cardId, reversed}
  guide: null,   // {cardId, reversed}
  interpretation: "",
  selectedSlot: -1
};

function $(id){ return document.getElementById(id); }
function byId(id){ for(var i=0;i<CARDS.length;i++) if(CARDS[i].id===id) return CARDS[i]; return null; }
function esc(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
function saveSettings(){ try{ localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }catch(e){} }
function toast(msg){ var t=$("toast"); t.textContent=msg; t.style.display="block"; setTimeout(function(){ t.style.display="none"; },2600); }
function shuffle(arr){ var a=arr.slice(); for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var tmp=a[i]; a[i]=a[j]; a[j]=tmp; } return a; }
function roman(n){ return (META.romanos && META.romanos[n]) || String(n); }
function paloInfo(card){
  if(!card.palo) return { simbolo:"✦", letra:"", color:"#d4af37", elemento:"Arcano Mayor", tema:"arquetipo y lección de vida" };
  return META.palos[card.palo] || { simbolo:"✦", letra:"", color:"#d4af37", elemento:"", tema:"" };
}
function cardNumberLabel(card){
  if(card.arcano==="Mayor") return roman(card.numero);
  if(card.numero===1) return "As";
  if(card.numero===11) return "Sota";
  if(card.numero===12) return "Caballero";
  if(card.numero===13) return "Reina";
  if(card.numero===14) return "Rey";
  return String(card.numero);
}
function cardDisplayName(card){ return card.nombre; }

/* ---------- Navegación por pestañas ---------- */
function showView(name){
  var views=document.querySelectorAll("section.view");
  views.forEach(function(v){ v.classList.toggle("active", v.id==="view-"+name); });
  document.querySelectorAll("nav.tabs button").forEach(function(b){
    b.classList.toggle("active", b.getAttribute("data-view")===name);
  });
  window.scrollTo({top:0, behavior:"smooth"});
  if(name==="diary") renderDiary();
  if(name==="library") renderLibrary();
}
document.querySelectorAll("nav.tabs button").forEach(function(b){
  b.addEventListener("click", function(){ showView(b.getAttribute("data-view")); });
});

/* ---------- Biblioteca ---------- */
// Orden en la Biblioteca: Arcanos Mayores 0-21, y en cada palo primero
// la corte (Sota, Caballero, Reina, Rey) y luego As, Dos... Diez.
function ordenBiblioteca(a, b){
  if(a.arcano!==b.arcano) return a.arcano==="Mayor" ? -1 : 1;
  if(a.arcano==="Mayor") return a.numero - b.numero;
  var ordenPalo={Bastos:0, Copas:1, Espadas:2, Oros:3};
  if(a.palo!==b.palo) return ordenPalo[a.palo]-ordenPalo[b.palo];
  // Corte (11-14) primero, en orden Sota-Caballero-Reina-Rey, luego 1-10
  var valor=function(c){ return c.numero>=11 ? c.numero-11 : c.numero+3; };
  return valor(a)-valor(b);
}
function filteredCards(){
  var q = state.search.trim().toLowerCase();
  var list = CARDS.filter(function(c){
    if(state.filter==="mayores" && c.arcano!=="Mayor") return false;
    if(state.filter==="menores" && c.arcano!=="Menor") return false;
    if(["Bastos","Copas","Espadas","Oros"].indexOf(state.filter)>=0 && c.palo!==state.filter) return false;
    if(q){
      var hay = (c.nombre+" "+c.keywords.join(" ")+" "+(c.palo||"")+" "+c.arcano).toLowerCase();
      if(hay.indexOf(q)<0) return false;
    }
    return true;
  });
  // Si hay búsqueda, se respeta el orden de la Biblioteca, no el de relevancia
  return list.sort(ordenBiblioteca);
}
function cardImageSrc(card){ return "assets/cards/"+card.id+".jpg"; }
function miniCardHTML(c){
  var info=paloInfo(c);
  return '<button class="mini-card" data-card="'+c.id+'">'
    + '<img class="mini-img" src="'+cardImageSrc(c)+'" alt="'+esc(c.nombre)+'" loading="lazy" onerror="this.style.display=\'none\'">'
    + '<div class="num">'+esc(c.arcano==="Mayor" ? "Arcano Mayor · "+roman(c.numero) : esc(c.palo)+" · "+esc(cardNumberLabel(c)))+'</div>'
    + '<div class="nm">'+esc(c.nombre)+'</div>'
    + '<div class="kw">'+esc(c.keywords.slice(0,3).join(" · "))+'</div>'
    + '</button>';
}
function renderLibrary(){
  var list=filteredCards();
  $("library-count").textContent = list.length+" de 78 cartas";
  $("library-grid").innerHTML = list.map(miniCardHTML).join("") || '<p class="muted">No hay cartas con ese filtro. Prueba otra búsqueda.</p>';
  document.querySelectorAll("#library-grid .mini-card").forEach(function(el){
    el.addEventListener("click", function(){ openCardModal(byId(el.getAttribute("data-card"))); });
  });
}
document.querySelectorAll("#library-filters .chip").forEach(function(chip){
  chip.addEventListener("click", function(){
    document.querySelectorAll("#library-filters .chip").forEach(function(c){ c.classList.remove("active"); });
    chip.classList.add("active");
    state.filter = chip.getAttribute("data-filter");
    renderLibrary();
  });
});
$("library-search").addEventListener("input", function(e){ state.search=e.target.value; renderLibrary(); });

/* ---------- Ficha de carta (modal) ---------- */
function tarotCardHTML(card, reversed, large, extraClass){
  var info=paloInfo(card);
  var cls="tarot-card"+(reversed?" inverted":"")+(large?" large":"")+(extraClass?" "+extraClass:"");
  var sym = card.arcano==="Mayor" ? "✦" : info.simbolo;
  // La imagen cubre toda la carta. Si el archivo no existe, onerror la
  // oculta y queda visible el diseño CSS de abajo (respaldo).
  return '<div class="'+cls+'" style="border-color:'+info.color+'">'
    + '<img class="c-img" src="'+cardImageSrc(card)+'" alt="'+esc(card.nombre)+'" loading="lazy" onerror="this.style.display=\'none\'">'
    + '<div class="c-fallback">'
    + '<div class="c-num">'+esc(card.arcano==="Mayor" ? roman(card.numero) : cardNumberLabel(card)+" · "+esc(card.palo||""))+'</div>'
    + '<div class="c-symbol" style="color:'+info.color+'">'+sym+'</div>'
    + '<div class="c-name">'+esc(card.nombre)+'</div>'
    + '<div class="c-stars">✦ ✧ ✦</div>'
    + '<div class="c-arcano">'+esc(card.arcano==="Mayor" ? "Arcano Mayor" : "Arcano Menor · "+esc(info.elemento))+'</div>'
    + '</div>'
    + '</div>';
}
/* Amor / Trabajo / Salud: cada contexto es un apartado desplegable (cerrado por defecto). Al hacer clic en el título se despliegan Derecho ⬆️ e Invertido ⬇️ en líneas separadas. El dato sigue guardado en un solo texto en cards.js, aquí solo se parte para mostrarlo. */
function formatContexto(txt){
  var t=String(txt||"");
  var idx=t.indexOf("Invertido:");
  if(idx<0) return "<p>"+esc(t).replace(/\n/g,"<br>")+"</p>";
  var der=t.slice(0,idx).replace(/^Derecho:\s*/,"").trim();
  var inv=t.slice(idx+"Invertido:".length).trim();
  return '<p><strong>⬆️ Derecho:</strong> '+esc(der).replace(/\n/g,"<br>")+'</p>'
    + '<p><strong>⬇️ Invertido:</strong> '+esc(inv).replace(/\n/g,"<br>")+'</p>';
}
function contextSection(emoji, titulo, txt){
  return '<details class="contexto"><summary>'+emoji+' '+esc(titulo)+'</summary>'
    + '<div class="contexto-body">'+formatContexto(txt)+'</div></details>';
}
function openCardModal(card, reversed){
  if(!card) return;
  var info=paloInfo(card);
  var rev = !!reversed;
  var meaning = rev ? card.invertido : card.derecho;
  $("modal-content").innerHTML =
      tarotCardHTML(card, rev, true)
    + '<h2>'+esc(card.nombre)+(rev?' <span class="badge inv">Invertida</span>':' <span class="badge">Al derecho</span>')+'</h2>'
    + '<p class="muted" style="text-align:center">'+esc(card.arcano)+(card.palo? " · "+esc(card.palo)+" · "+esc(info.elemento)+" · "+esc(info.tema):" · arquetipo y lección de vida")+'</p>'
    + '<div class="kw-tags">'+card.keywords.map(function(k){ return "<span>"+esc(k)+"</span>"; }).join("")+'</div>'
    + '<h3>'+(rev?"Significado invertido":"Significado al derecho")+'</h3><p>'+esc(meaning)+'</p>'
    + '<h3>La otra cara</h3><p>'+esc(rev? card.derecho : card.invertido)+'</p>'
    + contextSection("💜", "Amor y relaciones", card.amor)
    + contextSection("💼", "Trabajo y finanzas", card.trabajo)
    + contextSection("🌿", "Salud", card.salud)
    + '<p class="small muted">Guía de práctica para aprender. No es una predicción ni sustituye consejo profesional.</p>'
    + '<div style="text-align:center"><button class="btn" id="modal-close-btn">Cerrar</button></div>';
  $("modal").style.display="flex";
  $("modal-close-btn").addEventListener("click", closeModal);
}
function closeModal(){ $("modal").style.display="none"; $("modal-content").innerHTML=""; }
$("modal").addEventListener("click", function(e){ if(e.target===$("modal")) closeModal(); });

/* ---------- Tiradas ---------- */
function spreadSize(){
  if(state.spread==="custom") return state.rows*state.cols;
  if(state.spread==="3x3") return 9;
  if(state.spread==="5x5") return 25;
  return parseInt(state.spread,10);
}
function positionLabels(){
  var n=spreadSize();
  if(state.spread==="1") return ["Mensaje / Guía del día"];
  if(state.spread==="3") return ["1 · Pasado / Origen","2 · Presente / Situación","3 · Futuro / Consejo"];
  if(state.spread==="5") return ["1 · Pasado","2 · Presente","3 · Futuro","4 · Consejo","5 · Resultado"];
  // matrices (dimensiones reales de la tirada, no solo las personalizadas)
  var dims=gridDims();
  var labels=[];
  for(var r=0;r<dims.rows;r++) for(var c=0;c<dims.cols;c++){
    labels.push("Fila "+(r+1)+" · Columna "+(c+1));
  }
  return labels;
}
function isMatrix(){ return state.spread==="3x3" || state.spread==="5x5" || state.spread==="custom"; }
function gridDims(){
  if(state.spread==="3x3") return {rows:3, cols:3};
  if(state.spread==="5x5") return {rows:5, cols:5};
  if(state.spread==="custom") return {rows:state.rows, cols:state.cols};
  return {rows:1, cols:spreadSize()};
}
/* Al comienzo no hay ninguna carta seleccionada: cada posición empieza vacía
   con un botón "Seleccionar carta". La carta se elige a mano, como con un mazo físico. */
function drawSpread(){
  var n=spreadSize();
  state.positions=[];
  for(var i=0;i<n;i++){
    state.positions.push({ cardId: null, reversed: false });
  }
  // La guía también empieza vacía (si está activada) para elegirla a mano
  state.guide = settings.showGuide ? { cardId: null, reversed: false } : null;
  state.interpretation="";
  renderSpread();
  renderGuide();
  $("interpretation-box").innerHTML='<p class="muted">Selecciona una carta en cada posición y luego pulsa <strong>Interpretar tirada</strong>.</p>';
  $("save-area").style.display="none";
}
/* "Sacar al azar" se quitó a petición de Astrid (30 nov 2026): las cartas se eligen a mano. */
/* Al cambiar el tipo de tirada: se actualiza en automático SIN borrar lo ya seleccionado.
   Si la nueva tirada es más grande, se conservan las cartas y se agregan posiciones vacías.
   Si es más chica, se conservan las primeras y se quitan las sobrantes. La guía no se toca. */
function resizeSpreadPreserve(){
  var n=spreadSize();
  var kept=state.positions.slice(0, n);
  while(kept.length<n) kept.push({ cardId: null, reversed: false });
  state.positions=kept;
  state.interpretation="";
  renderSpread();
  renderGuide();
  renderCapture();
  $("interpretation-box").innerHTML='<p class="muted">Selecciona una carta en cada posición y luego pulsa <strong>Interpretar tirada</strong>.</p>';
  $("save-area").style.display="none";
}
function allSelected(){
  return state.positions.length>0 && state.positions.every(function(p){ return !!p.cardId; });
}
/* Si ya hay una interpretación generada y cambia una carta o su sentido,
   se actualiza sola para que el significado coincida con el sentido actual */
function refreshInterpretationIfExists(){
  if(state.interpretation) buildInterpretation();
}
function usedCardIds(excludeSlot){
  var ids={};
  state.positions.forEach(function(p,i){ if(i!==excludeSlot && p.cardId) ids[p.cardId]=true; });
  if(state.guide && state.guide.cardId) ids[state.guide.cardId]=true;
  return ids;
}
function renderSpread(){
  var labels=positionLabels();
  var dims=gridDims();
  var wrap=$("spread-area");
  wrap.innerHTML="";
  wrap.className = isMatrix() ? "spread matrix" : "spread";
  if(isMatrix()) wrap.style.gridTemplateColumns="repeat("+dims.cols+", auto)";
  var q=$("question").value.trim();
  $("capture-question").textContent = q ? "Pregunta: "+q : "Pregunta: (sin pregunta — lectura general)";
  state.positions.forEach(function(p, idx){
    var slot=document.createElement("div");
    slot.className="spread-slot";
    slot.innerHTML = '<div class="pos-label"><strong>Posición '+(idx+1)+'</strong>'+esc(labels[idx]||("Carta "+(idx+1)))+'</div>';
    if(!p.cardId){
      // Vacía: en lugar de la imagen, botón para seleccionar la carta
      slot.innerHTML += '<button class="tarot-card empty-card" data-idx="'+idx+'"><span class="empty-plus">+</span><span class="empty-text">Seleccionar<br>carta</span></button>'
        + '<div class="small" style="text-align:center">Sin seleccionar</div>';
      slot.querySelector(".empty-card").addEventListener("click", function(){ openChangePicker(idx); });
    } else {
      var card=byId(p.cardId);
      slot.innerHTML += tarotCardHTML(card, p.reversed, false)
        + '<div class="small" style="text-align:center"><strong>'+esc(card.nombre)+'</strong><br>'+(p.reversed?"Invertida":"Al derecho")+'</div>'
        + '<div class="slot-actions">'
        + '<button data-act="view" data-idx="'+idx+'">Ver</button>'
        + '<button data-act="flip" data-idx="'+idx+'">Girar ↻</button>'
        + '</div>';
      // Tocar la imagen vuelve a abrir el selector para cambiarla por otra
      slot.querySelector(".tarot-card").addEventListener("click", function(){ openChangePicker(idx); });
      slot.querySelectorAll(".slot-actions button").forEach(function(btn){
        btn.addEventListener("click", function(){
          var act=btn.getAttribute("data-act"), i=parseInt(btn.getAttribute("data-idx"),10);
          if(act==="view") openCardModal(byId(state.positions[i].cardId), state.positions[i].reversed);
          if(act==="flip"){ state.positions[i].reversed=!state.positions[i].reversed; renderSpread(); renderCapture(); refreshInterpretationIfExists(); }
        });
      });
    }
    wrap.appendChild(slot);
  });
  var selectedCount = state.positions.filter(function(p){ return !!p.cardId; }).length;
  $("spread-count").textContent = selectedCount+" de "+state.positions.length+" carta(s) seleccionada(s)";
  // área de captura (para la imagen)
  renderCapture();
}
function renderGuide(){
  var zone=$("guide-zone");
  if(!settings.showGuide){
    zone.innerHTML='<p class="muted">Carta guía desactivada. Activa el interruptor “Carta de fondo del mazo” para verla en todas las tiradas.</p>';
    return;
  }
  if(!state.guide || !state.guide.cardId){
    zone.innerHTML='<p><strong>✦ Carta guía · Fondo del mazo</strong> <span class="badge guide">Siempre visible</span></p>'
      + '<button class="tarot-card empty-card" id="guide-select"><span class="empty-plus">+</span><span class="empty-text">Seleccionar<br>carta guía</span></button>'
      + '<p class="muted">Toca para elegir la carta del fondo del mazo.</p>';
    $("guide-select").addEventListener("click", function(){ openChangePicker(-1); });
    return;
  }
  var card=byId(state.guide.cardId);
  zone.innerHTML='<p><strong>✦ Carta guía · Fondo del mazo</strong> <span class="badge guide">Siempre visible</span></p>'
    + tarotCardHTML(card, state.guide.reversed, false, "guide")
    + '<p><strong>'+esc(card.nombre)+'</strong> · '+(state.guide.reversed?"Invertida":"Al derecho")+'</p>'
    + '<p class="muted">Es el fondo de tu mazo: el tema silencioso que acompaña toda la lectura. No se repite con las cartas de la tirada. Toca la imagen para cambiarla.</p>'
    + '<button class="btn small secondary" id="guide-view">Ver</button> '
    + '<button class="btn small secondary" id="guide-flip">Girar ↻</button>';
  zone.querySelector(".tarot-card").addEventListener("click", function(){ openChangePicker(-1); });
  $("guide-view").addEventListener("click", function(){ openCardModal(card, state.guide.reversed); });
  $("guide-flip").addEventListener("click", function(){ state.guide.reversed=!state.guide.reversed; renderGuide(); renderCapture(); refreshInterpretationIfExists(); });
}
function formatFecha(d){
  var meses=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  return d.getDate()+" de "+meses[d.getMonth()]+" de "+d.getFullYear();
}
function renderCapture(){
  // Imagen descargable: pregunta, fecha, ámbito, imágenes en el orden de la tirada y guía
  var q=$("question").value.trim();
  var ctx=currentAmbito();
  var dateEl=$("capture-date"); if(dateEl) dateEl.textContent=formatFecha(new Date());
  var qEl=$("capture-question"); if(qEl) qEl.textContent = q ? "Pregunta: "+q : "Pregunta: (sin pregunta — lectura general)";
  var aEl=$("capture-ambito"); if(aEl) aEl.textContent="Ámbito: "+(AMBITOS[ctx]||"Lectura general");
  // Imágenes en el mismo orden en que están en la mesa
  var grid=$("capture-images");
  if(grid){
    grid.innerHTML = state.positions.map(function(p,i){
      if(!p.cardId) return '<div class="capture-card"><div class="cap-pos">Posición '+(i+1)+'</div><div class="cap-name">(sin seleccionar)</div></div>';
      var c=byId(p.cardId);
      var label=(positionLabels()[i]||("Carta "+(i+1)));
      return '<div class="capture-card">'
        + '<img src="'+cardImageSrc(c)+'" alt="'+esc(c.nombre)+'" class="'+(p.reversed?"inverted":"")+'" onerror="this.style.display=\'none\'">'
        + '<div class="cap-pos">Posición '+(i+1)+' · '+esc(label)+'</div>'
        + '<div class="cap-name">'+esc(c.nombre)+'</div>'
        + '<div class="cap-sentido">'+(p.reversed?"⬇️ Invertida":"⬆️ Al derecho")+'</div>'
        + '</div>';
    }).join("");
  }
  var gEl=$("capture-guide");
  if(gEl){
    var g=(state.guide && state.guide.cardId) ? byId(state.guide.cardId) : null;
    gEl.innerHTML = g
      ? '<div class="capture-card" style="margin:0 auto"><img src="'+cardImageSrc(g)+'" alt="'+esc(g.nombre)+'" class="'+(state.guide.reversed?"inverted":"")+'" onerror="this.style.display=\'none\'"><div class="cap-pos">✦ Guía · Fondo del mazo</div><div class="cap-name">'+esc(g.nombre)+'</div><div class="cap-sentido">'+(state.guide.reversed?"⬇️ Invertida":"⬆️ Al derecho")+'</div></div>'
      : "";
  }
  // Interpretación completa, no un resumen cortado
  var sumEl=$("capture-summary");
  if(sumEl) sumEl.textContent = state.interpretation || "Pulsa Interpretar tirada para generar la lectura.";
}

/* Seleccionar / cambiar una carta, como en la Biblioteca: con filtros por arcanos y palos (sin repetir cartas ya en la mesa ni la guía) */
var pickerFilter="todos";
function openChangePicker(slotIdx){
  state.selectedSlot=slotIdx;
  pickerFilter="todos";
  var used=usedCardIds(slotIdx);
  // Si es la guía, la guía misma no cuenta como usada
  if(slotIdx===-1 && state.guide && state.guide.cardId) delete used[state.guide.cardId];
  var available=CARDS.filter(function(c){ return !used[c.id]; });
  $("modal-content").innerHTML =
      '<h2>'+(slotIdx===-1 ? 'Elige la carta guía' : 'Seleccionar carta')+'</h2>'
    + '<p class="muted">Como en la Biblioteca: filtra por arcanos o por palo. Solo se muestran las cartas que no están ya en la mesa ni como guía.</p>'
    + '<div class="chips" id="picker-filters">'
    + '<button class="chip active" data-filter="todos">Todas</button>'
    + '<button class="chip" data-filter="mayores">Arcanos Mayores</button>'
    + '<button class="chip" data-filter="menores">Arcanos Menores</button>'
    + '<button class="chip" data-filter="Bastos">🔥 Bastos</button>'
    + '<button class="chip" data-filter="Copas">💧 Copas</button>'
    + '<button class="chip" data-filter="Espadas">⚔️ Espadas</button>'
    + '<button class="chip" data-filter="Oros">🪙 Oros</button>'
    + '</div>'
    + '<p class="small muted" id="picker-count"></p>'
    + '<label for="picker-search">Buscar carta</label><input type="search" id="picker-search" placeholder="Ej. La Luna, As de Oros…">'
    + '<div id="picker-grid" class="grid-library" style="margin-top:12px"></div>'
    + '<div style="text-align:center;margin-top:10px"><button class="btn ghost" id="picker-cancel">Cancelar</button></div>';
  $("modal").style.display="flex";
  var drawPicker=function(){
    var q=($("picker-search").value||"").toLowerCase();
    var list=available.filter(function(c){
      if(pickerFilter==="mayores" && c.arcano!=="Mayor") return false;
      if(pickerFilter==="menores" && c.arcano!=="Menor") return false;
      if(["Bastos","Copas","Espadas","Oros"].indexOf(pickerFilter)>=0 && c.palo!==pickerFilter) return false;
      if(q && (c.nombre+" "+c.keywords.join(" ")+" "+(c.palo||"")).toLowerCase().indexOf(q)<0) return false;
      return true;
    });
    // Mismo orden que la Biblioteca: corte primero en cada palo
    list.sort(ordenBiblioteca);
    $("picker-count").textContent=list.length+" carta(s) disponible(s)";
    $("picker-grid").innerHTML=list.map(miniCardHTML).join("") || '<p class="muted">Sin resultados. Prueba otro filtro.</p>';
    document.querySelectorAll("#picker-grid .mini-card").forEach(function(el){
      el.addEventListener("click", function(){
        var id=el.getAttribute("data-card");
        if(slotIdx===-1){ state.guide={cardId:id, reversed: false}; renderGuide(); }
        else { state.positions[slotIdx]={cardId:id, reversed: state.positions[slotIdx].reversed}; renderSpread(); }
        closeModal(); renderCapture(); refreshInterpretationIfExists(); toast("Carta seleccionada ✦");
      });
    });
  };
  document.querySelectorAll("#picker-filters .chip").forEach(function(chip){
    chip.addEventListener("click", function(){
      document.querySelectorAll("#picker-filters .chip").forEach(function(c){ c.classList.remove("active"); });
      chip.classList.add("active");
      pickerFilter=chip.getAttribute("data-filter");
      drawPicker();
    });
  });
  drawPicker();
  $("picker-search").addEventListener("input", drawPicker);
  $("picker-cancel").addEventListener("click", closeModal);
}

/* Controles de tirada */
document.querySelectorAll("#spread-presets .chip").forEach(function(chip){
  chip.addEventListener("click", function(){
    document.querySelectorAll("#spread-presets .chip").forEach(function(c){ c.classList.remove("active"); });
    chip.classList.add("active");
    state.spread=chip.getAttribute("data-spread");
    $("custom-matrix").style.display = state.spread==="custom" ? "block" : "none";
    if(state.spread==="custom"){ state.rows=parseInt($("custom-rows").value,10); state.cols=parseInt($("custom-cols").value,10); }
    // Actualizar en automático, conservando las cartas ya seleccionadas
    resizeSpreadPreserve();
  });
});
$("custom-rows").addEventListener("change", function(){ state.rows=Math.max(1,Math.min(5,parseInt(this.value,10)||3)); if(state.spread==="custom") resizeSpreadPreserve(); });
$("custom-cols").addEventListener("change", function(){ state.cols=Math.max(1,Math.min(5,parseInt(this.value,10)||3)); if(state.spread==="custom") resizeSpreadPreserve(); });
/* Ámbito: se elige en Tipo de tirada y se muestra en la Interpretación, carta por carta */
document.querySelectorAll("#ambito-presets .chip").forEach(function(chip){
  chip.addEventListener("click", function(){
    document.querySelectorAll("#ambito-presets .chip").forEach(function(c){ c.classList.remove("active"); });
    chip.classList.add("active");
    state.ambito=chip.getAttribute("data-ambito");
    state.interpretation="";
    $("interpretation-box").innerHTML='<p class="muted">Ámbito: <strong>'+esc(AMBITOS[state.ambito])+'</strong>. Pulsa <strong>Interpretar tirada</strong> para leerla en ese ámbito.</p>';
    $("save-area").style.display="none";
    renderCapture();
  });
});
$("guide-toggle").checked = !!settings.showGuide;
$("guide-toggle").addEventListener("change", function(){
  settings.showGuide=this.checked; saveSettings();
  if(settings.showGuide && !state.guide) state.guide={cardId:null, reversed:false};
  if(!settings.showGuide) state.guide=null;
  renderGuide(); renderCapture();
});
$("question").addEventListener("input", function(){ renderCapture(); });
$("btn-draw").addEventListener("click", function(){ drawSpread(); toast("Tirada lista: selecciona tus cartas ✦"); });
$("btn-reshuffle").addEventListener("click", function(){ drawSpread(); toast("Tirada vaciada: vuelve a seleccionar ✦"); });
$("btn-new-question").addEventListener("click", function(){ $("question").value=""; $("question").focus(); });


/* ---------- Interpretación local (motor por reglas, sin servidor) ---------- */
function contextForQuestion(q){
  var s=q.toLowerCase();
  if(/amor|pareja|novio|novia|esposo|esposa|relaci|coraz|ex\b/.test(s)) return "amor";
  if(/trabajo|empleo|dinero|finanzas|negocio|jefe|ascenso|sueldo|venta/.test(s)) return "trabajo";
  if(/salud|cuerpo|enferm|dolor|ansiedad|sueño|energ/.test(s)) return "salud";
  return "general";
}
/* Interpretación local por reglas (respaldo cuando no hay API Key o falla la IA) */
function buildLocalInterpretation(){
  if(!state.positions.length){ toast("Primero haz una tirada."); return ""; }
  if(!allSelected()){ toast("Faltan cartas por seleccionar. Toca “Seleccionar carta” en cada posición."); return ""; }
  var q=$("question").value.trim();
  var ctx=currentAmbito();
  var ctxLabel=AMBITOS[ctx]||"Lectura general";
  var lines=[];
  lines.push("✦ INTERPRETACIÓN — TAROT RIDER-WAITE (guía de práctica)");
  lines.push("");
  lines.push("Pregunta: "+(q||"(sin pregunta — lectura general)"));
  lines.push("Ámbito: "+ctxLabel+".");
  lines.push("");
  lines.push("⚠️ Esto es una guía de práctica para aprender a leer el tarot, no una predicción.");
  lines.push("");
  lines.push("── CARTA POR CARTA ──");
  state.positions.forEach(function(p,i){
    var c=byId(p.cardId);
    var sentido=p.reversed?"Invertida":"Al derecho";
    var base=p.reversed?c.invertido:c.derecho;
    var label=(positionLabels()[i]||("Carta "+(i+1)));
    lines.push("");
    lines.push((i+1)+". "+c.nombre+" ("+sentido+") — "+label);
    lines.push("   Palabras clave: "+c.keywords.join(", ")+".");
    lines.push("   Significado: "+base);
    if(ctx!=="general"){
      // Solo el sentido de la carta: si está al derecho, solo Derecho; si está invertida, solo Invertido
      var contexto = ctx==="amor"?c.amor : ctx==="trabajo"?c.trabajo : c.salud;
      var ctxParts=contexto.split("Invertido:");
      var ctxTxt = p.reversed ? (ctxParts[1]||"").trim() : ctxParts[0].replace(/^Derecho:\s*/,"").trim();
      lines.push("   "+ctxLabel+" — "+(p.reversed?"⬇️ Invertido: ":"⬆️ Derecho: ")+ctxTxt);
    }
  });
  if(state.guide && state.guide.cardId){
    var g=byId(state.guide.cardId);
    lines.push("");
    lines.push("✦ CARTA GUÍA — FONDO DEL MAZO: "+g.nombre+" ("+(state.guide.reversed?"Invertida":"Al derecho")+")");
    lines.push("   Su mensaje: "+(state.guide.reversed?g.invertido:g.derecho));
    if(ctx!=="general"){
      var gctx = ctx==="amor"?g.amor : ctx==="trabajo"?g.trabajo : g.salud;
      var gParts=gctx.split("Invertido:");
      var gTxt = state.guide.reversed ? (gParts[1]||"").trim() : gParts[0].replace(/^Derecho:\s*/,"").trim();
      lines.push("   "+ctxLabel+" — "+(state.guide.reversed?"⬇️ Invertido: ":"⬆️ Derecho: ")+gTxt);
    }
  }
  var text=lines.join("\n");
  state.interpretation=text;
  $("interpretation-box").innerHTML='<div class="interpretation">'+esc(text)+'</div>';
  $("save-area").style.display="block";
  renderCapture();
  return text;
}

/* Interpretación: solo la local, por reglas del código (sin IA) */
function buildInterpretation(){
  buildLocalInterpretation();
}
$("btn-interpret").addEventListener("click", function(){ buildInterpretation(); });

/* ---------- Guardar como imagen (canvas nativo, sin html2canvas) ---------- */
// Antes fallaba con html2canvas cuando la captura llevaba imágenes.
// Ahora se dibuja directo en un canvas: no necesita internet ni librería externa.
function loadImg(src){
  return new Promise(function(resolve){
    var done=false;
    var finish=function(v){ if(!done){ done=true; resolve(v); } };
    var img=new Image();
    img.onload=function(){ finish(img); };
    img.onerror=function(){ finish(null); };
    // Si la imagen no carga en 3 s (p. ej. al abrir con doble clic), no quedarse colgado
    setTimeout(function(){ finish(null); }, 3000);
    img.src=src;
  });
}
function wrapText(ctx, text, maxWidth){
  var lines=[];
  String(text||"").split("\n").forEach(function(par){
    var words=par.split(/\s+/).filter(Boolean);
    var line="";
    words.forEach(function(w){
      var test=line?line+" "+w:w;
      if(ctx.measureText(test).width>maxWidth && line){ lines.push(line); line=w; }
      else line=test;
    });
    if(line) lines.push(line);
    if(!words.length) lines.push("");
  });
  return lines;
}
function drawCardImage(ctx, img, x, y, w, h, reversed, fallbackName){
  if(!img){
    // Respaldo sin foto: cuadro con el nombre, para que la imagen siempre se pueda descargar
    ctx.fillStyle="#2a1650"; ctx.fillRect(x,y,w,h);
    ctx.strokeStyle="#d4af37"; ctx.lineWidth=2; ctx.strokeRect(x,y,w,h);
    ctx.fillStyle="#ffffff"; ctx.font="bold 20px sans-serif"; ctx.textAlign="center";
    wrapText(ctx, fallbackName||"Sin imagen", w-20).forEach(function(l, idx){
      ctx.fillText(l, x+w/2, y+h/2-10+idx*24);
    });
    return;
  }
  ctx.save();
  // Esquinas redondeadas
  ctx.beginPath();
  var r=12;
  ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
  ctx.clip();
  if(reversed){ ctx.translate(x+w/2, y+h/2); ctx.rotate(Math.PI); ctx.drawImage(img, -w/2, -h/2, w, h); }
  else ctx.drawImage(img, x, y, w, h);
  ctx.restore();
  ctx.strokeStyle="#d4af37"; ctx.lineWidth=2; ctx.strokeRect(x,y,w,h);
}
function generateCaptureCanvas(includeImages){
  if(includeImages===undefined) includeImages=true;
  return new Promise(function(resolve, reject){
    if(!state.positions.length) return reject(new Error("sin tirada"));
    if(!allSelected()) return reject(new Error("faltan cartas"));
    if(!state.interpretation) buildLocalInterpretation();
    var q=$("question").value.trim();
    var ctx2=currentAmbito();
    var W=1000, pad=44, gap=16;
    var cols=Math.min(5, Math.max(1, state.positions.length));
    var cardW=Math.floor((W-pad*2-gap*(cols-1))/cols);
    var cardH=Math.floor(cardW*1.5);
    // Cargar imágenes de las cartas y de la guía (si includeImages es false, se dibujan cuadros con el nombre)
    var jobs=state.positions.map(function(p){ return (includeImages && p.cardId) ? loadImg(cardImageSrc(byId(p.cardId))) : Promise.resolve(null); });
    var guideJob=(includeImages && state.guide && state.guide.cardId) ? loadImg(cardImageSrc(byId(state.guide.cardId))) : Promise.resolve(null);
    Promise.all(jobs.concat([guideJob])).then(function(imgs){
      var guideImg=imgs[imgs.length-1];
      var cardImgs=imgs.slice(0, state.positions.length);
      // Medir la interpretación para calcular la altura
      var tmp=document.createElement("canvas").getContext("2d");
      tmp.font="20px sans-serif";
      var interpLines=wrapText(tmp, state.interpretation||"", W-pad*2);
      var rows=Math.ceil(state.positions.length/cols);
      var cardsH=rows*(cardH+62)+20;
      var hasGuide=!!(state.guide && state.guide.cardId);
      var guideH=hasGuide ? (cardH+62+40) : 0;
      var interpH=interpLines.length*28+60;
      var H=pad+90+40+30+cardsH+guideH+interpH+60;
      var canvas=document.createElement("canvas");
      canvas.width=W; canvas.height=H;
      var ctx=canvas.getContext("2d");
      // Fondo
      ctx.fillStyle="#1e0f3d"; ctx.fillRect(0,0,W,H);
      var y=pad;
      ctx.fillStyle="#d4af37"; ctx.font="bold 38px serif"; ctx.textAlign="center";
      ctx.fillText("🌙 Tarot Rider-Waite ✦", W/2, y+38); y+=62;
      ctx.fillStyle="#c9b8e8"; ctx.font="20px sans-serif";
      ctx.fillText(formatFecha(new Date()), W/2, y+20); y+=36;
      ctx.fillStyle="#ffffff"; ctx.font="bold 24px sans-serif";
      wrapText(ctx, "Pregunta: "+(q||"(sin pregunta — lectura general)"), W-pad*2).forEach(function(l){ ctx.fillText(l, W/2, y+24); y+=28; });
      ctx.fillStyle="#c9b8e8"; ctx.font="20px sans-serif";
      ctx.fillText("Ámbito: "+(AMBITOS[ctx2]||"Lectura general"), W/2, y+22); y+=44;
      // Cartas en orden
      state.positions.forEach(function(p,i){
        var col=i%cols, row=Math.floor(i/cols);
        var x=pad+col*(cardW+gap), cy=y+row*(cardH+62);
        var c=byId(p.cardId);
        drawCardImage(ctx, cardImgs[i], x, cy, cardW, cardH, p.reversed, c.nombre);
        ctx.fillStyle="#c9b8e8"; ctx.font="17px sans-serif"; ctx.textAlign="center";
        ctx.fillText("Posición "+(i+1)+" · "+(positionLabels()[i]||("Carta "+(i+1))), x+cardW/2, cy+cardH+22);
        ctx.fillStyle="#ffffff"; ctx.font="bold 19px sans-serif";
        ctx.fillText(c.nombre, x+cardW/2, cy+cardH+44);
        ctx.fillStyle="#d4af37"; ctx.font="17px sans-serif";
        ctx.fillText(p.reversed?"⬇️ Invertida":"⬆️ Al derecho", x+cardW/2, cy+cardH+62);
      });
      y+=cardsH;
      // Guía
      if(hasGuide){
        var g=byId(state.guide.cardId);
        var gx=(W-cardW)/2;
        drawCardImage(ctx, guideImg, gx, y, cardW, cardH, state.guide.reversed, g.nombre);
        ctx.fillStyle="#c9b8e8"; ctx.font="17px sans-serif"; ctx.textAlign="center";
        ctx.fillText("✦ Guía · Fondo del mazo", W/2, y+cardH+22);
        ctx.fillStyle="#ffffff"; ctx.font="bold 19px sans-serif";
        ctx.fillText(g.nombre, W/2, y+cardH+44);
        ctx.fillStyle="#d4af37"; ctx.font="17px sans-serif";
        ctx.fillText(state.guide.reversed?"⬇️ Invertida":"⬆️ Al derecho", W/2, y+cardH+62);
        y+=guideH;
      }
      // Interpretación completa
      ctx.fillStyle="#d4af37"; ctx.font="bold 24px sans-serif"; ctx.textAlign="left";
      ctx.fillText("Interpretación", pad, y+28); y+=48;
      ctx.fillStyle="#ffffff"; ctx.font="20px sans-serif";
      interpLines.forEach(function(l){ ctx.fillText(l, pad, y+22); y+=28; });
      y+=30;
      ctx.fillStyle="#c9b8e8"; ctx.font="17px sans-serif"; ctx.textAlign="center";
      ctx.fillText("Guía de práctica para aprender tarot · No es una predicción", W/2, y+20);
      resolve(canvas);
    }).catch(reject);
  });
}
/* Al abrir con doble clic (file://) el navegador bloquea exportar un canvas
   con fotos locales ("tainted canvas") y toDataURL falla. Por eso, si eso pasa,
   se vuelve a generar la imagen SIN fotos (con cuadros y nombres) para que
   SIEMPRE se descargue algo. Para que salgan las fotos, abre la app con el
   servidor local: en la carpeta, `npm run serve` o `python3 -m http.server 8080`,
   y abre http://localhost:8080 */
function downloadCanvas(canvas){
  var link=document.createElement("a");
  var date=new Date().toISOString().slice(0,10);
  link.download="tarot-tirada-"+date+".png";
  link.href=canvas.toDataURL("image/png"); // aquí es donde falla si el canvas está "contaminado"
  link.click();
}
function downloadImage(){
  if(!state.positions.length){ toast("Primero haz una tirada."); return; }
  if(!allSelected()){ toast("Faltan cartas por seleccionar."); return; }
  toast("Generando imagen…");
  generateCaptureCanvas(true).then(function(canvas){
    try{
      downloadCanvas(canvas);
      toast("Imagen descargada ✦");
    }catch(err){
      console.warn("Canvas con fotos bloqueado, reintento sin fotos:", err);
      generateCaptureCanvas(false).then(function(canvas2){
        downloadCanvas(canvas2);
        toast("Imagen descargada (sin fotos: abre la app con el servidor local para que salgan las fotos) ✦");
      }).catch(function(err2){
        console.warn("Tampoco sin fotos:", err2);
        toast("No se pudo generar la imagen: "+(err2 && err2.message ? err2.message : "error desconocido"));
      });
    }
  }).catch(function(err){
    console.warn("No se pudo generar la imagen:", err);
    toast("No se pudo generar la imagen: "+(err && err.message ? err.message : "inténtalo de nuevo"));
  });
}
$("btn-download-img").addEventListener("click", downloadImage);
$("btn-share-img").addEventListener("click", function(){
  if(!state.positions.length){ toast("Primero haz una tirada."); return; }
  if(!allSelected()){ toast("Faltan cartas por seleccionar."); return; }
  var doShare=function(canvas){
    canvas.toBlob(function(blob){
      if(!blob){ // canvas contaminado: reintentar sin fotos
        generateCaptureCanvas(false).then(doShare).catch(function(){ toast("No se pudo generar la imagen."); });
        return;
      }
      var file=new File([blob], "tarot-tirada.png", {type:"image/png"});
      if(navigator.canShare && navigator.canShare({files:[file]})){
        navigator.share({ files:[file], title:"Mi tirada de Tarot Rider-Waite", text:($("question").value.trim()||"Mi tirada de tarot") }).catch(function(){});
      } else {
        var link=document.createElement("a"); link.download="tarot-tirada.png"; link.href=URL.createObjectURL(blob); link.click();
        toast("Compartir no disponible: se descargó la imagen.");
      }
    }, "image/png");
  };
  generateCaptureCanvas(true).then(doShare).catch(function(){ toast("No se pudo generar la imagen."); });
});

/* ---------- Diario ---------- */
function loadDiary(){ try{ return JSON.parse(localStorage.getItem(DIARY_KEY)||"[]"); }catch(e){ return []; } }
function saveDiary(list){ try{ localStorage.setItem(DIARY_KEY, JSON.stringify(list)); }catch(e){ toast("No se pudo guardar (almacenamiento lleno)."); } }
$("btn-save-diary").addEventListener("click", function(){
  if(!state.positions.length){ toast("Primero haz una tirada."); return; }
  if(!allSelected()){ toast("Faltan cartas por seleccionar."); return; }
  if(!state.interpretation) buildLocalInterpretation(); // local síncrona para la imagen/diario, la IA ya se usó al pulsar Interpretar
  var entry={
    id: Date.now(),
    fecha: new Date().toISOString(),
    pregunta: $("question").value.trim(),
    ambito: AMBITOS[currentAmbito()]||"Lectura general",
    spread: state.spread==="custom" ? (state.rows+"x"+state.cols+" personalizada") : state.spread,
    cartas: state.positions.map(function(p,i){ var c=byId(p.cardId); return {pos:i+1, nombre:c.nombre, sentido:p.reversed?"Invertida":"Al derecho"}; }),
    guia: (state.guide && state.guide.cardId) ? { nombre: byId(state.guide.cardId).nombre, sentido: state.guide.reversed?"Invertida":"Al derecho" } : null,
    interpretacion: state.interpretation
  };
  var list=loadDiary(); list.unshift(entry); saveDiary(list);
  toast("Guardada en tu diario ✦"); renderDiary();
});
function renderDiary(){
  var q=($("diary-search").value||"").toLowerCase();
  var list=loadDiary().filter(function(e){
    if(!q) return true;
    return ((e.pregunta||"")+" "+e.cartas.map(function(c){ return c.nombre; }).join(" ")+" "+(e.interpretacion||"")).toLowerCase().indexOf(q)>=0;
  });
  $("diary-count").textContent=list.length+" lectura(s) guardada(s)";
  if(!list.length){ $("diary-list").innerHTML='<p class="muted">Aún no hay lecturas. Haz una tirada y pulsa “Guardar en diario”.</p>'; return; }
  $("diary-list").innerHTML=list.map(function(e){
    var d=new Date(e.fecha);
    var fecha=d.toLocaleDateString("es-MX",{day:"numeric",month:"long",year:"numeric"})+" · "+d.toLocaleTimeString("es-MX",{hour:"2-digit",minute:"2-digit"});
    return '<div class="diary-item" data-id="'+e.id+'">'
      + '<div class="d-meta">'+esc(fecha)+' · Tirada '+esc(e.spread)+'</div>'
      + '<p><strong>'+esc(e.pregunta||"(sin pregunta)")+'</strong></p>'
      + '<p class="small muted">'+e.cartas.map(function(c){ return esc(c.nombre)+" ("+esc(c.sentido)+")"; }).join(" · ")
      + (e.guia ? '<br>Guía: '+esc(e.guia.nombre)+' ('+esc(e.guia.sentido)+')' : "")+'</p>'
      + '<button class="btn small secondary" data-act="view">Ver lectura</button> '
      + '<button class="btn small ghost" data-act="del">Borrar</button>'
      + '<div class="diary-detail" style="display:none;margin-top:8px"><div class="interpretation">'+esc(e.interpretacion||"")+'</div></div>'
      + '</div>';
  }).join("");
  document.querySelectorAll("#diary-list .diary-item").forEach(function(item){
    item.querySelector('[data-act="view"]').addEventListener("click", function(){
      var det=item.querySelector(".diary-detail");
      det.style.display = det.style.display==="none" ? "block" : "none";
      this.textContent = det.style.display==="none" ? "Ver lectura" : "Ocultar lectura";
    });
    item.querySelector('[data-act="del"]').addEventListener("click", function(){
      if(!confirm("¿Borrar esta lectura del diario?")) return;
      var id=parseInt(item.getAttribute("data-id"),10);
      saveDiary(loadDiary().filter(function(e){ return e.id!==id; }));
      renderDiary(); toast("Lectura borrada.");
    });
  });
}
$("diary-search").addEventListener("input", renderDiary);
$("btn-export-diary").addEventListener("click", function(){
  var list=loadDiary();
  if(!list.length){ toast("No hay lecturas para exportar."); return; }
  var blob=new Blob([JSON.stringify(list,null,2)], {type:"application/json"});
  var link=document.createElement("a");
  link.download="tarot-diario.json"; link.href=URL.createObjectURL(blob); link.click();
  toast("Diario exportado.");
});
$("btn-clear-diary").addEventListener("click", function(){
  if(!confirm("¿Borrar TODO el diario? Esta acción no se puede deshacer.")) return;
  saveDiary([]); renderDiary(); toast("Diario vaciado.");
});

/* ---------- Inicio ---------- */
renderLibrary();
renderDiary();
drawSpread();
showView("spread");
})();



