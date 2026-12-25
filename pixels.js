'use strict';
// Hand-drawn tile patterns, kept local so the UI needs no external font or icon requests.
const ink = {X:'#482b25',B:'#80472c',W:'#fff9dd',Y:'#ffcf45',O:'#ef892e',R:'#bf4820',H:'#ffd2a2',G:'#63854c',L:'#bed872',D:'#366552',T:'#b4dcdd',V:'#5074aa',P:'#e98977',F:'#ffd3c7',S:'#bc8261',A:'#539493'};
const tiles = {
 // Expense icons use the same 16-pixel grid in the picker and ledger.
 health:[
  '..........XXXX..',
  '...Y.....XPPPPX.',
  '..YWY...XPWWPPRX',
  '...Y...XPWWPPPRX',
  '......XPPPPPPRRX',
  '.....XXPPPPPRRRX',
  '....XWWXPPPRRRX.',
  '...XWWWWXPRRRX..',
  '..XWWWWWWXRRX...',
  '.XWWWWWWTTXX....',
  'XWWWWWWTTTX.....',
  'XWWWWWTTTX...O..',
  'XWWWWTTTX...OYO.',
  'XTWWTTTX.....O..',
  '.XTTTTX.........',
  '..XXXX..........'],
 other:[
  '.......XX.XXXX..',
  '......XBXXLLGX..',
  '......XBXLGGX...',
  '...XXXXBXXXX....',
  '..XSSBBBBBSSXX..',
  '.XSHSBSBSBSBSBX.',
  '.XBSBSBSBSBSBBX.',
  '.XXXXXXXXXXXXXX.',
  '.XHYYYYYYYYYORX.',
  '.XYOOOOOOOOOORX.',
  '.XOXXOOXXOOXXRX.',
  '.XOXXOOXXOOXXRX.',
  '..XOOOOOOOORRX..',
  '...XROOOOORRX...',
  '....XXRRRRXX....',
  '......XXXX......'],
 clerkship:[
  '...XXXX..XXXX...',
  '..XTTTX..XTTTX..',
  '.XTWTATXXTATTTX.',
  '.XTTTATXXTATATX.',
  'XTTTTTATTATTTTTX',
  'XTTATTTAATTTATTX',
  'XTTXTTTTTTTTXATX',
  'XAAXTTTTTWWTXAAX',
  'XXXXTTTTTRRTXXXX',
  '...XTTTTTWWAX...',
  '...XTTTTTAAAX...',
  '...XTATTTTTAX...',
  '...XTATTTTTAX...',
  '...XAAAAAAADX...',
  '...XXXXXXXXXX...'],
 bills:[
  '..XXXXXXXXXXXX..',
  '..XWWWWWWWWWHX..',
  '..XWPPPPPPPPHX..',
  '..XWHHHHHHHHHX..',
  '..XWWWWWOBWWHX..',
  '..XWWWWOYBWWHX..',
  '..XWWWOYOWWWHX..',
  '..XWWOYYYYOBHX..',
  '..XWWBBBYOBWHX..',
  '..XWWWWOYBWWHX..',
  '..XWWWWOBWWWHX..',
  '..XWWWWWWWWWHX..',
  '..XWSSWSSSSWHX..',
  '..XHHHHHHHHHHX..',
  '..XXHXXHHXXHXX..',
  '....X..XX..X....'],
 leisure:[
  '........XXX.....',
  '.......XX.......',
  '.......X........',
  '...XXXXXXXXXX...',
  '..XWWWWWWWWWWX..',
  '.XTTXTTTTTTTTTX.',
  '.XTTXTTTTTYYTTX.',
  'XTXXXXXTTTYOTTTX',
  'XTTTXTTTTTTTPRTX',
  'XTTTXTTTTTTTRRTX',
  'XTTTTTVVVVTTTTTX',
  'XTTTVXXXXXXVTTTX',
  'XVVVX......XVVVX',
  '.XXX........XXX.'],
 fees:[
  '.....XXXXXX.....',
  '...XXYYYYYOXX...',
  '..XYWWYYYYYYOX..',
  '.XYWWYYYYYYYYOX.',
  '.XWYYXXYYYXXYOX.',
  'XYYYXYYXYXXYYYOX',
  'XYYYYXXYXXYYYYOX',
  'XYYYYYYXXYYYYYOX',
  'XYYYYYXXYXXYYYOX',
  'XYYYYXXYXYYXYYOX',
  '.XYYXXYYYXXYYOX.',
  '.XOYYYYYYYYYYOX.',
  '..XOOYYYYYYOOX..',
  '...XXOOOOOOXX...',
  '.....XXXXXX.....'],
 shopping:[
  '......XXXX......',
  '.....XHHHHX.....',
  '....XHXXXXHX....',
  '....XHX..XHX....',
  '..XXXXXXXXXXXX..',
  '..XHWHHHHHHHOX..',
  '..XHHBHHHHBHOX..',
  '..XHHHHHHHHHOX..',
  '.XHHHRRHHRRHHOX.',
  '.XHHPRRRRRRPHOX.',
  '.XHHHRRRRRRHHOX.',
  '.XHHHHRRRRHHHOX.',
  '.XHHHHHRRHHHHOX.',
  '.XHHHHHHHHHHHOX.',
  '.XOOOOOOOOOOOOX.',
  '..XXXXXXXXXXXX..'],
 food:['.......B..B....','......S..S.....','.......S..S....','.....XXXXXX....','...XXWWWWWXX...','..XWWWWHHWWWX..','.XWHWWWWWWWWWX.','XXXXXXXXXXXXXXX','XTTTWWTTWWTTTVX','.XVTTTTTTTTTVX.','.XVVTTTTTTTVVX.','..XVVVVVVVVVX..','...XXXXXXXXX...','....XSSSSSX....','....XXXXXXX....'],
 metro:['.XXXXXXXXXXXXX.','XVTTTTTTTTTTVVX','XTVVVVVVVVVVVVX','XXXXXXXXXXXXXXX','XBBBBBBBBBBBBBX','XVVVVVVVVVVVVVX','XVYYYVVVVVVVVVX','XVYYYVVVVWWWWVX','XVVVVVVVVVVVVVX','.XXXXXXXXXXXXX.'],
 shopee:['.....XXXXX.....','....XWWWWWX....','....XWXXXWX....','....XWX.XWX....','..XXXXXXXXXXX..','.XOOYOOOOOYOOX.','.XYOOOOOOOOORX.','.XYOWWWOWWWORX.','.XOOOWWWWWOORX.','XROOOOWWWOOOORX','XROOOOOWOOOOORX','XROOOOOOOOOOORX','XRRRRRRRRRRRRRX','.XXXXXXXXXXXXX.'],
 car:['....XXXXXXX....','...XOOOOOOOX...','..XOYYYYYYYOOX.','..XXTTTXTTTXX..','..XTTTTXTTTXX..','.XXXXXXXXXXXXX.','XYYYYYYYYYYYYYX','XWWYXXXXXXXYWWX','XOOOXXXXXXXOOOX','XBBBBBBBBBBBBBX','.XXXXXXXXXXXXX.','..XXX.....XXX..'],
 swap:['.........X.....','.........XX....','..XXXXXXXXGX...','.XLLLLLLLLGGX..','..XXXXXXXXGX...','.........XX....','.........X.....','.....X.........','....XX.........','...XOXXXXXXXX..','..XOYYYYYYYYYX.','...XOXXXXXXXX..','....XX.........','.....X.........'],

 leaf:[
 '.......X.......','......XOX......','......XYX......','..X..XOYOX..X..','..XRXOOYOXRX...','..XROORYOOOX...', 'X..XORRYOOX..X.',
 'XRXROORYOOXROX.','.XROORRYROROX..','..XRORYYROOX...','...XRRBYRRX....','..XRRRBYRRRX...','..XXXXBX.XXX...','.....XB........','....XX.........'],
 home:['.......XX.......','......XOOX..XX..','.....XOYYOX.RX..','....XOYOOYOXRX..','...XOYOOROYOXX..','..XOYOORROOYOX..','.XOYOORRRROOYOX.','XOOORRRRRRRROOOX','XXXXXXBBBBXXXXXX','..XHHHHHHHHHHX..','..XWTTWXXXWYYX..','..XWVVWXBSWOOX..','..XHHHHXSSWHHX..','..XWWWWXBWWWWX..','..XHHHHXBSHHHX..','.XXXXXXXXXXXXXX.'],
 book:['..XXXXXXXXXXX..','.XHHHHHHHHHHX..','XBBBBBBBBBBXXX.','XSXWWWWWWWWWWX.','XSXHWWWWWWWWWX.','XBXHWSSSSSSWWX.','XSXHWWWWWWWWWX.','XSXHWSSSSSWWWX.','XBXHWWWWWWWWWX.','XSXHWSSSSSSWWX.','XSXHWWWWWWWWWX.','XBXHHHHHHHHHHX.','XSSSSSSSSSSSSX.','.XXXXXXXXXXXX..','.........XPRX..','.........X..X..'],
 pouch:['.....XXXXXX....','....XOYOOYRX...','....XROYORRX...','.....XRRRRX....','....XBBBBBBX...','...XOYYYYYOX...','..XOYYOWOYOOX..','.XOYYOWWWOYOOX.','.XOYOWWOOWYOORX','XRYOOWWWWOYOORX','XROYOOWOWOYOORX','XROOYOOWOYYORRX','.XRROYYYYOORRX.','..XRRRRRRRRRX..','...XXXXXXXXX...'],
 calendar:['...XX.....XX...','..XWWX...XWWX..','.XXSSXXXXXSSXX.','XRXXXXRRRXXXXRX','XPOOORRRRRRRRRX','XXXXXXXXXXXXXXX','XWWWWWWWWWWWHHX','XWWBBWWBBWWBBHX','XWWBBWWBBWWBBHX','XWWWWWWWWWWWHHX','XWWBBWWBBWWRRHX','XWWBBWWBBWWRRHX','XWHHHHHHHHHHHHX','.XXXXXXXXXXXXX.'],
 cash:['..XXXXXXXXXXXXX.','.XWWWWWWWWWWWGX.','XXXXXXXXXXXXXXXX','XLLLGLLLLGGGGGLX','XLGGGGXXXGGGGGLX','XLGGGXYYOXGGGGLX','XGWDGXYOOXGDWGGX','XLGGGXYOOXGGGGLX','XLGGGGXXXGGGGGLX','XLLLLLLLLLLLLLLX','XXXXXXXXXXXXXXXX','.XGGGGGGGGGGGGX.','.XXXXXXXXXXXXXX.'],
 gcash:['...XXXXXXXXX...','..XVTTTTTTTVX..','..XVVXXXXXVVX..','..XVTTTTTTTVX..','..XVTTWWWTTTXX.','..XVTWWTTWTTXX.','..XVTWTTTTTVX..','..XVTWTWWWTVX..','..XVTWWTTWTVX..','..XVTTWWWTTVX..','..XVTTTTTTTVX..','..XVVVVVVVVVX..','..XVVVWWWVVVX..','..XVVVVVVVVVX..','...XXXXXXXXX...'],
 bpi:['.......XX.......','.....XXRRXX.....','...XXROYYORXX...','.XXROOYYYYOORXX.','XRRRRRRRRRRRRRRX','XXXXXXXXXXXXXXXX','.XHHXWHHXWHHHX..','.XWWXWWWXWHWWX..','.XWHXWWHXWHWHX..','.XWHXWWHXWHWHX..','.XWHXWWHXWHWHX..','.XHHXHHHXHHHHX..','XXXXXXXXXXXXXXXX','XHWWWWWWWWWWWWHX','XXXXXXXXXXXXXXXX'],
 pencil:['..........XXX..','.........XPPPX.','........XPPPPPX','.......XWXRRPX.','......XYWWXRX..','.....XYYOWXX...','....XYYOORX....','...XYYOORX.....','..XYYOORX......','.XYYOORX.......','.XHOOXX........','.XWHXX.........','XBBX...........','XXX............'],
 coffee:['....S...S......','...S...S.......','....S...S......','..XXXXXXXXXX...','.XWWWHHHHHHHX..','.XXXXXXXXXXXX..','..XWWWWWWWHX...','..XHHHHHHHHX...','..XSSSSSSSBX...','..XSBXXBSSBX...','..XSSBBSSSBX...','..XBBBBBBBBX...','...XWWWWWHX....','...XHHHHHHX....','...XXXXXXXX....'],
 coin:['....XXXXXX....','..XXYYYYYYXX..','.XYWWYYYYYYOX.','.XYWYYOOYYYOX.','XYYWYOYYOYYOOX','XYYYOOYYOYYOOX','XYYYOOYYOYYOOX','XYYYOOYYOYYOOX','XYYYOOYYOYYOOX','XYYYYOYYOYYOOX','.XYYYYOOYYOOX.','.XOYYYYYYOOOX.','..XXOOOOOOXX..','....XXXXXX....'],
};
function sprite(key){
 const rows=tiles[key],w=Math.max(...rows.map(r=>r.length)),paths={};
 rows.forEach((row,y)=>[...row].forEach((ch,x)=>{
   if(ink[ch])paths[ch]=(paths[ch]||'')+`M${x} ${y}h1v1h-1Z`;
 }));
 return `<svg class="sprite" aria-hidden="true" viewBox="0 0 ${w} ${rows.length}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">${Object.entries(paths).map(([k,p])=>`<path fill="${ink[k]}" d="${p}"/>`).join('')}</svg>`;
}
// Each number is drawn on a 6 by 8 grid. The accessible label retains the formatted amount.
const glyphs={
 '0':[30,51,51,51,51,51,51,30],'1':[12,28,60,12,12,12,12,63],
 '2':[30,51,3,6,12,24,48,63],'3':[62,3,3,30,3,3,51,30],
 '4':[6,14,30,54,54,63,6,6],'5':[63,48,48,62,3,3,51,30],
 '6':[14,24,48,62,51,51,51,30],'7':[63,3,6,12,12,24,24,24],
 '8':[30,51,51,30,51,51,51,30],'9':[30,51,51,51,31,3,6,28],
 '₱':[62,51,127,51,127,62,48,48],',':[0,0,0,0,0,0,3,3,2,4],'.':[0,0,0,0,0,0,3,3],
 '−':[0,0,0,31,31,0,0,0],'•':[0,0,6,15,15,6,0,0],
 'I':[63,63,12,12,12,12,63,63],'p':[0,0,62,51,51,51,62,48,48],
 'o':[0,0,30,51,51,51,51,30],'n':[0,0,62,51,51,51,51,51]
};
function pixelText(label){
 let x=0,path='';
 for(const ch of label){
   const data=glyphs[ch],w=Math.max(...data).toString(2).length;
   data.forEach((row,y)=>{for(let col=0;col<w;col++)if(row&(1<<(w-col-1)))path+=`M${x+col} ${y}h1v1h-1Z`});
   x+=w+1;
 }
 return `<svg class="digits" role="img" aria-label="${label}" viewBox="0 0 ${x-1} 10" width="${(x-1)*4}" height="40" fill="currentColor" shape-rendering="crispEdges"><path d="${path}"/></svg>`;
}
