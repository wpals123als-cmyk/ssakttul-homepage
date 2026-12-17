
(function(){
  const wrap=document.querySelector('#review .review-marquee');
  const track=document.querySelector('#review .review-track');
  const prev=document.querySelector('#review .review-prev');
  const next=document.querySelector('#review .review-next');
  if(!wrap||!track||!prev||!next) return;
  const getStep=()=>{
    const card=track.querySelector('.review-card');
    if(!card) return Math.max(260, Math.round(wrap.clientWidth*.82));
    const gap=parseFloat(getComputedStyle(track).gap)||24;
    return Math.round(card.getBoundingClientRect().width+gap);
  };
  prev.addEventListener('click',()=>wrap.scrollBy({left:-getStep(),behavior:'smooth'}));
  next.addEventListener('click',()=>wrap.scrollBy({left:getStep(),behavior:'smooth'}));
})();
