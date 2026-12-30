// BukaBoss sticker icons. Drawn on a shared 48-unit grid with rounded cocoa outlines.
const sprites = (() => {
  const ink='#563429',paper='#fff9e8',gold='#ffd351',orange='#ff9e36',teal='#5ed1b1',pink='#ff8f83',blue='#7bc4ee';
  const frame=body=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" fill="none" stroke="${ink}" stroke-width="2.45" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${body}</svg>`;
  const path=(d,fill='none',stroke=ink,w=2.45)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
  const patch=(d,fill)=>path(d,fill,'none');
  const line=(d,c=ink,w=2.35)=>path(d,'none',c,w);
  const oval=(x,y,rx,ry,c,stroke='none',w=2.45)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" stroke="${stroke}" stroke-width="${w}"/>`;
  const dot=(x,y,r,c,edge='none')=>oval(x,y,r,r,c,edge);
  const box=(x,y,w,h,r,c,edge=ink)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${edge}"/>`;
  const group=(t,body)=>`<g transform="${t}">${body}</g>`;
  const smile=(x=24,y=26)=>group(`translate(${x} ${y})`,oval(-7,1,2.7,1.6,'#ff9785')+oval(7,1,2.7,1.6,'#ff9785')+oval(-5,-1,1.25,2,ink)+oval(5,-1,1.25,2,ink)+line('M-2 1q2 3 4 0',ink,1.6));
  const sparkle=patch('M24 14Q25 23 34 24Q25 25 24 34Q23 25 14 24Q23 23 24 14',paper);
  const catShape='M6 20Q3 10 7 5Q10 2 18 10Q24 8 30 10Q39 1 42 6Q45 11 42 21C51 40 30 42 24 42C9 42-2 35 6 20Z';
  const eye=x=>oval(x,25,2.55,3.45,'#452923')+dot(x-.7,23.7,.86,'white');
  const cat=path('M13 37Q24 43 35 37L33 42Q24 46 15 42Z',teal)+path(catShape,'#fff2d2')+
    patch('M6 19Q4 11 7 5Q10 3 18 10Q12 11 6 19M30 10Q39 2 42 6Q44 10 42 19Q38 11 30 10M17 11Q17 20 21 15L22 11Q23 21 26 16L27 11Q30 18 31 11Q24 8 17 11',orange)+
    patch('M8 15L9 8L14 12ZM35 12L40 8L40 16Z',pink)+line(catShape)+
    oval(10.5,30,4,2.6,'#ffa187')+oval(37.5,30,4,2.6,'#ffa187')+'<g class="cat-eyes">'+eye(15)+eye(33)+'</g>'+
    path('M20 29Q22 30 24 28Q26 30 28 29Q25 39 20 29Z','#ff8b85',ink,1.7)+dot(24,27,1.45,'#c55d49')+
    line('M7 27l-5-1M7 31l-5 1M41 27l5-1M41 31l5 1',ink,1.7)+dot(24,42,4.4,gold,ink)+dot(24,43,1.3,ink);
  const paw=oval(24,27,6,4.5,paper)+dot(17.5,21.5,2.35,paper)+dot(24,18.6,2.45,paper)+dot(30.5,21.5,2.35,paper);
  const coin=dot(24,24,20.5,orange,ink)+dot(23,22,17.5,gold)+dot(23.5,23,13.7,'#ffbe28','#e28a19')+
    path('M23 11L26.9 18.5L35 20L29 26L30 34L23 30L16 34L17 26L11 20L19 18.5Z','#fff59c','#e6891e',1.4)+line('M9 18Q11 11 18 9',paper,3);
  const money=box(4,20,26,22,6,orange)+line('M5 28Q15 34 29 28M5 35Q15 41 29 35')+
    oval(17,19.5,13,6,gold,ink)+oval(17,19,7,2.6,'#ffab25')+group('translate(13 14) scale(.72)',coin)+group('translate(13 -14)',path('M24 16Q24 23 31 24Q24 24 24 31Q24 24 17 24Q24 23 24 16Z',gold,ink,2));
  const a={
    cat,coin,coins:money,
    tea:path('M29 18L34 3H44',pink,ink,4)+path('M8 11H38L35 39Q34 44 24 44H20Q11 44 11 39Z','#faa14a')+
      path('M9 13H37L36 21Q30 18 25 22T10 22Z',paper,'none')+oval(23,12,15,4,'#ffd88c',ink)+
      line('M15 22L17 36',paper,3)+group('translate(7 8) scale(.77)',smile(24,27)),
    lime:path('M9 14H39L35 39Q34 44 24 44H20Q12 44 12 39Z','#72dfbb')+
      oval(24,14,15,4,'#fffeda',ink)+line('M21 15L16 3H7','#654034',4)+
      dot(35,12,9,'#9ede58',ink)+dot(35,12,6,'#eff78a')+line('M30 12H40M35 7V17',paper,2)+
      group('translate(6 9) scale(.77)',smile(24,26)),
    parcel:path('M4 13L24 4L44 13V36L24 45L4 36Z','#ee9c59')+path('M4 13L24 4L44 13L24 22Z','#ffda8f')+
      path('M4 13L24 22V45L4 36Z','#ffbd6c')+path('M13 9L20 6L39 15V25L32 28V18Z',paper,ink,1.7)+
      line('M9 27L18 31M9 32L14 34','#894131',2.5),
    trophy:path('M14 9H4Q2 23 16 25M34 9H44Q46 23 32 25',orange)+box(21,26,6,12,2,gold)+box(12,36,24,7,2,orange)+path('M10 5H38Q38 30 24 30T10 5Z',gold)+line('M15 10L16 14',paper,3)+smile(24,19)+line('M19 39.5H29',paper,2),
    case:box(15,6,18,14,4,orange)+box(4,13,40,29,6,'#de7c37')+box(4,12,40,18,5,'#ffb957')+box(19,25,10,10,2,gold)+line('M10 17H25',paper),
    moon:path('M19 5A19 19 0 1 0 43 29Q17 34 19 5Z',gold)+line('M9 26q3 4 6 0 M19 31q3 4 6 0')+path('M34 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z',paper),
    sun:Array.from({length:8},(_,i)=>group('rotate('+i*45+' 24 24)',line('M24 2V6',ink,3.6))).join('')+dot(24,24,13.5,gold,ink)+smile(24,24),
    star:path('M21 5Q24 0 27 5L32 15L43 17Q49 18 44 23L36 30L38 41Q39 46 33 44L24 39L14 44Q9 46 10 40L12 30L4 23Q0 18 5 17L16 15Z',gold)+patch('M12 39L24 33L36 39L35 42L24 37L12 43',orange)+smile(24,25)+line('M8 21L15 20',paper,3),
    coffee:oval(23,39,19,5,'#fcd188',ink)+path('M32 18C49 10 50 34 32 32V27C43 30 43 18 32 23Z',paper)+
      path('M6 17Q5 40 21 40Q37 40 36 17Z','#ef7463')+oval(21,17,15,5,paper,ink)+oval(21,18,12,3.1,'#9a5435')+group('translate(2 12) scale(.78)',paw)+line('M16 9C20 6 13 5 17 2M25 9C29 6 22 5 26 2','#9b6545'),
    keyboard:group('rotate(-10 24 24)',path('M8 11H40L46 33Q46 39 41 39H7Q2 39 2 34Z','#82a9e2')+path('M8 10H40L45 31Q46 34 41 34H7Q2 34 3 31Z','#d5efff')+line('M12 16h2m5 0h2m5 0h2m5 0h2M10 23h2m6 0h2m6 0h2m6 0h2M16 29h14','#4d536e',3.1)+line('M35 29h3','#fa8777',3.5)),
    chair:path('M14 30Q4 4 16 4H32Q44 4 34 30Z','#bd9de9')+line('M14 9Q22 6 30 9','#ffe6fd',3)+line('M24 32V40M11 44L24 40L37 44M24 40V45',ink,3.6)+box(10,25,28,9,4.5,'#dbbbff')+line('M8 28V20H5M40 28V20H43',ink,3.6)+smile(24,17),
    pc:path('M20 28H28L30 38H18Z','#9bcec4')+box(3,5,42,30,6,paper)+box(8,10,32,19,4,'#72dbbf')+line('M12 14h5',paper,2.7)+smile(24,20)+box(11,38,26,5,2.5,teal),
    bolt:path('M26 3H37L28 19H40Q43 19 40 22L17 45Q13 48 15 42L20 28H8Q5 28 7 25L19 5Q20 3 26 3Z',gold)+patch('M12 25L22 7H28L16 25Z',paper)+patch('M18 41L25 25L38 21Z',orange),
    flag:line('M9 4V44',ink,4)+path('M9 9Q19 3 26 8Q33 13 43 8V29Q34 34 26 29Q17 24 9 30Z','#f87e70')+dot(9,5,3,gold,ink)+group('translate(11 1) scale(.65)',sparkle),
    log:group('rotate(-7 24 24)',box(7,6,34,39,5,'#efa565')+box(11,10,26,31,2,paper,'none')+box(16,3,16,10,4,gold)+line('M16 21H31M16 28H31M16 35H24')),
    hand:path('M13 35L6 25Q3 18 9 18L16 23V9C16 3 24 3 24 9V19Q29 15 32 20Q37 18 39 23Q45 21 43 32L38 41H18Z','white')+box(15,37,24,8,3,teal)+line('M5 12L9 13M8 4L11 7M30 7L34 4','#ad601d',2.9),
    book:path('M3 8Q14 4 24 11Q34 4 45 8V39Q35 35 24 42Q13 35 3 39Z',paper)+line('M24 11V42M8 16H17M8 23H17M8 30H14')+path('M31 8V24L35 20L39 23V7Z',pink),
    phone:box(11,3,26,42,6,'#80aeeb')+box(14,8,20,28,3,'#def5ff','none')+dot(24,40,2,ink)+smile(24,22),
    rocket:path('M15 24Q5 23 4 36L18 34M25 35L27 45Q39 43 36 30Z',pink)+path('M11 26Q21 4 44 4Q45 29 22 37Z',paper)+path('M29 8Q36 4 44 4L41 19Z',pink)+dot(28,20,5.5,blue,ink)+path('M11 32Q4 35 4 44Q14 43 16 37Z',gold),
    save:box(6,5,36,38,5,'#a3b9df')+box(13,6,22,13,1,paper)+box(13,26,22,17,2,paper)+line('M19 32H29M19 37H29M29 10V15'),
    building:box(5,16,16,28,2,'#ffb967')+box(18,5,24,39,3,blue)+path('M26 44V36H34V44Z',paper)+line('M24 12H27M33 12H36M24 19H27M33 19H36M24 26H27M33 26H36M11 22H13M11 29H13',paper,3)
  };
  const styles=[
    ['admin','#ffc48e','#995435','#be90ec'],['marketing','#ffca92','#177b74','#64cdb0'],
    ['developer','#d79667','#413447','#7ca8ed'],['manager','#f0af79','#6d3c35','#f5866a'],
    ['cfo','#ffcc9c','#656482','#a286e4'],['ceo','#e8a16c','#332d3c','#304775'],['hr','#d99369','#593644','#63c7a6']
  ];
  for(const [id,skin,hair,shirt] of styles){
    const scarf=id==='marketing',bun=id==='hr',specs=id==='developer'||id==='cfo';
    const outline=scarf?'M4 35Q1 5 24 4Q44 4 44 35L37 41H11Z':'M5 33Q0 9 16 6Q19 3 27 4Q47 6 43 33Q37 41 24 40Q11 42 5 33Z';
    let person=(bun?dot(34,8,7,hair,ink):'')+path(outline,hair)+path('M8 45Q9 33 24 33Q39 33 40 45Z',shirt)+path('M17 35L24 44L31 35Z',paper)+oval(24,24,16.4,14.4,skin,ink);
    const fringe={
      admin:'M7 22Q5 6 24 6Q41 6 41 21Q33 19 30 14Q23 20 15 20L17 16Q13 21 7 22',
      marketing:'M7 23Q5 5 24 5Q43 6 41 25L36 20Q25 13 19 15Q12 17 7 23',
      developer:'M7 22Q1 16 7 12Q5 5 14 7Q18 0 24 6Q33 0 37 9Q45 8 42 19L36 18Q30 14 28 18Q21 19 17 15Q13 19 7 22',
      manager:'M6 23Q3 9 14 6Q22 1 30 6L36 4L34 9Q44 10 41 23Q32 20 29 14Q21 21 13 20L16 16Q11 21 6 23',
      cfo:'M6 23Q4 5 24 5Q42 6 42 24L37 19Q28 18 22 12L19 17H11Z',
      ceo:'M6 21L3 15L9 14L6 9L16 8L19 2L23 6L37 4L35 9Q44 9 41 23L34 18L30 13L17 19L18 14Z',
      hr:'M7 21Q4 6 23 6Q41 6 41 23L34 18L29 12Q22 20 12 19L15 16Z'
    };
    person+=path(fringe[id],hair,ink,1.9)+line('M12 11L16 9','#ffffff63',2.7)+oval(13,29,3.3,2.2,'#f88b73')+oval(35,29,3.3,2.2,'#f88b73');
    for (const x of [17,31])person+=oval(x,25,2.15,3,ink)+dot(x-.6,24,.79,'white');
    if(specs)person+=oval(16.5,25,6,5.5,'none',ink,1.7)+oval(31.5,25,6,5.5,'none',ink,1.7)+line('M23 25H25',ink,1.5);
    if(scarf||bun)person+=dot(39,16,3.9,pink,ink)+dot(39,16,1.75,gold);
    a[id]=person+line('M21 30Q24 34 27 30',ink,1.8);
  }
  // Kopi's delivery scooter. Wheels, tail, scarf and rider move independently.
  const tyre=dot(0,0,11,'#493838',ink)+dot(0,0,7.3,'#ffdfac')+
    '<g class="spokes">'+line('M-6 0H6M0-6V6','#965e42',2)+dot(0,0,2.6,ink)+'</g>';
  const courier=oval(57,83,45,4,'#4b26285c')+
    group('translate(32 71)',tyre)+group('translate(84 71)',tyre)+
    '<g class="suspension">'+
    '<g class="tail">'+path('M42 51C24 56 30 31 12 36C2 39 6 53 15 47C19 44 26 66 42 60Z',orange)+
    line('M19 38L17 43M27 45L23 48','#ffce79',3)+'</g>'+
    box(12,40,28,22,4,gold)+line('M13 43L26 53L39 43')+dot(26,53,3,pink,ink)+
    path('M19 65Q19 51 42 51H54L62 63H68L78 42L83 45L80 65Q78 71 69 71H44Q33 60 19 65Z',teal)+
    line('M27 59H39',paper,3)+box(34,48,25,7,3,'#d47248')+
    path('M71 63Q85 50 96 64L96 67H72Z',teal)+box(73,38,13,10,4,gold)+
    '<g class="rider">'+path('M44 36Q35 41 42 50L54 51L62 58Q73 55 61 43Z','#fff2da')+
    '<g class="scarf">'+path('M43 41L18 29L19 35L13 36Q24 44 43 44Z','#fb6456')+'</g>'+
    group('translate(27 -1) scale(1.02)',cat)+
    path('M31 18C30 1 59 -5 70 12L72 16Q55 10 31 18Z',teal)+
    path('M43 15Q76 7 79 15L73 18Z',gold)+line('M39 9L47 6',paper,2.6)+
    line('M68 43H78')+path('M52 41L66 40Q74 43 67 48H55','#fff2da')+'</g></g>';
  // Client stickers share the same cocoa outlines as the applicant portraits.
  function client(skin,shirt,hair,detail){
    return path('M6 45Q6 33 24 33Q42 33 42 45Z',shirt)+path('M17 36L24 44L31 36',paper)+
      oval(24,23,17,16,skin,ink)+hair+oval(13,29,3,2,pink)+oval(35,29,3,2,pink)+
      [17,31].map(x=>oval(x,24,2,3,ink)+dot(x-.55,23,.75,'white')).join('')+
      line('M21 31Q24 34 27 31',ink,1.7)+detail;
  }
  a.lim=client('#ffce99',teal,path('M7 23Q2 10 15 7L12 16L9 22ZM41 23Q46 10 35 7L36 16Z','#e2d3c4')+
    path('M19 7L15 3Q21 1 24 6Q25 1 32 3L29 8','#e2d3c4'),
    oval(16,24,6,5,'none',ink,1.6)+oval(32,24,6,5,'none',ink,1.6)+line('M22 24H26',ink,2)+
    path('M24 29Q20 26 17 32L24 30L31 32Q28 26 24 29Z','#98654c',ink,1.2));
  a.mira=client('#f4ac72',gold,path('M24 3Q4 2 5 23L2 40L13 42L23 37Q1 30 12 18Q24 19 31 11Q47 29 19 39L33 45L45 39L43 21Q42 3 24 3Z','#9f80d9'),
    path('M35 33L38 36L42 35L41 40L36 41L33 37Z',gold,ink,1.6)+dot(37,38,1.4,pink));
  a.ravi=client('#c88358','#ed745c',path('M8 25Q-1 14 9 10Q9 4 17 6Q21 -1 28 5Q38 1 39 11Q47 12 40 24L34 15Q25 20 14 16Z','#473448'),
    path('M8 27L15 32L20 30L24 34L28 30L34 32L40 27Q38 40 24 40Q10 40 8 27Z','#473448',ink,1.5)+line('M21 33Q24 35 27 33',paper,1.8));
  const result=Object.fromEntries(Object.entries(a).map(([id,body])=>[id,frame(body)]));
  result.courier=frame(courier).replace('0 0 48 48','0 -3 105 92');
  return result;
})();
const pixel=(key,size=24)=>'<span class="pixel" style="--size:'+size+'px">'+sprites[key]+'</span>';
