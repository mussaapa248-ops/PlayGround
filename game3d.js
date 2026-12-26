
// Player, pale mare, and interaction loop.
const player={x:0,z:shore(0)+8,mounted:false,dir:0,foot:0};
const horse={x:-1.8,z:shore(-1.8)+7.8,dir:0};
const keys={},touch={x:0,y:0};
const collected=new Set(),haunted=new Set();
let started=false,sound=true,audioCtx=null,toastTimer=0,elapsed=0,last=performance.now();
const particles=[];

function makeHorse(){
  const g=new THREE.Group(), dark=mat('#4a4a42'), pale=mat('#d8d1b5'), mane=mat('#aaa78f'), saddle=mat('#6f4935');
  mesh(sphereGeo,pale,g,0,1.05,0,1.45,.62,.72);
  mesh(sphereGeo,pale,g,.95,1.62,-.5,.48,.48,.66);
  mesh(boxGeo,mane,g,.95,1.87,-.98,.12,.14,.55);
  mesh(sphereGeo,pale,g,.88,2.02,-.9,.27,.22,.22);
  mesh(new THREE.ConeGeometry(.11,.38,5),pale,g,.78,2.28,-1.03);mesh(new THREE.ConeGeometry(.11,.38,5),pale,g,1.02,2.28,-1.03);
  mesh(boxGeo,saddle,g,0,1.62,0,.72,.12,.62);
  for(const [x,z] of [[-.95,-.48],[.95,-.48],[-.95,.48],[.95,.48]]){
    const leg=mesh(new THREE.CylinderGeometry(.12,.09,1.18,8),pale,g,x,.52,z);leg.rotation.z=x*.04;
  }
  for(let i=0;i<3;i++)mesh(new THREE.CylinderGeometry(.025,.025,1.25,5),mane,g,-.75+i*.12,1.45,.78,.025,.025,.025);
  g.position.set(horse.x,groundY(horse.x,horse.z),horse.z);g.scale.setScalar(.86);scene.add(g);return g;
}
const mare=makeHorse();

function makePlayer(){
  const g=new THREE.Group(), coat=mat('#6f513e'),shirt=mat('#b8a58a'),hat=mat('#3a3027'),skin=mat('#b79a79');
  mesh(sphereGeo,skin,g,0,1.72,0,.24,.27,.24);
  mesh(new THREE.CylinderGeometry(.18,.22,.72,8),coat,g,0,1.16,0);
  mesh(new THREE.CylinderGeometry(.31,.31,.06,14),hat,g,0,1.99,0);
  mesh(new THREE.CylinderGeometry(.16,.18,.22,8),hat,g,0,2.12,0);
  mesh(new THREE.CylinderGeometry(.055,.065,.68,7),shirt,g,-.25,.82,0);mesh(new THREE.CylinderGeometry(.055,.065,.68,7),shirt,g,.25,.82,0);
  g.position.set(player.x,groundY(player.x,player.z)+.12,player.z);scene.add(g);return g;
}
const cowboy=makePlayer();

const ropeMat=new THREE.LineBasicMaterial({color:'#d0bc78',transparent:true,opacity:.8});
let rope=null;
function setRope(a){if(rope){scene.remove(rope);rope=null}if(!a)return;const pts=[new THREE.Vector3(player.x,1.3,player.z),new THREE.Vector3(a.g.position.x,a.g.position.y+.8,a.g.position.z)];rope=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),ropeMat);scene.add(rope)}

function nearest(filter,max=5.8){let best=null,bestD=max;for(const a of animals){if(!filter(a))continue;const d=Math.hypot(a.g.position.x-player.x,a.g.position.z-player.z);if(d<bestD){best=a;bestD=d}}return best}
function msg(text){const el=document.querySelector('#toast');el.textContent=text;el.classList.add('show');toastTimer=2.4}
function chime(freq=440){if(!sound)return;try{audioCtx??=new(window.AudioContext||window.webkitAudioContext)();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.setValueAtTime(freq,audioCtx.currentTime);g.gain.setValueAtTime(.0001,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.05,audioCtx.currentTime+.025);g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+.28);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+.3)}catch(e){}}
function updateLedger(){for(let i=0;i<50;i++){const row=document.querySelector('#sp'+i);if(row)row.classList.toggle('done',collected.has(i));const ct=document.querySelector('#ct'+i);if(ct)ct.textContent=collected.has(i)?'✦':''}document.querySelector('#souls').textContent=collected.size;document.querySelector('#ledger-count').textContent=`${collected.size} / 50`;document.querySelector('#progress').style.width=(collected.size*2)+'%';document.querySelector('#dollars').textContent=collected.size*7;const remain=50-collected.size;document.querySelector('#objective').innerHTML=remain?`${remain} keepsakes remain.<br>Find a creature, <b>haunt</b> it,<br>then <b>collect</b> its ghost hide.`:'The ledger is complete.<br>The dead tide rests <b>for now.</b>';
document.querySelector('#horse-status').textContent=player.mounted?'Riding Morrow':'Morrow, the pale mare';document.querySelector('#horse-tip').textContent=player.mounted?'Press R to dismount · ghost-rope ready':'Press R to ride · faster on shore'}
function populateLedger(){const list=document.querySelector('#species-list');if(!list)return;list.innerHTML='';names.forEach((name,i)=>{const row=document.createElement('div');row.className='species';row.id='sp'+i;row.innerHTML=`<span class="dot">${String(i+1).padStart(2,'0')}</span><span>${name}</span><span class="count" id="ct${i}"></span>`;list.append(row)});updateLedger()}
populateLedger();

