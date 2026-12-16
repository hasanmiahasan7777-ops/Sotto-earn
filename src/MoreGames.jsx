import React, { useEffect, useRef, useState } from 'react';
import { supabase } from './supabase.js';

// SottoEarn More Games: 100 games from GameMonetize (same source as Gamora site)
// Coin: 1 minute play = 1 coin via game_heartbeat (p_game = 'moregames')
const GAMES = [
  { t: "Capybara School Math Challenge", c: "Puzzle", img: "https://img.gamemonetize.com/wnnai2cljpgwfweyllaqlo9jxaqoa9d1/512x384.jpg", url: "https://html5.gamemonetize.co/wnnai2cljpgwfweyllaqlo9jxaqoa9d1/" },
  { t: "PENKI 2", c: "Arcade", img: "https://img.gamemonetize.com/53nzp9zg86kpxulsfjkfen9ogxm3z9t4/512x384.jpg", url: "https://html5.gamemonetize.co/53nzp9zg86kpxulsfjkfen9ogxm3z9t4/" },
  { t: "Merge Gun Shooting King", c: "Shooting", img: "https://img.gamemonetize.com/caqx4t87saic4zhtmct56tee7usieh7y/512x384.jpg", url: "https://html5.gamemonetize.co/caqx4t87saic4zhtmct56tee7usieh7y/" },
  { t: "Storm Legions", c: "Action", img: "https://img.gamemonetize.com/rk0ed35qltule0uslgi7ra5ultionniw/512x384.jpg", url: "https://html5.gamemonetize.co/rk0ed35qltule0uslgi7ra5ultionniw/" },
  { t: "Candy Tower Fall", c: "Kids", img: "https://img.gamemonetize.com/v239k9fibax75ue9t0ua5q26kfqj4ndd/512x384.jpg", url: "https://html5.gamemonetize.co/v239k9fibax75ue9t0ua5q26kfqj4ndd/" },
  { t: "Ants Daily Life", c: "Casual", img: "https://img.gamemonetize.com/qvijmz70zyigshiyd8kkymxm1jbqsuh3/512x384.jpg", url: "https://html5.gamemonetize.co/qvijmz70zyigshiyd8kkymxm1jbqsuh3/" },
  { t: "Road Crash Merge", c: "Racing", img: "https://img.gamemonetize.com/4rgng7w7ee6hos791qq4zy8l6435d3vy/512x384.jpg", url: "https://html5.gamemonetize.co/4rgng7w7ee6hos791qq4zy8l6435d3vy/" },
  { t: "Hush Maze: Horror Escape", c: "Adventure", img: "https://img.gamemonetize.com/yn02wfdvcqoncpqu5pm7izp55tnmmi3l/512x384.jpg", url: "https://html5.gamemonetize.co/yn02wfdvcqoncpqu5pm7izp55tnmmi3l/" },
  { t: "Block Strategy Puzzles", c: "Match 3", img: "https://img.gamemonetize.com/e1oyqj9i5qxc2g1gn5zpaz86dje6ijtt/512x384.jpg", url: "https://html5.gamemonetize.co/e1oyqj9i5qxc2g1gn5zpaz86dje6ijtt/" },
  { t: "3D Mini Tennis", c: "Sports", img: "https://img.gamemonetize.com/18gh8vzgkk1xhfy4y2t6c1vbifnaki1p/512x384.jpg", url: "https://html5.gamemonetize.co/18gh8vzgkk1xhfy4y2t6c1vbifnaki1p/" },
  { t: "Jelly Fruit", c: "Dress Up", img: "https://img.gamemonetize.com/jbf32ft76d8gl85pk2rehocu2etqmqk0/512x384.jpg", url: "https://html5.gamemonetize.co/jbf32ft76d8gl85pk2rehocu2etqmqk0/" },
  { t: "Kids Cooking Shop", c: "Cooking", img: "https://img.gamemonetize.com/d0cwijbpo6shcb1g47yi4p67n4474jst/512x384.jpg", url: "https://html5.gamemonetize.co/d0cwijbpo6shcb1g47yi4p67n4474jst/" },
  { t: "Clear the Snow", c: "Clicker", img: "https://img.gamemonetize.com/oszv4ilc8iiqwxgvxapicw1obau2h56d/512x384.jpg", url: "https://html5.gamemonetize.co/oszv4ilc8iiqwxgvxapicw1obau2h56d/" },
  { t: "Cat Sort: Kitten Rescue", c: "Puzzle", img: "https://img.gamemonetize.com/tlc9hpti5htbsd8txl9vhit1e5vea1lt/512x384.jpg", url: "https://html5.gamemonetize.co/tlc9hpti5htbsd8txl9vhit1e5vea1lt/" },
  { t: "Cat &amp; Dog: Rope Buddies", c: "Arcade", img: "https://img.gamemonetize.com/5pt3ytgdwxerjegxy97gr08d8z5ju9xu/512x384.jpg", url: "https://html5.gamemonetize.co/5pt3ytgdwxerjegxy97gr08d8z5ju9xu/" },
  { t: "Sky Strike: Alien Squadron", c: "Shooting", img: "https://img.gamemonetize.com/zmb2cfqfm8z9by9x7hs8vz6x15g6jj48/512x384.jpg", url: "https://html5.gamemonetize.co/zmb2cfqfm8z9by9x7hs8vz6x15g6jj48/" },
  { t: "Teleport Blade: Ninja Strike", c: "Action", img: "https://img.gamemonetize.com/imnoige3vyg79yslpzh8qhgayys9bh3y/512x384.jpg", url: "https://html5.gamemonetize.co/imnoige3vyg79yslpzh8qhgayys9bh3y/" },
  { t: "Number Jungle   Math game for kids", c: "Kids", img: "https://img.gamemonetize.com/ckgor1uxiy5z65fvf2pjltiiiokdpu48/512x384.jpg", url: "https://html5.gamemonetize.co/ckgor1uxiy5z65fvf2pjltiiiokdpu48/" },
  { t: "Age On A Bit of Life Simulator", c: "Casual", img: "https://img.gamemonetize.com/paxw62ga7qjvyvwzafhr8hrvwt05si7y/512x384.jpg", url: "https://html5.gamemonetize.co/paxw62ga7qjvyvwzafhr8hrvwt05si7y/" },
  { t: "Animals Go Kart 2", c: "Racing", img: "https://img.gamemonetize.com/5lvm7dgodoay2myw73rbj3bb882qn9pr/512x384.jpg", url: "https://html5.gamemonetize.co/5lvm7dgodoay2myw73rbj3bb882qn9pr/" },
  { t: "Arrow Rush Escape", c: "Adventure", img: "https://img.gamemonetize.com/w0oilqa4lre5zgabjjoj8zybd0i3rgh8/512x384.jpg", url: "https://html5.gamemonetize.co/w0oilqa4lre5zgabjjoj8zybd0i3rgh8/" },
  { t: "Candy Combo Trail", c: "Match 3", img: "https://img.gamemonetize.com/cuf9sbm2ydxugapz3fad91x2gqbazwhh/512x384.jpg", url: "https://html5.gamemonetize.co/cuf9sbm2ydxugapz3fad91x2gqbazwhh/" },
  { t: "Animals Kart", c: "Sports", img: "https://img.gamemonetize.com/7m7z4lgsu1psmos6cki8fkuqrqq18ivt/512x384.jpg", url: "https://html5.gamemonetize.co/7m7z4lgsu1psmos6cki8fkuqrqq18ivt/" },
  { t: "DIY Sticker Dream House", c: "Dress Up", img: "https://img.gamemonetize.com/n9079auerl5mbysiul8jgeyy8nkdha3u/512x384.jpg", url: "https://html5.gamemonetize.co/n9079auerl5mbysiul8jgeyy8nkdha3u/" },
  { t: "Monster Chef", c: "Cooking", img: "https://img.gamemonetize.com/bgdpkpt8yys7kbihrpzdr1ui5pwyl1jc/512x384.jpg", url: "https://html5.gamemonetize.co/bgdpkpt8yys7kbihrpzdr1ui5pwyl1jc/" },
  { t: "Sweepscraper", c: "Clicker", img: "https://img.gamemonetize.com/4yc3l0zmr92lr0x01nuker6p41ogdvys/512x384.jpg", url: "https://html5.gamemonetize.co/4yc3l0zmr92lr0x01nuker6p41ogdvys/" },
  { t: "Funny Walk", c: "Puzzle", img: "https://img.gamemonetize.com/tsaklkviefinart60asn2m30o1cbjpnp/512x384.jpg", url: "https://html5.gamemonetize.co/tsaklkviefinart60asn2m30o1cbjpnp/" },
  { t: "Glow Hop", c: "Arcade", img: "https://img.gamemonetize.com/f99cr50jac2mdo7ex4uv3fvim0uglxnw/512x384.jpg", url: "https://html5.gamemonetize.co/f99cr50jac2mdo7ex4uv3fvim0uglxnw/" },
  { t: "Zombie Charge", c: "Shooting", img: "https://img.gamemonetize.com/k7cxts5ki47hbl8j1x446lqm1lspq3ox/512x384.jpg", url: "https://html5.gamemonetize.co/k7cxts5ki47hbl8j1x446lqm1lspq3ox/" },
  { t: "Deadpack", c: "Action", img: "https://img.gamemonetize.com/isjhecxu9gcmj01nh58gmcftowcuatm4/512x384.jpg", url: "https://html5.gamemonetize.co/isjhecxu9gcmj01nh58gmcftowcuatm4/" },
  { t: "Parcel Pulse Toy Factory", c: "Kids", img: "https://img.gamemonetize.com/yfdj546g73behamptyfy3s92xvqpg3ne/512x384.jpg", url: "https://html5.gamemonetize.co/yfdj546g73behamptyfy3s92xvqpg3ne/" },
  { t: "Smash Yard", c: "Casual", img: "https://img.gamemonetize.com/40eh4ezzyojwexag8yzwf0t64iqfj944/512x384.jpg", url: "https://html5.gamemonetize.co/40eh4ezzyojwexag8yzwf0t64iqfj944/" },
  { t: "Mudslide Mayhem", c: "Racing", img: "https://img.gamemonetize.com/hmvvcwx1bhsfwbngx7efwbo4i17vr3r7/512x384.jpg", url: "https://html5.gamemonetize.co/hmvvcwx1bhsfwbngx7efwbo4i17vr3r7/" },
  { t: "Fin Freedom", c: "Adventure", img: "https://img.gamemonetize.com/o2f3e9bf9tuncyq8wscvwd97tzn6rfcd/512x384.jpg", url: "https://html5.gamemonetize.co/o2f3e9bf9tuncyq8wscvwd97tzn6rfcd/" },
  { t: "Colony Flow", c: "Match 3", img: "https://img.gamemonetize.com/7qdtf4cuegwu0yyoff2vrpporeb350ft/512x384.jpg", url: "https://html5.gamemonetize.co/7qdtf4cuegwu0yyoff2vrpporeb350ft/" },
  { t: "King Of Boxer", c: "Sports", img: "https://img.gamemonetize.com/bhqhuecc4aeqlti2mv8vqxp4oi36r0b9/512x384.jpg", url: "https://html5.gamemonetize.co/bhqhuecc4aeqlti2mv8vqxp4oi36r0b9/" },
  { t: "Bao Bazaar ASMR", c: "Dress Up", img: "https://img.gamemonetize.com/w70yqv3p4vu2djhkkiiws05eso0jtr80/512x384.jpg", url: "https://html5.gamemonetize.co/w70yqv3p4vu2djhkkiiws05eso0jtr80/" },
  { t: "Chips bakery simulator", c: "Cooking", img: "https://img.gamemonetize.com/fxnulzgmozp8rlcnf35nnqgr6k9wc6xt/512x384.jpg", url: "https://html5.gamemonetize.co/fxnulzgmozp8rlcnf35nnqgr6k9wc6xt/" },
  { t: "LorenMine", c: "Clicker", img: "https://img.gamemonetize.com/2jf9p5xxpnguwaxr62f3cs7gfbws731v/512x384.jpg", url: "https://html5.gamemonetize.co/2jf9p5xxpnguwaxr62f3cs7gfbws731v/" },
  { t: "Build It Up", c: "Puzzle", img: "https://img.gamemonetize.com/v2wz5xn46dzkd4c318r05imesjrj0ysu/512x384.jpg", url: "https://html5.gamemonetize.co/v2wz5xn46dzkd4c318r05imesjrj0ysu/" },
  { t: "Duckling Rush.io", c: "Arcade", img: "https://img.gamemonetize.com/vuj35pjyhr7b8cd85gk2f28p351exqwn/512x384.jpg", url: "https://html5.gamemonetize.co/vuj35pjyhr7b8cd85gk2f28p351exqwn/" },
  { t: "Zombie Surge", c: "Shooting", img: "https://img.gamemonetize.com/794f8br6oo2sm1mlpa0o2ovvwhrq3xhg/512x384.jpg", url: "https://html5.gamemonetize.co/794f8br6oo2sm1mlpa0o2ovvwhrq3xhg/" },
  { t: "Help Me: Brain Tricky Story", c: "Action", img: "https://img.gamemonetize.com/si3n3lq3re14z3920y9djp9syit0awit/512x384.jpg", url: "https://html5.gamemonetize.co/si3n3lq3re14z3920y9djp9syit0awit/" },
  { t: "Halloween Hand Care", c: "Kids", img: "https://img.gamemonetize.com/bozgguzm2ejqv60gsm0t4kstwe80hclc/512x384.jpg", url: "https://html5.gamemonetize.co/bozgguzm2ejqv60gsm0t4kstwe80hclc/" },
  { t: "Crush Yard Tycoon", c: "Casual", img: "https://img.gamemonetize.com/sf271vzoj4z4ob0u3mutddq1efuyh9ie/512x384.jpg", url: "https://html5.gamemonetize.co/sf271vzoj4z4ob0u3mutddq1efuyh9ie/" },
  { t: "Extreme Buggy Rush", c: "Racing", img: "https://img.gamemonetize.com/kkme33zpb3ryl3zlszpu0c0d55je6brh/512x384.jpg", url: "https://html5.gamemonetize.co/kkme33zpb3ryl3zlszpu0c0d55je6brh/" },
  { t: "Crazy Cart", c: "Adventure", img: "https://img.gamemonetize.com/86mboqa4elofmu8yp5zb2joi7z7w360p/512x384.jpg", url: "https://html5.gamemonetize.co/86mboqa4elofmu8yp5zb2joi7z7w360p/" },
  { t: "Cute Aquarium: Triple Match", c: "Match 3", img: "https://img.gamemonetize.com/imtb6h7s5fuaws4wsw6suu40vtfjeppz/512x384.jpg", url: "https://html5.gamemonetize.co/imtb6h7s5fuaws4wsw6suu40vtfjeppz/" },
  { t: "Netherton Volleyball", c: "Sports", img: "https://img.gamemonetize.com/9kuz4crhnv4b36fvv51j5jg3n90f0nvn/512x384.jpg", url: "https://html5.gamemonetize.co/9kuz4crhnv4b36fvv51j5jg3n90f0nvn/" },
  { t: "Strike a Pose", c: "Dress Up", img: "https://img.gamemonetize.com/wvi0r7huelq489srpaz1na0telfw3x9k/512x384.jpg", url: "https://html5.gamemonetize.co/wvi0r7huelq489srpaz1na0telfw3x9k/" },
  { t: "Cat Boba Tea: Food ASMR Master", c: "Cooking", img: "https://img.gamemonetize.com/sldjwgnba1l3u2iayln78ywc6ix1xfho/512x384.jpg", url: "https://html5.gamemonetize.co/sldjwgnba1l3u2iayln78ywc6ix1xfho/" },
  { t: "BOARDING", c: "Clicker", img: "https://img.gamemonetize.com/qoje6ce01y91ypnx6mlr3dseoijd9b09/512x384.jpg", url: "https://html5.gamemonetize.co/qoje6ce01y91ypnx6mlr3dseoijd9b09/" },
  { t: "Off the Tracks", c: "Puzzle", img: "https://img.gamemonetize.com/gwinsgqnmdjlgf92kcsxi8h049mwi2zr/512x384.jpg", url: "https://html5.gamemonetize.co/gwinsgqnmdjlgf92kcsxi8h049mwi2zr/" },
  { t: "Double Boy Jump", c: "Arcade", img: "https://img.gamemonetize.com/htv574y927omensue8mm49juebyan7z1/512x384.jpg", url: "https://html5.gamemonetize.co/htv574y927omensue8mm49juebyan7z1/" },
  { t: "blockcraft sniper", c: "Shooting", img: "https://img.gamemonetize.com/dt9r4j50m6ri1mvjv9udawk63vkvhv1k/512x384.jpg", url: "https://html5.gamemonetize.co/dt9r4j50m6ri1mvjv9udawk63vkvhv1k/" },
  { t: "Crash Core", c: "Action", img: "https://img.gamemonetize.com/7g7sotgq7i75vbhvyx31q9hnns00zp4d/512x384.jpg", url: "https://html5.gamemonetize.co/7g7sotgq7i75vbhvyx31q9hnns00zp4d/" },
  { t: "Trick Or Treat Candy Carnival", c: "Kids", img: "https://img.gamemonetize.com/xsnwvh21wyptpcxi757n0ji1w1h6n8zt/512x384.jpg", url: "https://html5.gamemonetize.co/xsnwvh21wyptpcxi757n0ji1w1h6n8zt/" },
  { t: "+1 Speed Keyboard Escape", c: "Casual", img: "https://img.gamemonetize.com/31pv20ha1r1cl1vby6cbwb3odkbl8xak/512x384.jpg", url: "https://html5.gamemonetize.co/31pv20ha1r1cl1vby6cbwb3odkbl8xak/" },
  { t: "Highway Rush Overtake Racing", c: "Racing", img: "https://img.gamemonetize.com/5v564h21cqhx4hah34s22a686mxzvg13/512x384.jpg", url: "https://html5.gamemonetize.co/5v564h21cqhx4hah34s22a686mxzvg13/" },
  { t: "Bus Jam   Sort Escape", c: "Adventure", img: "https://img.gamemonetize.com/1xkx2sekpq9i99f7ek5tsj57tb0g0hs3/512x384.jpg", url: "https://html5.gamemonetize.co/1xkx2sekpq9i99f7ek5tsj57tb0g0hs3/" },
  { t: "Ring Clash", c: "Match 3", img: "https://img.gamemonetize.com/65rr7hqpmjplyhfnf2pk5afptdkh1axh/512x384.jpg", url: "https://html5.gamemonetize.co/65rr7hqpmjplyhfnf2pk5afptdkh1axh/" },
  { t: "Bloxy Soccer Challenge", c: "Sports", img: "https://img.gamemonetize.com/jn809mn4qajns2u3qaovf3ko2ozyzdjg/512x384.jpg", url: "https://html5.gamemonetize.co/jn809mn4qajns2u3qaovf3ko2ozyzdjg/" },
  { t: "Easy Halloween Coloring Quest", c: "Dress Up", img: "https://img.gamemonetize.com/uflixoblv06nx030t7bdk8v99v1e7bfa/512x384.jpg", url: "https://html5.gamemonetize.co/uflixoblv06nx030t7bdk8v99v1e7bfa/" },
  { t: "a survival legend", c: "Cooking", img: "https://img.gamemonetize.com/r2h0vobvk4ih705otem8f4vb2v58hf2r/512x384.jpg", url: "https://html5.gamemonetize.co/r2h0vobvk4ih705otem8f4vb2v58hf2r/" },
  { t: "Jelly Factory", c: "Clicker", img: "https://img.gamemonetize.com/m5bydiv3gtqs7zw8oqk53we7nnyi7l62/512x384.jpg", url: "https://html5.gamemonetize.co/m5bydiv3gtqs7zw8oqk53we7nnyi7l62/" },
  { t: "Pattern Mover", c: "Puzzle", img: "https://img.gamemonetize.com/81ipr0bacsnxujl6jms4ojd3bsgt29oq/512x384.jpg", url: "https://html5.gamemonetize.co/81ipr0bacsnxujl6jms4ojd3bsgt29oq/" },
  { t: "Elemental Barrage", c: "Arcade", img: "https://img.gamemonetize.com/khneo8mnfzpm7fmxwr70or0tieye6uyu/512x384.jpg", url: "https://html5.gamemonetize.co/khneo8mnfzpm7fmxwr70or0tieye6uyu/" },
  { t: "Ashgate Outbreak", c: "Shooting", img: "https://img.gamemonetize.com/518h6t1brw8or0oxyo6snzl2lfjejpnk/512x384.jpg", url: "https://html5.gamemonetize.co/518h6t1brw8or0oxyo6snzl2lfjejpnk/" },
  { t: "Kick the Zombie: Ragdoll Sandbox", c: "Action", img: "https://img.gamemonetize.com/thc5u1mml88ak50zkb2atfzxc127itzr/512x384.jpg", url: "https://html5.gamemonetize.co/thc5u1mml88ak50zkb2atfzxc127itzr/" },
  { t: "Halloween Dentist For Kids 2", c: "Kids", img: "https://img.gamemonetize.com/4jczt1e19q5etdr3uq7xqt4tqwmtqpbq/512x384.jpg", url: "https://html5.gamemonetize.co/4jczt1e19q5etdr3uq7xqt4tqwmtqpbq/" },
  { t: "Merge Cars: Defense", c: "Casual", img: "https://img.gamemonetize.com/djd525t0z6gaquqynbvna1wpdmn5mgch/512x384.jpg", url: "https://html5.gamemonetize.co/djd525t0z6gaquqynbvna1wpdmn5mgch/" },
  { t: "Apex Race", c: "Racing", img: "https://img.gamemonetize.com/578rzr86ubi83wjxmquadx868c88jqi7/512x384.jpg", url: "https://html5.gamemonetize.co/578rzr86ubi83wjxmquadx868c88jqi7/" },
  { t: "Block Drop Escape Puzzle", c: "Adventure", img: "https://img.gamemonetize.com/zef4dbx833cpmmgfswkva8eaj811jfym/512x384.jpg", url: "https://html5.gamemonetize.co/zef4dbx833cpmmgfswkva8eaj811jfym/" },
  { t: "Ocean Land Fish Game", c: "Match 3", img: "https://img.gamemonetize.com/yw4bxe2ljn6iuwuyrl9ienyjmp1u9w2d/512x384.jpg", url: "https://html5.gamemonetize.co/yw4bxe2ljn6iuwuyrl9ienyjmp1u9w2d/" },
  { t: "Low Poly Hoops", c: "Sports", img: "https://img.gamemonetize.com/uhskcngnes5zxgmvwk87lwit42x1ftxj/512x384.jpg", url: "https://html5.gamemonetize.co/uhskcngnes5zxgmvwk87lwit42x1ftxj/" },
  { t: "Funny Throat Surgery 2", c: "Dress Up", img: "https://img.gamemonetize.com/jb9n6j512whcxy8gzq1wxmrfv92qq7fa/512x384.jpg", url: "https://html5.gamemonetize.co/jb9n6j512whcxy8gzq1wxmrfv92qq7fa/" },
  { t: "DDZombiesComing", c: "Cooking", img: "https://img.gamemonetize.com/g3r0bpki3v8gh1y1p5liyfc1kdjd5udz/512x384.jpg", url: "https://html5.gamemonetize.co/g3r0bpki3v8gh1y1p5liyfc1kdjd5udz/" },
  { t: "Lunar Scrub", c: "Clicker", img: "https://img.gamemonetize.com/cj7pqr02rz4krrlsx5i1hcx3geuq0r53/512x384.jpg", url: "https://html5.gamemonetize.co/cj7pqr02rz4krrlsx5i1hcx3geuq0r53/" },
  { t: "Jelly Vortex 3D", c: "Puzzle", img: "https://img.gamemonetize.com/pex9kjqp1igfkttn2o96jk7gwl2h11gg/512x384.jpg", url: "https://html5.gamemonetize.co/pex9kjqp1igfkttn2o96jk7gwl2h11gg/" },
  { t: "Arms Race", c: "Arcade", img: "https://img.gamemonetize.com/dphh4xkagsd1zby9ymlrnviidy12q1d7/512x384.jpg", url: "https://html5.gamemonetize.co/dphh4xkagsd1zby9ymlrnviidy12q1d7/" },
  { t: "Bullet Toon", c: "Shooting", img: "https://img.gamemonetize.com/vpuj7y6y3okq2m47xoumx7oiofuavta8/512x384.jpg", url: "https://html5.gamemonetize.co/vpuj7y6y3okq2m47xoumx7oiofuavta8/" },
  { t: "Poppy Playtime: Impostor Hunt", c: "Action", img: "https://img.gamemonetize.com/d1x6zghw101i8xseb4f4vqe3zpxzgggz/512x384.jpg", url: "https://html5.gamemonetize.co/d1x6zghw101i8xseb4f4vqe3zpxzgggz/" },
  { t: "Meow Sudoku", c: "Kids", img: "https://img.gamemonetize.com/xfq00jtcho9xu8ks7k0lkennwqaq3jte/512x384.jpg", url: "https://html5.gamemonetize.co/xfq00jtcho9xu8ks7k0lkennwqaq3jte/" },
  { t: "Square Fling", c: "Casual", img: "https://img.gamemonetize.com/lslo22hs4fnhiks9hhpf4l2djlgasqke/512x384.jpg", url: "https://html5.gamemonetize.co/lslo22hs4fnhiks9hhpf4l2djlgasqke/" },
  { t: "Gangster Lion: Crime City", c: "Racing", img: "https://img.gamemonetize.com/v582ukeh9e18op2e1531k5ccj9hftcns/512x384.jpg", url: "https://html5.gamemonetize.co/v582ukeh9e18op2e1531k5ccj9hftcns/" },
  { t: "city disaster simulator", c: "Adventure", img: "https://img.gamemonetize.com/1ugrpngiusww0ka58brmhv6dqn008phi/512x384.jpg", url: "https://html5.gamemonetize.co/1ugrpngiusww0ka58brmhv6dqn008phi/" },
  { t: "Girl Crush Escape", c: "Match 3", img: "https://img.gamemonetize.com/48fw192udyyypjrn16ur4xlcpqn9wck8/512x384.jpg", url: "https://html5.gamemonetize.co/48fw192udyyypjrn16ur4xlcpqn9wck8/" },
  { t: "YT Merge", c: "Sports", img: "https://img.gamemonetize.com/9269k9m7bht8vsec1cpuf5wwln4ihfd0/512x384.jpg", url: "https://html5.gamemonetize.co/9269k9m7bht8vsec1cpuf5wwln4ihfd0/" },
  { t: "My Dream Salon", c: "Dress Up", img: "https://img.gamemonetize.com/mewd9rbeh84gxk638tous7xu8ezzpe8k/512x384.jpg", url: "https://html5.gamemonetize.co/mewd9rbeh84gxk638tous7xu8ezzpe8k/" },
  { t: "Zoo Restaurant", c: "Cooking", img: "https://img.gamemonetize.com/r0snbsgle13bzsd3puqcgns98lzooz9u/512x384.jpg", url: "https://html5.gamemonetize.co/r0snbsgle13bzsd3puqcgns98lzooz9u/" },
  { t: "Mirage Stop", c: "Clicker", img: "https://img.gamemonetize.com/gpid0d6ibs366a3p1ymmjl50vtdltp3x/512x384.jpg", url: "https://html5.gamemonetize.co/gpid0d6ibs366a3p1ymmjl50vtdltp3x/" },
  { t: "Save the Pets", c: "Puzzle", img: "https://img.gamemonetize.com/r24jzargiki5u4t9a8e5pubeyfxvar59/512x384.jpg", url: "https://html5.gamemonetize.co/r24jzargiki5u4t9a8e5pubeyfxvar59/" },
  { t: "Mathematics Frenzy", c: "Arcade", img: "https://img.gamemonetize.com/4ozu4vugt5gyl8kmllv5kpaw5lrq5n1p/512x384.jpg", url: "https://html5.gamemonetize.co/4ozu4vugt5gyl8kmllv5kpaw5lrq5n1p/" },
  { t: "Mini Gunner : Arena Action", c: "Shooting", img: "https://img.gamemonetize.com/tog7tb14299bgbljqt7yf743ybdfld7f/512x384.jpg", url: "https://html5.gamemonetize.co/tog7tb14299bgbljqt7yf743ybdfld7f/" },
  { t: "Skibidi Vent Jumper", c: "Action", img: "https://img.gamemonetize.com/ngvzpif8dvzq12mkj1iqrzsfy519tzu2/512x384.jpg", url: "https://html5.gamemonetize.co/ngvzpif8dvzq12mkj1iqrzsfy519tzu2/" },
  { t: "Little Dentist For Kids 3", c: "Kids", img: "https://img.gamemonetize.com/om0a8jef9aeatsdk8t40c41bnhfprz6n/512x384.jpg", url: "https://html5.gamemonetize.co/om0a8jef9aeatsdk8t40c41bnhfprz6n/" },
  { t: "Jumpy Rabbits", c: "Casual", img: "https://img.gamemonetize.com/k7k78iql0afx62m9bqo8sjk9dv8b2t5c/512x384.jpg", url: "https://html5.gamemonetize.co/k7k78iql0afx62m9bqo8sjk9dv8b2t5c/" },
  { t: "Rally Riot 08", c: "Racing", img: "https://img.gamemonetize.com/6ilv1ocfng8rhcv46dmlnvqxob2pwwss/512x384.jpg", url: "https://html5.gamemonetize.co/6ilv1ocfng8rhcv46dmlnvqxob2pwwss/" },
  { t: "SUNLEAF", c: "Adventure", img: "https://img.gamemonetize.com/veg2f874uzu82mvtikks8arw746amvwa/512x384.jpg", url: "https://html5.gamemonetize.co/veg2f874uzu82mvtikks8arw746amvwa/" },
  { t: "Boo Chains", c: "Match 3", img: "https://img.gamemonetize.com/meb1p0ebehdlwx4821lxmd1rxqfpxixv/512x384.jpg", url: "https://html5.gamemonetize.co/meb1p0ebehdlwx4821lxmd1rxqfpxixv/" },
];
const CATS = ['সব', ...Array.from(new Set(GAMES.map(g => g.c)))];

