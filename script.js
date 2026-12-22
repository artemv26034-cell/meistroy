const $=s=>document.querySelector(s);
const screens=["home","catIntro","quiz","finalWords","final"].map(id=>document.getElementById(id));
const show=id=>{screens.forEach(s=>s.classList.toggle("active",s.id===id));window.scrollTo(0,0)};
let categoryIndex=0, questionIndex=0, chosen=null, freeText="", answers=[];
const wheel=$("#wheel"), spin=$("#spin");
const labels=["Опрос","Загадки","А что если..."];
let spinning=false, spinAudio;
const FINAL_MUSIC_START = 59.0;
let finalAudioPrimed = false;
function primeFinalAudio(){
 const audio=$("#finalAudio");
 if(!audio)return;
 audio.muted=true;
 audio.volume=1;
 // Start muted from the user's wheel click so Safari receives a permitted
 // media-playback gesture before the delayed final scene.
 try{
   if(audio.readyState>=1)audio.currentTime=FINAL_MUSIC_START;
 }catch(e){}
 const playResult=audio.play();
 if(playResult&&typeof playResult.then==="function"){
   playResult.then(()=>{finalAudioPrimed=true;}).catch(err=>{
     finalAudioPrimed=false;
     console.warn("Не удалось заранее подготовить финальную музыку:",err);
   });
 }
}
function waitForAudioEvent(audio,eventName,timeout=2500){
 return new Promise(resolve=>{
   let finished=false;
   const done=()=>{if(finished)return;finished=true;clearTimeout(timer);audio.removeEventListener(eventName,done);resolve();};
   const timer=setTimeout(done,timeout);
   audio.addEventListener(eventName,done,{once:true});
 });
}
function tick(){try{const C=window.AudioContext||window.webkitAudioContext;if(!spinAudio)spinAudio=new C();const o=spinAudio.createOscillator(),g=spinAudio.createGain();o.frequency.value=620;g.gain.setValueAtTime(.035,spinAudio.currentTime);g.gain.exponentialRampToValueAtTime(.001,spinAudio.currentTime+.08);o.connect(g);g.connect(spinAudio.destination);o.start();o.stop(spinAudio.currentTime+.08)}catch(e){}}
spin.addEventListener("click",()=>{
 if(spinning)return;spinning=true;spin.disabled=true;$("#result").textContent="";
 primeFinalAudio();
 const catAudio=$("#catAudio");
 // Запускаем аудио без звука в момент нажатия на колесо:
 // это помогает обойти блокировку autoplay в браузерах.
 if(catAudio){
   catAudio.pause();
   catAudio.currentTime=0;
   catAudio.muted=true;
   catAudio.volume=1;
   catAudio.play().catch(err=>console.warn("Не удалось заранее запустить аудио кота:",err));
 }
 const idx=Math.floor(Math.random()*3), sector=360/3;
 // Pointer at top. The selected wedge's center is aligned to the pointer.
 const current=((parseFloat(wheel.dataset.rotation)||0)%360);
 const target=((360-(idx*sector+sector/2))%360);
 const delta=(target-current+360)%360;
 const rotation=(parseFloat(wheel.dataset.rotation)||0)+360*6+delta;
 wheel.style.transform=`rotate(${rotation}deg)`;wheel.dataset.rotation=rotation;
 let count=0;const timer=setInterval(()=>{tick();if(++count>18)clearInterval(timer)},260);
 setTimeout(()=>{
   spinning=false;
   categoryIndex=idx;
   $("#result").textContent=labels[idx];
   setTimeout(()=>{
     show("catIntro");
     const catAudio=$("#catAudio");
     if(catAudio){
       catAudio.muted=false;
       catAudio.play().catch(err=>console.warn("Браузер заблокировал звук кота:",err));
     }
     setTimeout(()=>startQuiz(),2000);
   },650);
 },5350);
});
function startQuiz(){const catAudio=$("#catAudio");if(catAudio){catAudio.pause();catAudio.currentTime=0;}questionIndex=0;answers=[];show("quiz");renderQuestion()}
function renderQuestion(){
 const cat=window.QUIZ_DATA[categoryIndex],item=cat.items[questionIndex];chosen=null;freeText="";
 $("#categoryName").textContent=cat.title.toUpperCase();$("#progressLabel").textContent=`ВОПРОС ${questionIndex+1} ИЗ ${cat.items.length}`;
 $("#progressBar").style.width=`${(questionIndex/cat.items.length)*100}%`;
 $("#question").textContent=item.q;$("#blackSquare").hidden=item.image!=="black-square";
 const box=$("#answers");box.innerHTML="";$("#freeAnswer").hidden=!item.text;$("#freeAnswer").value="";$("#reveal").hidden=true;$("#reveal").textContent="";
 if(item.options){item.options.forEach((opt,i)=>{const b=document.createElement("button");b.className="answer";b.textContent=opt;b.addEventListener("click",()=>{chosen=i;[...box.children].forEach(x=>x.classList.remove("selected"));b.classList.add("selected");$("#next").disabled=false});box.appendChild(b)})}
 $("#next").disabled=true;
 if(item.text){$("#freeAnswer").addEventListener("input",onTextInput,{once:false});}
}
function onTextInput(e){freeText=e.target.value;$("#next").disabled=!freeText.trim()}
$("#next").addEventListener("click",()=>{
 const cat=window.QUIZ_DATA[categoryIndex],item=cat.items[questionIndex];
 if(item.options&&chosen===null)return;if(item.text&&!$("#freeAnswer").value.trim())return;
 answers.push(item.options?item.options[chosen]:$("#freeAnswer").value.trim());
 if(item.reveal){$("#reveal").textContent=item.reveal;$("#reveal").hidden=false;$("#next").textContent="ПОНЯТНО →";$("#next").dataset.revealed="1";if(!$("#next").dataset.revealedOnce){$("#next").dataset.revealedOnce="1";return}}
 $("#next").dataset.revealed="";$("#next").dataset.revealedOnce="";
 questionIndex++;
 if(questionIndex<cat.items.length){renderQuestion()}else{runFinal()}
});
async function runFinal(){
 // Загружаем финальную фотографию, пока идут финальные слова.
 const photoReady=prepareFinalPhoto();
 show("finalWords");
 const words=["Поздравляю","По","итогам","результатов","Ты..."];
 const el=$("#word");
 for(const word of words){
   el.textContent=word;
   el.classList.add("show");
   await new Promise(r=>setTimeout(r,800));
   el.classList.remove("show");
   await new Promise(r=>setTimeout(r,200));
 }
 await photoReady;
 await new Promise(r=>setTimeout(r,350));

 const audio=$("#finalAudio");
 if(audio){
   audio.muted=true;
   // The element was started muted on the wheel click. Keep that same
   // playback instance alive and seek it to the requested 00:59 point.
   if(audio.readyState<1){
     await waitForAudioEvent(audio,"loadedmetadata",5000);
   }
   try{
     const seeked=waitForAudioEvent(audio,"seeked",4000);
     audio.currentTime=FINAL_MUSIC_START;
     await seeked;
   }catch(err){
     console.warn("Не удалось перемотать финальную музыку к 00:59:",err);
   }
   if(audio.paused){
     try{
       const playResult=audio.play();
       if(playResult&&typeof playResult.then==="function")await playResult;
     }catch(err){
       console.warn("Браузер заблокировал запуск финальной музыки:",err);
     }
   }
   // Reveal the photo and unmute in one task, so both begin on the same
   // rendered frame. The audio position is 59.0 seconds, not track start.
   show("final");
   audio.muted=false;
 }else{
   show("final");
   console.error("В index.html не найден audio#finalAudio");
 }
}