function haunt(){const a=nearest(x=>!x.haunted&&!x.claimed,5.8);if(!a){msg('No unclaimed creature close enough. Follow the shore.');chime(220);return}a.haunted=true;haunted.add(a.id);a.halo.visible=true;a.orb.intensity=2.8;msg(`${a.name} caught the moonlight.`);setRope(a);chime(390);for(let i=0;i<16;i++){particles.push({pos:a.g.position.clone().add(new THREE.Vector3((randSeed(i+elapsed)*-.5)*1.2,randSeed(i+80)*.8,randSeed(i+5)*1)),vel:new THREE.Vector3((randSeed(i+20)-.5)*1.8,randSeed(i+40)*1.4,(randSeed(i+60)-.5)*1.8),life:1.1,mesh:null})}updateTarget()}
function collect(){const a=nearest(x=>x.haunted&&!x.claimed,6.2);if(!a){msg('No haunted hide nearby. Haunt a creature first.');chime(220);return}a.claimed=true;a.g.visible=false;a.halo.visible=false;a.orb.intensity=0;collected.add(a.id);if(rope){scene.remove(rope);rope=null}msg(`Keepsake collected · ${a.name} · $7`);chime(620);updateLedger();updateTarget();if(collected.size===50){document.querySelector('#ending').style.display='grid';document.querySelector('#final-stats').textContent='50 keepsakes · $350 · Morrow says she is proud.'}}
function toggleRide(){player.mounted=!player.mounted;if(player.mounted){msg('Morrow carries you into the fog.');chime(330)}else{msg('You dismount. Morrow waits patiently.');chime(280)}updateLedger();updateTarget()}

function updateTarget(){const a=nearest(x=>!x.claimed,7.5);const label=document.querySelector('#target-label');if(a){const d=Math.hypot(a.g.position.x-player.x,a.g.position.z-player.z);label.textContent=`${a.haunted?'✦ HAUNTED · COLLECT':'◌ '+a.name.toUpperCase()+' · HAUNT'} · ${Math.round(d*8)}M`;label.classList.add('show')}else label.classList.remove('show');document.querySelector('#haunt').classList.toggle('ready',!!nearest(x=>!x.haunted&&!x.claimed,5.8));document.querySelector('#skin').classList.toggle('ready',!!nearest(x=>x.haunted&&!x.claimed,6.2));}

document.querySelector('#start').addEventListener('click',()=>{started=true;document.querySelector('#intro').style.display='none';msg('The tide turns. Your first trail is south.');chime(440)});
document.querySelector('#haunt').addEventListener('click',()=>{if(started)haunt()});document.querySelector('#skin').addEventListener('click',()=>{if(started)collect()});
const rideButton=document.querySelector('#ride');rideButton.style.display='block';rideButton.addEventListener('click',()=>{if(started)toggleRide()});
document.querySelector('#sound').addEventListener('click',e=>{sound=!sound;e.currentTarget.textContent=sound?'♫':'♪';if(sound)chime(520)});
document.querySelector('#help').addEventListener('click',()=>{let m=document.getElementById('help-modal');if(m){m.remove();return}m=document.createElement('div');m.id='help-modal';m.className='modal';m.innerHTML='<div class="modal-box"><div class="seal">✳ &nbsp; THE FIELD GUIDE &nbsp; ✳</div><h2>How to work the tide</h2><p>Move with <b>WASD</b> or the touch joystick. Press <b>R</b> to mount Morrow. Get close to creatures and press <b>SPACE</b> to haunt, then <b>E</b> to collect their spectral hides.</p><button id="close-help">BACK TO THE COAST</button></div>';document.querySelector('.game').append(m);m.querySelector('button').onclick=()=>m.remove()});
document.querySelector('#again').addEventListener('click',()=>{collected.clear();haunted.clear();for(const a of animals){a.claimed=false;a.haunted=false;a.g.visible=true;a.halo.visible=false;a.orb.intensity=0}document.querySelector('#ending').style.display='none';player.x=0;player.z=shore(0)+8;player.mounted=false;updateLedger();updateTarget()});

addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys[e.code]=true;if(!started||e.repeat)return;if(e.code==='Space')haunt();if(e.code==='KeyE')collect();if(e.code==='KeyR')toggleRide()});addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>Object.keys(keys).forEach(k=>keys[k]=false));
const pad=document.querySelector('#touchpad'),stick=document.querySelector('#stick');let padPointer=null;
function moveStick(e){const r=pad.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),mag=Math.hypot(dx,dy),cap=34;let cx=dx,cy=dy;if(mag>cap){cx=cx/mag*cap;cy=cy/mag*cap}touch.x=cx/cap;touch.y=cy/cap;stick.style.transform=`translate(${cx}px,${cy}px)`}
pad.addEventListener('pointerdown',e=>{padPointer=e.pointerId;pad.setPointerCapture(e.pointerId);moveStick(e)});pad.addEventListener('pointermove',e=>{if(e.pointerId===padPointer)moveStick(e)});function releaseStick(e){if(e.pointerId===padPointer){padPointer=null;touch.x=touch.y=0;stick.style.transform=''}}pad.addEventListener('pointerup',releaseStick);pad.addEventListener('pointercancel',releaseStick);

function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.7));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}addEventListener('resize',resize);

function animate(t){const dt=Math.min(.04,(t-last)/1000||.016);last=t;elapsed+=dt;waterMat.uniforms.uTime.value=elapsed;
let mx=0,mz=0;if(keys.KeyA||keys.ArrowLeft)mx-=1;if(keys.KeyD||keys.ArrowRight)mx+=1;if(keys.KeyW||keys.ArrowUp)mz-=1;if(keys.KeyS||keys.ArrowDown)mz+=1;mx+=touch.x;mz+=touch.y;const len=Math.hypot(mx,mz);if(len>1){mx/=len;mz/=len}
if(len>.08){const speed=player.mounted?10:6;player.x=clamp(player.x+mx*speed*dt,-58,58);player.z=clamp(player.z+mz*speed*dt,-58,56);player.dir=Math.atan2(mx,mz)}
const px=player.x,pz=player.z,py=groundY(px,pz)+.12;cowboy.position.set(px,py,pz);cowboy.rotation.y=player.dir;mare.position.set(player.mounted?px:px-1.8,player.mounted?py:groundY(px-1.8,pz)+.05,player.mounted?pz:pz+.7);mare.rotation.y=player.dir;
// Animals wander in the tidal lane and wake toward the player.
for(const a of animals){if(a.claimed)continue;a.phase+=dt*a.speed;const targetX=a.g.position.x,targetZ=a.g.position.z,d=Math.hypot(targetX-px,targetZ-pz);let vx=Math.sin(a.phase*.41)*.25,vz=Math.cos(a.phase*.36)*.18;if(d<10&&!a.haunted){vx+=(px-targetX)/Math.max(d,.4)*.32;vz+=(pz-targetZ)/Math.max(d,.4)*.32}a.g.position.x=clamp(targetX+vx*dt,-58,58);a.g.position.z=clamp(targetZ+vz*dt,shore(a.g.position.x)+2.1,54);a.g.position.y=.18+Math.sin(elapsed*a.speed+a.phase)*.09;a.g.rotation.y=Math.atan2(vx,vz)+Math.PI/2;if(a.haunted){a.halo.rotation.z+=dt*.9;a.orb.intensity=2.3+.5*Math.sin(elapsed*3+a.phase)}}
if(rope){const a=nearest(x=>x.haunted&&!x.claimed,6.2)||nearest(x=>!x.haunted&&!x.claimed,5.8);if(a&&a.g.visible)setRope(a)}
// Spark particles from haunt/collect actions.
for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.life-=dt;p.vel.y-=.8*dt;p.pos.addScaledVector(p.vel,dt);if(!p.mesh){p.mesh=new THREE.Mesh(new THREE.IcosahedronGeometry(.045,0),new THREE.MeshBasicMaterial({color:'#bcefd6',transparent:true,opacity:.8}));scene.add(p.mesh)}p.mesh.position.copy(p.pos);p.mesh.material.opacity=clamp(p.life,.0,.8);if(p.life<=0){scene.remove(p.mesh);particles.splice(i,1)}}
// Shoulder camera follows smoothly while preserving the 1887 coastal vista.
const desired=new THREE.Vector3(px-Math.sin(player.dir)*14,py+11,pz+18);camera.position.lerp(desired,.06);camera.lookAt(px,py+1,pz-2);sun.position.set(px-24,34,pz-20);sun.target.position.set(px,0,pz);scene.add(sun.target);
if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)document.querySelector('#toast').classList.remove('show')}updateTarget();renderer.render(scene,camera);requestAnimationFrame(animate)}
updateTarget();requestAnimationFrame(animate);
