const $=s=>document.querySelector(s);
const screens=["home","catIntro","quiz","finalWords","final"].map(id=>document.getElementById(id));
const show=id=>{screens.forEach(s=>s.classList.toggle("active",s.id===id));window.scrollTo(0,0)};
let categoryIndex=0, questionIndex=0, chosen=null, freeText="", answers=[];
const wheel=$("#wheel"), spin=$("#spin");
const labels=["Опрос","Загадки","А что если..."];
let spinning=false, spinAudio;
function tick(){try{const C=window.AudioContext||window.webkitAudioContext;if(!spinAudio)spinAudio=new C();const o=spinAudio.createOscillator(),g=spinAudio.createGain();o.frequency.value=620;g.gain.setValueAtTime(.035,spinAudio.currentTime);g.gain.exponentialRampToValueAtTime(.001,spinAudio.currentTime+.08);o.connect(g);g.connect(spinAudio.destination);o.start();o.stop(spinAudio.currentTime+.08)}catch(e){}}
spin.addEventListener("click",()=>{
 if(spinning)return;spinning=true;spin.disabled=true;$("#result").textContent="";
 const catAudio=$("#catAudio");
 if(catAudio){catAudio.muted=true;catAudio.play().then(()=>{catAudio.pause();catAudio.currentTime=0;}).catch(()=>{});}
 const idx=Math.floor(Math.random()*3), sector=360/3;
 // Pointer at top. The selected wedge's center is aligned to the pointer.
 const current=((parseFloat(wheel.dataset.rotation)||0)%360);
 const target=((360-(idx*sector+sector/2))%360);
 const delta=(target-current+360)%360;
 const rotation=(parseFloat(wheel.dataset.rotation)||0)+360*6+delta;
 wheel.style.transform=`rotate(${rotation}deg)`;wheel.dataset.rotation=rotation;
 let count=0;const timer=setInterval(()=>{tick();if(++count>18)clearInterval(timer)},260);
 setTimeout(()=>{spinning=false;categoryIndex=idx;$("#result").textContent=labels[idx];setTimeout(()=>{show("catIntro");setTimeout(()=>startQuiz(),2000)},650)},5350);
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
 show("finalWords");const words=["Поздравляю","По","итогам","результатов","Ты..."];
 const el=$("#word");
 for(const word of words){el.textContent=word;el.classList.add("show");await new Promise(r=>setTimeout(r,800));el.classList.remove("show");await new Promise(r=>setTimeout(r,200))}
 await new Promise(r=>setTimeout(r,350));show("final");await showFinalPhoto();
}
async function loadManifest(){try{const r=await fetch("data/mellstroy-images.json");if(!r.ok)throw 0;return await r.json()}catch(e){return []}}
async function showFinalPhoto(){
 const list=await loadManifest();const valid=[];
 for(const item of list){const path="assets/images/mellstroy/"+item.file;try{const r=await fetch(path,{method:"HEAD"});if(r.ok)valid.push({...item,path})}catch(e){}}
 if(!valid.length)return;
 let bag=[];try{bag=JSON.parse(localStorage.getItem("mellstroyBag")||"[]")}catch(e){}
 bag=bag.filter(name=>valid.some(x=>x.file===name));
 if(!bag.length){bag=valid.map(x=>x.file);for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}}
 const file=bag.pop();localStorage.setItem("mellstroyBag",JSON.stringify(bag));
 const item=valid.find(x=>x.file===file);$("#mellPhoto").src=item.path;$("#mellPhoto").hidden=false;$("#photoPlaceholder").hidden=true;$("#mellCaption").textContent=item.caption||"Финал уже близко.";
}
function startMusic(){const frame=$("#musicFrame");frame.src="https://music.yandex.ru/iframe/#track/153919218/album/43177815";frame.style.display="block";$("#musicToggle").textContent="ПЛЕЕР ОТКРЫТ — НАЖМИ PLAY";$("#musicToggle").disabled=true}
$("#musicToggle").addEventListener("click",startMusic);
$("#restart").addEventListener("click",()=>{wheel.style.transition="none";wheel.style.transform="rotate(0deg)";wheel.dataset.rotation=0;requestAnimationFrame(()=>wheel.style.transition="");$("#result").textContent="";$("#mellPhoto").hidden=true;$("#photoPlaceholder").hidden=false;$("#mellCaption").textContent="";$("#musicFrame").src="";$("#musicFrame").style.display="none";const catAudio=$("#catAudio");if(catAudio){catAudio.pause();catAudio.currentTime=0;}$("#musicToggle").disabled=false;$("#musicToggle").textContent="ВКЛЮЧИТЬ МУЗЫКУ";show("home");spin.disabled=false});
