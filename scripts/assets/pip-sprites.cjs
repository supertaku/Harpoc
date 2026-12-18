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
 function lens(x,y){
  ellipse(x,y,7,5,'glass');rect(x-7,y-5,15,5,'glass');
  rect(x-4,y-3,3,2,'glint');rect(x-5,y-1,2,2,'glint');
 }
 if(frame<3){
  // Pear-shaped body, tiny rounded ears and broad, square muzzle.
  oval(32,46,20,16,'outline','mid');ellipse(32,43,17,13,'fur');
  oval(20,18,6,7,'outline','shadow');ellipse(20,17,3,4,'mid');
  oval(44,18,6,7,'outline','shadow');ellipse(44,17,3,4,'mid');
  oval(32,29,21,17,'outline','fur');ellipse(29,24,16,10,'light');
  ellipse(19,33,3,2,'blush');ellipse(45,33,3,2,'blush');
  if(frame===1){rect(20,27,5,2,'dark');rect(39,27,5,2,'dark')}
  else {rect(21,25,4,5,'dark');rect(39,25,4,5,'dark');dot(22,25,'cream');dot(40,25,'cream')}
  oval(32,35,11,7,'outline','light');ellipse(32,36,8,5,'cream');
  rect(27,33,3,2,'dark');rect(34,33,3,2,'dark');
  if(frame===2){ellipse(32,39,3,3,'dark');rect(31,40,3,1,'blush')}else {rect(31,37,2,2,'shadow');rect(29,39,6,1,'shadow')}
  // Paws hold a tiny locked keepsake.
  rect(23,46,18,13,'outline');rect(25,47,14,10,'gold');rect(27,48,10,2,'shine');
  ellipse(32,51,2,2,'dark');rect(31,52,2,3,'dark');
  oval(21,49,5,6,'outline','fur');oval(43,49,5,6,'outline','fur');
  rect(17,58,10,3,'outline');rect(37,58,10,3,'outline');
  fedora(32,18);rect(13,23,38,3,'glass');lens(22,27);lens(42,27);
  if(frame===1){rect(22,24,4,1,'cream');rect(42,24,4,1,'cream')}
  rect(25,47,14,10,'felt');rect(26,47,12,2,'brim');rect(25,51,14,2,'gold');
  ellipse(32,52,4,4,'gold');ellipse(32,51,1,1,'glass');rect(31,52,2,2,'glass');
 } else {
  const beat=frame-3, bob=beat%2, stride=[-3,0,3,0][beat];
  for(const [x,s] of [[18,1],[26,-1],[40,-1],[47,1]]){let xx=x+stride*s;rect(xx,49+bob,7,10,'outline');rect(xx+1,49+bob,5,7,'shadow');rect(xx-1,57+bob,8,3,'outline')}
  oval(31,39+bob,23,15,'outline','mid');ellipse(28,35+bob,19,10,'fur');ellipse(21,32+bob,9,4,'light');
  oval(43,23+bob,5,6,'outline','shadow');ellipse(43,22+bob,2,3,'mid');
  oval(47,32+bob,13,12,'outline','fur');ellipse(46,27+bob,9,6,'light');
  oval(54,37+bob,8,6,'outline','light');ellipse(55,37+bob,5,3,'cream');rect(57,35+bob,3,2,'dark');
  rect(49,29+bob,4,5,'dark');dot(50,29+bob,'cream');ellipse(49,36+bob,2,2,'blush');
  oval(23,38+bob,14,14,'outline','coat');rect(11,42+bob,24,3,'band');
  rect(22,42+bob,5,3,'gold');rect(15,30+bob,12,2,'shine');
  fedora(41,21+bob);rect(37,26+bob,22,3,'glass');lens(52,30+bob);
 }
 return p;
}
const sheet=new PNG({width:448,height:64});for(let i=0;i<7;i++) PNG.bitblt(sprite(i),sheet,0,0,64,64,i*64,0);
fs.writeFileSync('assets/pocket/pip.png',PNG.sync.write(sheet));
// Keep the portrait inside the Android launcher mask. Expo scales the foreground for each density.
const portrait = PNG.sync.read(fs.readFileSync('assets/pocket/pip-secret.png'));
const side = Math.ceil(Math.max(portrait.width, portrait.height) * 1.56);
const logo = new PNG({width: side, height: side});
PNG.bitblt(portrait, logo, 0, 0, portrait.width, portrait.height,
  Math.round((side - portrait.width) / 2), Math.round((side - portrait.height) / 2));
fs.writeFileSync('assets/pocket/pip-icon.png',PNG.sync.write(logo));
