/* Tarot Rider-Waite — lógica local (sin servidor) */
(function(){
"use strict";
var CARDS = window.TAROT_CARDS || [];
var META = window.TAROT_META || { palos:{}, romanos:[] };
var DIARY_KEY = "tarot_rider_waite_diary_v1";
var SETTINGS_KEY = "tarot_rider_waite_settings_v1";

var settings = { showGuide: true };
try { var s = JSON.parse(localStorage.getItem(SETTINGS_KEY)||"null"); if(s) settings = Object.assign(settings, s); } catch(e){}

var state = {
  filter: "todos", search: "",
  spread: "3", rows: 3, cols: 3,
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
function filteredCards(){
  var q = state.search.trim().toLowerCase();
  return CARDS.filter(function(c){
    if(state.filter==="mayores" && c.arcano!=="Mayor") return false;
    if(state.filter==="menores" && c.arcano!=="Menor") return false;
    if(["Bastos","Copas","Espadas","Oros"].indexOf(state.filter)>=0 && c.palo!==state.filter) return false;
    if(q){
      var hay = (c.nombre+" "+c.keywords.join(" ")+" "+(c.palo||"")+" "+c.arcano).toLowerCase();
      if(hay.indexOf(q)<0) return false;
    }
    return true;
  });
}
function miniCardHTML(c){
  var info=paloInfo(c);
  return '<button class="mini-card" data-card="'+c.id+'">'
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
  return '<div class="'+cls+'" style="border-color:'+info.color+'">'
    + '<div class="c-num">'+esc(card.arcano==="Mayor" ? roman(card.numero) : cardNumberLabel(card)+" · "+esc(card.palo||""))+'</div>'
    + '<div class="c-symbol" style="color:'+info.color+'">'+sym+'</div>'
    + '<div class="c-name">'+esc(card.nombre)+'</div>'
    + '<div class="c-stars">✦ ✧ ✦</div>'
    + '<div class="c-arcano">'+esc(card.arcano==="Mayor" ? "Arcano Mayor" : "Arcano Menor · "+esc(info.elemento))+'</div>'
    + '</div>';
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
    + '<h3>💜 Amor</h3><p>'+esc(card.amor)+'</p>'
    + '<h3>💼 Trabajo y finanzas</h3><p>'+esc(card.trabajo)+'</p>'
    + '<h3>🌿 Salud</h3><p>'+esc(card.salud)+'</p>'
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
function drawSpread(){
  var deck=shuffle(CARDS);
  var n=spreadSize();
  state.positions=[];
  for(var i=0;i<n;i++){
    state.positions.push({ cardId: deck[i].id, reversed: Math.random()<0.22 });
  }
  if(settings.showGuide){
    // Fondo del mazo: la siguiente carta del mazo, nunca repetida
    state.guide = { cardId: deck[n].id, reversed: Math.random()<0.22 };
  } else {
    state.guide = null;
  }
  state.interpretation="";
  renderSpread();
  renderGuide();
  $("interpretation-box").innerHTML='<p class="muted">Pulsa <strong>Interpretar tirada</strong> para leer la historia de las cartas.</p>';
  $("save-area").style.display="none";
}
function usedCardIds(excludeSlot){
  var ids={};
  state.positions.forEach(function(p,i){ if(i!==excludeSlot) ids[p.cardId]=true; });
  if(state.guide) ids[state.guide.cardId]=true;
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
    var card=byId(p.cardId);
    var slot=document.createElement("div");
    slot.className="spread-slot";
    slot.innerHTML =
        '<div class="pos-label"><strong>Posición '+(idx+1)+'</strong>'+esc(labels[idx]||("Carta "+(idx+1)))+'</div>'
        + tarotCardHTML(card, p.reversed, false)
        + '<div class="small" style="text-align:center"><strong>'+esc(card.nombre)+'</strong><br>'+(p.reversed?"Invertida":"Al derecho")+'</div>'
        + '<div class="slot-actions">'
        + '<button data-act="view" data-idx="'+idx+'">Ver</button>'
        + '<button data-act="change" data-idx="'+idx+'">Cambiar</button>'
        + '<button data-act="flip" data-idx="'+idx+'">Girar ↻</button>'
        + (idx>0 ? '<button data-act="left" data-idx="'+idx+'">◀</button>' : "")
        + (idx<state.positions.length-1 ? '<button data-act="right" data-idx="'+idx+'">▶</button>' : "")
        + '</div>';
    slot.querySelector(".tarot-card").addEventListener("click", function(){ openCardModal(card, p.reversed); });
    slot.querySelectorAll(".slot-actions button").forEach(function(btn){
      btn.addEventListener("click", function(){
        var act=btn.getAttribute("data-act"), i=parseInt(btn.getAttribute("data-idx"),10);
        if(act==="view") openCardModal(byId(state.positions[i].cardId), state.positions[i].reversed);
        if(act==="flip"){ state.positions[i].reversed=!state.positions[i].reversed; renderSpread(); }
        if(act==="left"){ var t=state.positions[i-1]; state.positions[i-1]=state.positions[i]; state.positions[i]=t; renderSpread(); }
        if(act==="right"){ var t2=state.positions[i+1]; state.positions[i+1]=state.positions[i]; state.positions[i]=t2; renderSpread(); }
        if(act==="change") openChangePicker(i);
      });
    });
    wrap.appendChild(slot);
  });
  $("spread-count").textContent = state.positions.length+" carta(s) en la mesa";
  // área de captura (para la imagen)
  renderCapture();
}
function renderGuide(){
  var zone=$("guide-zone");
  if(!settings.showGuide || !state.guide){
    zone.innerHTML='<p class="muted">Carta guía desactivada. Activa el interruptor “Carta de fondo del mazo” para verla en todas las tiradas.</p>';
    return;
  }
  var card=byId(state.guide.cardId);
  zone.innerHTML='<p><strong>✦ Carta guía · Fondo del mazo</strong> <span class="badge guide">Siempre visible</span></p>'
    + tarotCardHTML(card, state.guide.reversed, false, "guide")
    + '<p><strong>'+esc(card.nombre)+'</strong> · '+(state.guide.reversed?"Invertida":"Al derecho")+'</p>'
    + '<p class="muted">Es el fondo de tu mazo: el tema silencioso que acompaña toda la lectura. No se repite con las cartas de la tirada.</p>'
    + '<button class="btn small secondary" id="guide-flip">Girar ↻</button> '
    + '<button class="btn small secondary" id="guide-change">Cambiar guía</button>';
  zone.querySelector(".tarot-card").addEventListener("click", function(){ openCardModal(card, state.guide.reversed); });
  $("guide-flip").addEventListener("click", function(){ state.guide.reversed=!state.guide.reversed; renderGuide(); renderCapture(); });
  $("guide-change").addEventListener("click", function(){ openChangePicker(-1); });
}
function renderCapture(){
  // Mini resumen para la imagen descargable
  var q=$("question").value.trim();
  var items=state.positions.map(function(p,i){
    var c=byId(p.cardId);
    return (i+1)+". "+c.nombre+" — "+(p.reversed?"Invertida":"Al derecho");
  });
  var g = state.guide ? byId(state.guide.cardId) : null;
  $("capture-cards").innerHTML = items.map(function(t){ return "<li>"+esc(t)+"</li>"; }).join("")
    + (g ? '<li><strong>Guía (fondo del mazo):</strong> '+esc(g.nombre)+' — '+(state.guide.reversed?"Invertida":"Al derecho")+'</li>' : "");
  var brief = state.interpretation ? state.interpretation.split("\n").slice(0,6).join(" ") : "Pulsa Interpretar tirada para generar la lectura.";
  $("capture-summary").textContent = brief.length>420 ? brief.slice(0,420)+"…" : brief;
}

/* Cambiar una carta por otra del mazo (sin repetir) */
function openChangePicker(slotIdx){
  state.selectedSlot=slotIdx;
  var used=usedCardIds(slotIdx);
  // Si es la guía, la guía misma no cuenta como usada
  if(slotIdx===-1 && state.guide) delete used[state.guide.cardId];
  var available=CARDS.filter(function(c){ return !used[c.id]; });
  $("modal-content").innerHTML =
      '<h2>Elige otra carta</h2>'
    + '<p class="muted">Solo se muestran las cartas que no están ya en la mesa ni como guía. Toca una para reemplazar.</p>'
    + '<label for="picker-search">Buscar carta</label><input type="search" id="picker-search" placeholder="Ej. La Luna, As de Oros…">'
    + '<div id="picker-grid" class="grid-library" style="margin-top:12px"></div>'
    + '<div style="text-align:center;margin-top:10px"><button class="btn ghost" id="picker-cancel">Cancelar</button></div>';
  $("modal").style.display="flex";
  var drawPicker=function(q){
    q=(q||"").toLowerCase();
    var list=available.filter(function(c){ return !q || (c.nombre+" "+(c.palo||"")).toLowerCase().indexOf(q)>=0; });
    $("picker-grid").innerHTML=list.map(miniCardHTML).join("") || '<p class="muted">Sin resultados.</p>';
    document.querySelectorAll("#picker-grid .mini-card").forEach(function(el){
      el.addEventListener("click", function(){
        var id=el.getAttribute("data-card");
        if(slotIdx===-1){ state.guide={cardId:id, reversed: Math.random()<0.22}; renderGuide(); }
        else { state.positions[slotIdx]={cardId:id, reversed: state.positions[slotIdx].reversed}; renderSpread(); }
        closeModal(); renderCapture(); toast("Carta cambiada ✦");
      });
    });
  };
  drawPicker("");
  $("picker-search").addEventListener("input", function(e){ drawPicker(e.target.value); });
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
  });
});
$("custom-rows").addEventListener("change", function(){ state.rows=Math.max(1,Math.min(5,parseInt(this.value,10)||3)); });
$("custom-cols").addEventListener("change", function(){ state.cols=Math.max(1,Math.min(5,parseInt(this.value,10)||3)); });
$("guide-toggle").checked = !!settings.showGuide;
$("guide-toggle").addEventListener("change", function(){
  settings.showGuide=this.checked; saveSettings();
  if(settings.showGuide && !state.guide && state.positions.length){
    var used=usedCardIds(-1); var rest=CARDS.filter(function(c){ return !used[c.id]; });
    var pick=shuffle(rest)[0]; state.guide={cardId:pick.id, reversed: Math.random()<0.22};
  }
  if(!settings.showGuide) state.guide=null;
  renderGuide(); renderCapture();
});
$("question").addEventListener("input", function(){ renderCapture(); });
$("btn-draw").addEventListener("click", function(){ drawSpread(); toast("Tirada lista ✦"); });
$("btn-reshuffle").addEventListener("click", function(){ drawSpread(); });
$("btn-new-question").addEventListener("click", function(){ $("question").value=""; $("question").focus(); });


