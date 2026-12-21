const fs = require('node:fs');
const { PNG } = require('pngjs');
// Seven 64px pixel-art cells: front, blink, talk, and four walk poses.
const C = { outline:'#49302d', shadow:'#80513b', mid:'#ae7651', fur:'#c99465', light:'#dfae78', cream:'#efd0a0', dark:'#342b2a', blush:'#d98c7b', gold:'#d99d45', shine:'#f9dc8a', leaf:'#658b4c', felt:'#164540', band:'#3e2420', brim:'#358279', glass:'#191720', glint:'#abb7cc', coat:'#bd6e34' };
function sprite(frame) {
 const p = new PNG({width:64,height:64});
 function dot(x,y,c){if(x<0||x>=64||y<0||y>=64)return; const i=(y*64+x)*4; const n=parseInt(C[c].slice(1),16);p.data[i]=n>>16;p.data[i+1]=(n>>8)&255;p.data[i+2]=n&255;p.data[i+3]=255;}
 function ellipse(cx,cy,rx,ry,c){for(let y=Math.ceil(cy-ry);y<=cy+ry;y++)for(let x=Math.ceil(cx-rx);x<=cx+rx;x++)if(((x-cx)/rx)**2+((y-cy)/ry)**2<=1)dot(x,y,c)}
 function rect(x,y,w,h,c){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)dot(xx,yy,c)}
 function oval(x,y,rx,ry,outer,inner){ellipse(x,y,rx,ry,outer);ellipse(x,y-1,rx-2,ry-2,inner)}
 function fedora(x,y) {
  ellipse(x,y,21,4,'dark'); ellipse(x,y-1,19,2,'brim');
  rect(x-14,y-10,28,10,'dark'); rect(x-12,y-12,24,12,'dark');
  rect(x-11,y-10,22,8,'felt'); rect(x-13,y-7,26,5,'felt');
  rect(x-9,y-10,10,2,'brim'); rect(x-13,y-5,26,4,'band');
  rect(x-3,y-5,6,4,'gold');rect(x-2,y-4,4,2,'band');
  ellipse(x+10,y-5,5,5,'outline');ellipse(x+10,y-5,4,4,'gold');rect(x+8,y-7,2,2,'shine');
  ellipse(x+13,y-10,3,1,'leaf');
 }
 const walking = frame >= 3;
 const step = walking ? frame - 3 : 0;
 const bob = walking ? [0,2,0,2][step] : 0;
 const shift = walking ? 3 : 0;
 const stride = walking ? [-3,0,3,0][step] : 0;
 for (const [x,dir] of [[18,1],[36,-1]]) {
  const fx = x + stride * dir;
  const fy = 57 - (stride * dir < 0 ? 3 : 0);
  oval(fx + 5, fy, 7, 4, 'outline','gold');
  rect(fx+4,fy,1,2,'shadow');rect(fx+7,fy,1,2,'shadow');
 }
 oval(32,42+bob,19,16,'outline','coat');
 ellipse(32,45+bob,11,10,'mid');
 for (const dir of [-1,1]) {
   const w = 32 + dir * (walking && step%2 ? 19 : 16);
   oval(w,44+bob,7,9,'outline','shadow');
   rect(w-3,42+bob,6,2,'fur');
 }
 rect(16,49+bob,32,3,'band');rect(28+shift,48+bob,8,5,'gold');
 rect(31+shift,49+bob,2,3,'band');
 const y=30+bob;
 for (const dir of [-1,1]) {
  const ear=32+dir*20;
  for(let i=0;i<14;i++) rect(ear-i,12+bob+i,i*2+1,1,'outline');
 }
 oval(32,y,24,16,'outline','shadow');
 for(const dir of [-1,1]) {
   const x=32+shift+dir*10;
   ellipse(x,y+1,11,11,'cream');
   ellipse(x,y+6,5,2,'blush');
   ellipse(x,y-1,9,9,'glass');
   ellipse(x,y-1,7,7,'cream');
   if(frame===1){rect(x-4,y,9,2,'dark');rect(x-3,y-1,7,1,'dark')}
   else {
    ellipse(x+shift/3,y-1,6,6,'mid');ellipse(x+shift/3,y-2,5,5,'dark');
    rect(x-3+shift/3,y-5,3,3,'shine');dot(x+2,y+1,'cream');
   }
 }
 rect(29+shift,y-1,7,2,'glass');
 for(let i=0;i<(frame===2?8:6);i++){
  const r=Math.max(0,4-Math.floor(i*0.8));
  rect(32+shift-r,y+2+i,r*2+1,1,i>4?'shadow':'gold');
 }
 rect(30+shift,y+3,4,1,'shine');
 fedora(32+shift,18+bob);
 return p;
}
const sheet=new PNG({width:448,height:64});for(let i=0;i<7;i++) PNG.bitblt(sprite(i),sheet,0,0,64,64,i*64,0);
fs.writeFileSync('assets/pocket/pip.png',PNG.sync.write(sheet));

async function launcherIcons() {
  const { generateImageAsync } = require('@expo/image-utils');
  const { source } = await generateImageAsync({ projectRoot: process.cwd() }, {
    src: 'assets/pocket/pip-logo.png', width: 448, height: 448,
    resizeMode: 'contain', backgroundColor: 'transparent',
  });
  const portrait = PNG.sync.read(source);
  // Keep the same visible portrait in a legacy circle and the 66dp center of a 108dp adaptive icon.
  for (const [name, side] of [['pip-legacy', 512], ['pip-icon', 838]]) {
    const logo = new PNG({ width: side, height: side });
    const inset = (side - portrait.width) / 2;
    PNG.bitblt(portrait, logo, 0, 0, portrait.width, portrait.height, inset, inset);
    fs.writeFileSync('assets/pocket/' + name + '.png', PNG.sync.write(logo));
  }
}
launcherIcons().catch(error => { console.error(error); process.exitCode = 1; });
