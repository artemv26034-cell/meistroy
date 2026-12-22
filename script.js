const $=s=>document.querySelector(s);
const screens=["home","catIntro","quiz","finalWords","final"].map(id=>document.getElementById(id));
const show=id=>{screens.forEach(s=>s.classList.toggle("active",s.id===id));window.scrollTo(0,0)};
let categoryIndex=0, questionIndex=0, chosen=null, freeText="", answers=[];
const wheel=$("#wheel"), spin=$("#spin");
const labels=["Опрос","Загадки","А что если..."];
let spinning=false, spinAudio;
const catAudio=$("#catAudio"), finalAudio=$("#finalAudio");
function tick(){try{const C=window.AudioContext||window.webkitAudioContext;if(!spinAudio)spinAudio=new C();const o=spinAudio.createOscillator(),g=spinAudio.createGain();o.frequency.value=620;g.gain.setValueAtTime(.035,spinAudio.currentTime);g.gain.exponentialRampToValueAtTime(.001,spinAudio.currentTime+.08);o.connect(g);g.connect(spinAudio.destination);o.start();o.stop(spinAudio.currentTime+.08)}catch(e){}}
spin.addEventListener("click",()=>{
 if(spinning)return;spinning=true;spin.disabled=true;$("#result").textContent="";
 // В первом реальном клике подготавливаем оба локальных аудио.
 // Пока пользователь проходит задания, они звучат без звука.
 [catAudio, finalAudio].forEach(audio=>{
   if(!audio) return;
   audio.muted=true;
   audio.volume=1;
   if(audio === finalAudio){
     // Тихо держим трек запущенным с первого клика: браузер разрешает
     // воспроизведение, а loop не даст ему закончиться до финальной сцены.
     audio.loop=true;
     audio.currentTime=0;
   }
   audio.play().catch(err=>console.warn("Не удалось заранее подготовить аудио:",err));
 });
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
     if(catAudio){
       catAudio.currentTime=0;
       catAudio.muted=false;
       catAudio.play().catch(err=>console.warn("Браузер заблокировал звук кота:",err));
     }
     setTimeout(()=>startQuiz(),2000);
   },650);
 },5350);
});
function startQuiz(){if(catAudio){catAudio.pause();catAudio.currentTime=0;catAudio.muted=true;}questionIndex=0;answers=[];show("quiz");renderQuestion()}
function renderQuestion(){
 const cat=window.QUIZ_DATA[categoryIndex],item=cat.items[questionIndex];chosen=null;freeText="";
 $("#categoryName").textContent=cat.title.toUpperCase();$("#progressLabel").textContent=`ВОПРОС ${questionIndex+1} ИЗ ${cat.items.length}`;
 $("#progressBar").style.width=`${(questionIndex/cat.items.length)*100}%`;
 $("#question").textContent=item.q;
 $("#blackSquare").hidden=item.image!=="black-square";
 const questionImage=$("#questionImage");
 if(questionImage){
   if(item.image && item.image!=="black-square"){
     questionImage.src=item.image;questionImage.hidden=false;
   }else{questionImage.removeAttribute("src");questionImage.hidden=true;}
 }
 const box=$("#answers");box.innerHTML="";$("#freeAnswer").hidden=!item.text;$("#freeAnswer").value="";$("#reveal").hidden=true;$("#reveal").textContent="";
 if(item.options){item.options.forEach((opt,i)=>{const b=document.createElement("button");b.className="answer";b.textContent=opt;b.addEventListener("click",()=>{chosen=i;[...box.children].forEach(x=>x.classList.remove("selected"));b.classList.add("selected");$("#next").disabled=false});box.appendChild(b)})}
 $("#next").textContent=item.confirm?"ПОНЯТНО →":"ДАЛЕЕ →";
 $("#next").disabled=!(item.confirm);
 if(item.text){$("#freeAnswer").addEventListener("input",onTextInput,{once:false});}
}
function onTextInput(e){freeText=e.target.value;$("#next").disabled=!freeText.trim()}
$("#next").addEventListener("click",()=>{
 const cat=window.QUIZ_DATA[categoryIndex],item=cat.items[questionIndex];
 if(item.options&&chosen===null)return;if(item.text&&!$("#freeAnswer").value.trim())return;
 if(!item.confirm)answers.push(item.options?item.options[chosen]:$("#freeAnswer").value.trim());
 if(item.reveal){$("#reveal").textContent=item.reveal;$("#reveal").hidden=false;$("#next").textContent="ПОНЯТНО →";$("#next").dataset.revealed="1";if(!$("#next").dataset.revealedOnce){$("#next").dataset.revealedOnce="1";return}}
 $("#next").dataset.revealed="";$("#next").dataset.revealedOnce="";
 questionIndex++;
 if(questionIndex<cat.items.length){renderQuestion()}else{runFinal()}
});
async function runFinal(){
 // Сначала полностью готовим фото и заканчиваем слова. Финальный экран
 // не показываем, пока аудио не будет поставлено точно на отметку 0:59.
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

 if(finalAudio){
   finalAudio.volume=1;
   finalAudio.loop=false;
   if(finalAudio.readyState<1){
     await new Promise((resolve,reject)=>{
       const ready=()=>{cleanup();resolve()};
       const failed=()=>{cleanup();reject(new Error("Не удалось загрузить ДИНАСТИЮ"))};
       const cleanup=()=>{
         finalAudio.removeEventListener("loadedmetadata",ready);
         finalAudio.removeEventListener("error",failed);
       };
       finalAudio.addEventListener("loadedmetadata",ready,{once:true});
       finalAudio.addEventListener("error",failed,{once:true});
     });
   }
   const target=59;
   // ВАЖНО: не останавливаем и не запускаем трек заново.
   // Он уже воспроизводится без звука с первого клика по колесу.
   // Перематываем текущий поток и ждём, пока браузер завершит seek.
   if(Math.abs(finalAudio.currentTime-target)>0.025){
     await new Promise((resolve,reject)=>{
       const done=()=>{cleanup();resolve()};
       const failed=()=>{cleanup();reject(new Error("Не удалось перемотать аудио на 0:59"))};
       const cleanup=()=>{
         finalAudio.removeEventListener("seeked",done);
         finalAudio.removeEventListener("error",failed);
       };
       finalAudio.addEventListener("seeked",done,{once:true});
       finalAudio.addEventListener("error",failed,{once:true});
       finalAudio.currentTime=target;
     });
   }
   // Проверяем, что браузер действительно установил позицию около 59.000.
   if(Math.abs(finalAudio.currentTime-target)>0.15){
     throw new Error("Позиция аудио не установилась на 0:59: " + finalAudio.currentTime);
   }
   // Не вызываем play() повторно: только снимаем mute и открываем фото.
   // Так не возникает задержки повторного старта после появления фотографии.
   finalAudio.muted=false;
   show("final");
 }else{
   show("final");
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
 [catAudio,finalAudio].forEach(audio=>{if(audio){audio.pause();audio.currentTime=0;audio.muted=true;}});
 show("home");spin.disabled=false;
});