async function loadManifest(){
 try{
   const r=await fetch("data/mellstroy-images.json");
   if(!r.ok)throw new Error("manifest");
   return await r.json();
 }catch(e){return []}
}
function prepareFinalPhoto(){
 return loadManifest().then(async list=>{
   const photo=$("#mellPhoto");
   const placeholder=$("#photoPlaceholder");
   if(!list.length)return;

   let bag=[];
   try{bag=JSON.parse(localStorage.getItem("mellstroyBag")||"[]")}catch(e){}
   bag=bag.filter(name=>list.some(x=>x.file===name));

   if(!bag.length){
     bag=list.map(x=>x.file);
     for(let i=bag.length-1;i>0;i--){
       const j=Math.floor(Math.random()*(i+1));
       [bag[i],bag[j]]=[bag[j],bag[i]];
     }
   }

   // Пробуем изображения напрямую, без медленных последовательных HEAD-запросов.
   while(bag.length){
     const file=bag.pop();
     const item=list.find(x=>x.file===file);
     if(!item)continue;
     const path="assets/images/mellstroy/"+item.file;
     const loaded=await new Promise(resolve=>{
       photo.onload=()=>resolve(true);
       photo.onerror=()=>resolve(false);
       photo.src=path;
     });
     if(loaded){
       localStorage.setItem("mellstroyBag",JSON.stringify(bag));
       photo.hidden=false;
       placeholder.hidden=true;
       $("#mellCaption").textContent=item.caption||"Финал уже близко.";
       return;
     }
   }
   localStorage.setItem("mellstroyBag","[]");
 });
}
$("#restart").addEventListener("click",()=>{
 wheel.style.transition="none";wheel.style.transform="rotate(0deg)";wheel.dataset.rotation=0;requestAnimationFrame(()=>wheel.style.transition="");
 $("#result").textContent="";$("#mellPhoto").hidden=true;$("#photoPlaceholder").hidden=false;$("#mellCaption").textContent="";
 const finalAudio=$("#finalAudio");if(finalAudio){finalAudio.pause();finalAudio.currentTime=0;finalAudio.muted=true;}
 finalAudioPrimed=false;
 const catAudio=$("#catAudio");if(catAudio){catAudio.pause();catAudio.currentTime=0;}
 show("home");spin.disabled=false;
});