export default function MoreGames({ onExit }) {
  const [cat, setCat] = useState('সব');
  const [search, setSearch] = useState('');
  const [playing, setPlaying] = useState(null);
  const [coins, setCoins] = useState(0);
  const startRef = useRef(0);

  // Coin heartbeat while a game is open: every 30s, score = seconds played
  useEffect(() => {
    if (!playing) return;
    startRef.current = Date.now();
    const id = setInterval(async () => {
      if (document.hidden) return;
      const secs = Math.floor((Date.now() - startRef.current) / 1000);
      try {
        const { data } = await supabase.rpc('game_heartbeat', { p_game: 'moregames', p_score: secs });
        if (data && data.credited) setCoins(c => c + data.credited);
      } catch (e) { console.error(e); }
    }, 30000);
    return () => clearInterval(id);
  }, [playing]);

  const list = GAMES.filter(g =>
    (cat === 'সব' || g.c === cat) &&
    g.t.toLowerCase().includes(search.trim().toLowerCase())
  );

  if (playing) {
    return (
      <div style={{ position: 'fixed', inset: 0, background: '#06281c', zIndex: 9999, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', color: '#fff' }}>
          <button onClick={() => { if (document.exitFullscreen) document.exitFullscreen().catch(() => {}); setPlaying(null); }} style={{ background: '#0a7a4b', color: '#fff', border: 'none', borderRadius: 10, padding: '8px 14px', fontWeight: 700 }}>← ফিরুন</button>
          <strong style={{ flex: 1, fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{playing.t}</strong>
          <span style={{ background: '#f5b301', color: '#333', borderRadius: 999, padding: '4px 12px', fontWeight: 800 }}>🪙 +{coins}</span>
        </div>
        <iframe
          src={playing.url}
          title={playing.t}
          style={{ flex: 1, width: '100%', border: 'none', background: '#000' }}
          allow="autoplay; fullscreen; gamepad"
          allowFullScreen
          scrolling="no"
        />
        <p style={{ color: '#bfe9d4', textAlign: 'center', margin: '8px 0', fontSize: 13 }}>🪙 ১ মিনিট খেললে ১ কয়েন পাবেন</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '12px 4px 90px' }}>
      <div style={{ background: 'linear-gradient(135deg,#043d26,#065f3a 55%,#0aa15f)', borderRadius: 22, padding: '22px 18px', color: '#fff', border: '2px solid #f5b301', boxShadow: '0 10px 28px rgba(6,95,58,.35)', marginBottom: 14 }}>
        <div style={{ fontSize: 12, letterSpacing: 3, fontWeight: 800, color: '#ffd54d' }}>🏆 PREMIUM • 100 GAMES</div>
        <h2 style={{ margin: '6px 0', fontSize: 30, color: '#ffffff', textShadow: '0 2px 10px rgba(0,0,0,.35)' }}>১০০টি প্রিমিয়াম গেম!</h2>
        <p style={{ margin: 0, color: '#ffe9a8', fontWeight: 700, fontSize: 16 }}>🪙 ১ মিনিট গেম খেললে ১ কয়েন</p>
      </div>
      <input
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="🔍 গেম খুঁজুন..."
        style={{ width: '100%', boxSizing: 'border-box', padding: '12px 14px', borderRadius: 14, border: '1px solid #cfe8da', fontSize: 15, marginBottom: 10 }}
      />
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 10 }}>
        {CATS.map(c => (
          <button key={c} onClick={() => setCat(c)} style={{
            whiteSpace: 'nowrap', border: 'none', borderRadius: 999, padding: '8px 16px', fontWeight: 700,
            background: cat === c ? '#0a7a4b' : '#e4f4ec', color: cat === c ? '#fff' : '#065f3a'
          }}>{c}</button>
        ))}
      </div>
      <p style={{ color: '#065f3a', fontWeight: 700 }}>{list.length}টি গেম</p>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {list.map(g => (
          <div key={g.url} style={{ background: '#fff', borderRadius: 18, overflow: 'hidden', boxShadow: '0 4px 14px rgba(0,0,0,.08)' }}>
            <img src={g.img} alt={g.t} loading="lazy" style={{ width: '100%', height: 110, objectFit: 'cover', display: 'block' }} />
            <div style={{ padding: '10px 12px 12px' }}>
              <div style={{ fontSize: 11, color: '#0a7a4b', fontWeight: 800 }}>{g.c.toUpperCase()}</div>
              <h3 style={{ margin: '4px 0 10px', fontSize: 15, minHeight: 36 }}>{g.t}</h3>
              <button onClick={() => { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); setPlaying(g); }} style={{ width: '100%', background: 'linear-gradient(135deg,#f5b301,#ff8a00)', color: '#fff', textShadow: '0 1px 4px rgba(0,0,0,.3)', boxShadow: '0 6px 16px rgba(245,179,1,.45)', border: 'none', borderRadius: 12, padding: '11px 0', fontWeight: 800, fontSize: 15 }}>▶️ খেলুন</button>
            </div>
          </div>
        ))}
      </div>
      {list.length === 0 && <p style={{ textAlign: 'center', color: '#666' }}>কোনো গেম পাওয়া যায়নি।</p>}
    </div>
  );
}