/* ---------- Interpretación local (motor por reglas, sin servidor) ---------- */
function contextForQuestion(q){
  var s=q.toLowerCase();
  if(/amor|pareja|novio|novia|esposo|esposa|relaci|coraz|ex\b/.test(s)) return "amor";
  if(/trabajo|empleo|dinero|finanzas|negocio|jefe|ascenso|sueldo|venta/.test(s)) return "trabajo";
  if(/salud|cuerpo|enferm|dolor|ansiedad|sueño|energ/.test(s)) return "salud";
  return "general";
}
function buildInterpretation(){
  if(!state.positions.length){ toast("Primero haz una tirada."); return; }
  var q=$("question").value.trim();
  var ctx=contextForQuestion(q||"");
  var ctxLabel={amor:"Amor", trabajo:"Trabajo y finanzas", salud:"Salud", general:"Lectura general"}[ctx];
  var dims=gridDims();
  var lines=[];
  lines.push("✦ INTERPRETACIÓN — TAROT RIDER-WAITE (guía de práctica)");
  lines.push("");
  lines.push("Pregunta: "+(q||"(sin pregunta — lectura general)"));
  lines.push("Enfoque detectado: "+ctxLabel+".");
  lines.push("");
  lines.push("⚠️ Esto es una guía de práctica para aprender a leer el tarot, no una predicción. Las cartas muestran temas y posibilidades para reflexionar; tus decisiones son tuyas. Si tu pregunta es de salud, dinero o una situación grave, busca también a un profesional.");
  lines.push("");
  lines.push("── CARTA POR CARTA: POR QUÉ ESTÁ AHÍ ──");
  state.positions.forEach(function(p,i){
    var c=byId(p.cardId);
    var sentido=p.reversed?"Invertida":"Al derecho";
    var base=p.reversed?c.invertido:c.derecho;
    var contexto = ctx==="amor"?c.amor : ctx==="trabajo"?c.trabajo : ctx==="salud"?c.salud : base;
    var label=(positionLabels()[i]||("Carta "+(i+1)));
    lines.push("");
    lines.push((i+1)+". "+c.nombre+" ("+sentido+") — "+label);
    lines.push("   Palabras clave: "+c.keywords.join(", ")+".");
    lines.push("   Por qué importa aquí: "+base);
    if(ctx!=="general") lines.push("   En tu tema ("+ctxLabel.toLowerCase()+"): "+contexto);
  });
  if(state.guide){
    var g=byId(state.guide.cardId);
    lines.push("");
    lines.push("✦ CARTA GUÍA — FONDO DEL MAZO: "+g.nombre+" ("+(state.guide.reversed?"Invertida":"Al derecho")+")");
    lines.push("   Esta carta no salió en la tirada: es el fondo del mazo, el tema silencioso que acompaña toda la lectura.");
    lines.push("   Su mensaje: "+(state.guide.reversed?g.invertido:g.derecho));
    lines.push("   Léela como el consejo de fondo: si todo lo demás se nubla, vuelve a esta carta.");
  }
  // Lectura por filas y columnas (matrices)
  if(isMatrix()){
    lines.push("");
    lines.push("── HISTORIA FILA POR FILA ──");
    for(var r=0;r<dims.rows;r++){
      var rowCards=[];
      for(var c2=0;c2<dims.cols;c2++){ var p2=state.positions[r*dims.cols+c2]; if(p2) rowCards.push(byId(p2.cardId).nombre+(p2.reversed?" (inv.)":"")); }
      lines.push("Fila "+(r+1)+": "+rowCards.join(" → ")+".");
      lines.push("   Esta fila habla de una secuencia: lo primero abre el tema, lo del medio lo desarrolla y lo último lo cierra o lo transforma. Léela como una frase completa, no como cartas sueltas.");
    }
    lines.push("");
    lines.push("── HISTORIA COLUMNA POR COLUMNA ──");
    for(var c3=0;c3<dims.cols;c3++){
      var colCards=[];
      for(var r2=0;r2<dims.rows;r2++){ var p3=state.positions[r2*dims.cols+c3]; if(p3) colCards.push(byId(p3.cardId).nombre+(p3.reversed?" (inv.)":"")); }
      lines.push("Columna "+(c3+1)+": "+colCards.join(" → ")+".");
      lines.push("   Esta columna es un hilo vertical: sigue un mismo aspecto (por ejemplo, lo emocional, lo práctico o lo mental) de arriba a abajo y mira cómo cambia.");
    }
    // Centro y esquinas
    if(dims.rows%2===1 && dims.cols%2===1){
      var centerIdx=Math.floor(dims.rows/2)*dims.cols+Math.floor(dims.cols/2);
      var cc=byId(state.positions[centerIdx].cardId);
      lines.push("");
      lines.push("── CARTA CENTRAL ──");
      lines.push("La carta central es "+cc.nombre+" ("+(state.positions[centerIdx].reversed?"invertida":"al derecho")+"). Es el corazón de la tirada: el tema alrededor del cual gira todo lo demás. "+(state.positions[centerIdx].reversed?cc.invertido:cc.derecho));
    }
    var corners=[0, dims.cols-1, (dims.rows-1)*dims.cols, dims.rows*dims.cols-1];
    var cornerNames=corners.filter(function(idx,ix){ return corners.indexOf(idx)===ix; }).map(function(idx){ var c4=byId(state.positions[idx].cardId); return c4.nombre+(state.positions[idx].reversed?" (inv.)":""); });
    lines.push("");
    lines.push("── ESQUINAS ──");
    lines.push("Esquinas: "+cornerNames.join(" · ")+".");
    lines.push("Las esquinas marcan el marco de la lectura: la primera esquina es el punto de partida, la última es hacia dónde apunta todo. Si las esquinas se contradicen, la lectura habla de una tensión entre el inicio y el destino; si se parecen, el camino es coherente.");
  } else if(state.spread==="3" || state.spread==="5"){
    lines.push("");
    lines.push("── LA HISTORIA COMPLETA ──");
    var seq=state.positions.map(function(p){ var c=byId(p.cardId); return c.nombre+(p.reversed?" (inv.)":""); }).join(" → ");
    lines.push(seq+".");
    lines.push("Léela como una frase: el pasado (o el origen) explica el presente, y el presente apunta al consejo y al resultado. Si una carta invertida aparece en medio, es el nudo de la historia: ahí está el aprendizaje.");
  }
  // Patrones: palos, mayores, invertidas
  var counts={Mayor:0, Bastos:0, Copas:0, Espadas:0, Oros:0};
  var inv=0;
  state.positions.forEach(function(p){ var c=byId(p.cardId); if(c.arcano==="Mayor") counts.Mayor++; else counts[c.palo]++; if(p.reversed) inv++; });
  lines.push("");
  lines.push("── LO QUE SE REPITE: PATRONES ──");
  lines.push("Arcanos Mayores: "+counts.Mayor+" de "+state.positions.length+". "+(counts.Mayor>=Math.ceil(state.positions.length/2) ? "Predominan: es una lectura de temas grandes, de lecciones de vida, no solo de detalles del día a día." : counts.Mayor===0 ? "No hay Arcanos Mayores: la lectura habla de lo cotidiano y lo práctico, de cosas que puedes mover con acciones concretas." : "Hay algunos Arcanos Mayores: los temas grandes se mezclan con lo cotidiano."));
  var suitNames=[["Bastos",counts.Bastos],["Copas",counts.Copas],["Espadas",counts.Espadas],["Oros",counts.Oros]].sort(function(a,b){ return b[1]-a[1]; });
  if(suitNames[0][1]>0){
    var top=suitNames[0];
    var tema={Bastos:"acción, pasión y creatividad", Copas:"emociones, amor e intuición", Espadas:"mente, verdad y decisiones", Oros:"dinero, trabajo y cuerpo"}[top[0]];
    lines.push("Palo predominante: "+top[0]+" ("+top[1]+" carta(s)) — el tema de fondo es "+tema+".");
    var others=suitNames.filter(function(s){ return s[1]===0; }).map(function(s){ return s[0]; });
    if(others.length) lines.push("Palos ausentes: "+others.join(", ")+" — esos temas casi no aparecen en esta lectura; puede ser un ángulo que falta mirar.");
  }
  lines.push("Cartas invertidas: "+inv+" de "+state.positions.length+". "+(inv===0?"Ninguna invertida: la energía fluye directa; la lectura es más sencilla de leer.": inv>=Math.ceil(state.positions.length/2)?"Más de la mitad invertidas: hay bloqueos, retrasos o cosas que se viven por dentro. No es 'malo': es una invitación a revisar qué está atorado.":"Algunas invertidas: marcan los puntos de fricción o de aprendizaje; léelas como 'esto pide atención', no como castigo."));
  lines.push("");
  lines.push("── CONSEJO FINAL ──");
  var last=byId(state.positions[state.positions.length-1].cardId);
  var guideTxt = state.guide ? " Y tu carta guía, "+byId(state.guide.cardId).nombre+", te recuerda el fondo: "+(state.guide.reversed?byId(state.guide.cardId).invertido:byId(state.guide.cardId).derecho) : "";
  lines.push("Si te quedas con una sola idea, que sea esta: la última carta, "+last.nombre+", cierra la lectura con su consejo. "+(state.positions[state.positions.length-1].reversed?last.invertido:last.derecho)+guideTxt);
  lines.push("");
  lines.push("Pregunta para llevarte: ¿qué acción pequeña y concreta puedes hacer esta semana a partir de lo que viste aquí?");
  var text=lines.join("\n");
  state.interpretation=text;
  $("interpretation-box").innerHTML='<div class="interpretation">'+esc(text)+'</div>';
  $("save-area").style.display="block";
  renderCapture();
  return text;
}
$("btn-interpret").addEventListener("click", function(){ buildInterpretation(); });

