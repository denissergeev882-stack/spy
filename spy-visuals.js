(function(root){
const escape=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
root.spyVisual=function(card){const fallback=root.SPY_IMAGES?.[card.id],still=root.SPY_STILLS?.[card.id];if(!fallback&&!still)return '';const label=still?'Кадр из произведения / фото':'Иллюстрация сцены';return '<span class="scene-visual"><img src="'+escape(still||fallback)+'" '+(still&&fallback?'data-fallback="'+escape(fallback)+'" onerror="this.onerror=null;this.src=this.dataset.fallback;this.nextElementSibling.textContent=\'Иллюстрация сцены\';" ':'')+'referrerpolicy="no-referrer" alt="" loading="eager" decoding="async"><span class="scene-credit">'+label+'</span></span>'};
})(globalThis);