/* ---------- Guardar como imagen ---------- */
function downloadImage(){
  if(!state.positions.length){ toast("Primero haz una tirada."); return; }
  if(!state.interpretation) buildInterpretation();
  var area=$("capture-area");
  area.style.display="block";
  var doCanvas=function(){
    if(typeof html2canvas==="undefined"){ area.style.display="none"; toast("No hay conexión para cargar html2canvas. Conéctate a internet una vez o usa 'Guardar en diario'."); return; }
    html2canvas(area, { backgroundColor:"#1e0f3d", scale:2 }).then(function(canvas){
      var link=document.createElement("a");
      var date=new Date().toISOString().slice(0,10);
      link.download="tarot-tirada-"+date+".png";
      link.href=canvas.toDataURL("image/png");
      link.click();
      area.style.display="none";
      toast("Imagen descargada ✦");
    }).catch(function(){ area.style.display="none"; toast("No se pudo generar la imagen. Inténtalo de nuevo."); });
  };
  // Dar tiempo a que el área se pinte antes de capturarla
  setTimeout(doCanvas, 80);
}
$("btn-download-img").addEventListener("click", downloadImage);
$("btn-share-img").addEventListener("click", function(){
  if(!state.positions.length){ toast("Primero haz una tirada."); return; }
  if(!state.interpretation) buildInterpretation();
  var area=$("capture-area"); area.style.display="block";
  setTimeout(function(){
    if(typeof html2canvas==="undefined"){ area.style.display="none"; toast("Necesitas internet una vez para cargar html2canvas."); return; }
    html2canvas(area, { backgroundColor:"#1e0f3d", scale:2 }).then(function(canvas){
      area.style.display="none";
      canvas.toBlob(function(blob){
        var file=new File([blob], "tarot-tirada.png", {type:"image/png"});
        if(navigator.canShare && navigator.canShare({files:[file]})){
          navigator.share({ files:[file], title:"Mi tirada de Tarot Rider-Waite", text:($("question").value.trim()||"Mi tirada de tarot") }).catch(function(){});
        } else {
          var link=document.createElement("a"); link.download="tarot-tirada.png"; link.href=URL.createObjectURL(blob); link.click();
          toast("Compartir no disponible: se descargó la imagen.");
        }
      }, "image/png");
    }).catch(function(){ area.style.display="none"; toast("No se pudo generar la imagen."); });
  }, 80);
});

/* ---------- Diario ---------- */
function loadDiary(){ try{ return JSON.parse(localStorage.getItem(DIARY_KEY)||"[]"); }catch(e){ return []; } }
function saveDiary(list){ try{ localStorage.setItem(DIARY_KEY, JSON.stringify(list)); }catch(e){ toast("No se pudo guardar (almacenamiento lleno)."); } }
$("btn-save-diary").addEventListener("click", function(){
  if(!state.positions.length){ toast("Primero haz una tirada."); return; }
  if(!state.interpretation) buildInterpretation();
  var entry={
    id: Date.now(),
    fecha: new Date().toISOString(),
    pregunta: $("question").value.trim(),
    spread: state.spread==="custom" ? (state.rows+"x"+state.cols+" personalizada") : state.spread,
    cartas: state.positions.map(function(p,i){ var c=byId(p.cardId); return {pos:i+1, nombre:c.nombre, sentido:p.reversed?"Invertida":"Al derecho"}; }),
    guia: state.guide ? { nombre: byId(state.guide.cardId).nombre, sentido: state.guide.reversed?"Invertida":"Al derecho" } : null,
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
