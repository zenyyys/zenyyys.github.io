(() => {
  const find = selector => document.querySelector(selector);
  const tabs = [...document.querySelectorAll('.networks button')];
  const format = new Intl.DateTimeFormat('pl-PL',{day:'numeric',month:'short',year:'numeric'});
  const date = value => format.format(new Date(value));
  const tag = (name, text, cls) => {
    const node = document.createElement(name);
    if (text) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  };
  async function feed(file) {
    for (const root of ['https://raw.githubusercontent.com/zenyyys/zenyyys.github.io/feeds/', './data/']) {
      try {
        const response = await fetch(root + file + '.json', {signal:AbortSignal.timeout(6000), credentials:'omit'});
        if (response.ok) return await response.json();
      } catch {}
    }
    throw new Error('Kanał jest chwilowo niedostępny.');
  }
  const screen = find('.watch');
  const playlist = find('.playlist');
  const headline = find('.film-title');
  let chosen = null;
  function thumbnail(id, quality) {
    const img = new Image();
    img.alt = '';
    img.loading = 'lazy';
    img.src = 'https://i.ytimg.com/vi/' + id + '/' + quality + '.jpg';
    img.onerror = () => {img.onerror=null;img.src='assets/feather.webp'};
    return img;
  }
  function showFilm(item) {
    const {id,title} = item;
    chosen=item;
    headline.href='https://www.youtube.com/watch?v='+id;
    headline.textContent='Otwórz film w YouTube ↗';
    headline.setAttribute('aria-label','Otwórz w YouTube — '+title);
    const button=tag('button');
    button.setAttribute('aria-label','Odtwórz na stronie — '+title);
    button.append(thumbnail(id,'maxresdefault'),tag('span','▶','play'));
    screen.replaceChildren(button);
    for(const row of playlist.children) row.setAttribute('aria-pressed',row.dataset.video===id);
    button.onclick=()=>{
      const frame=tag('iframe');
      frame.title=title;
      frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.referrerPolicy='strict-origin-when-cross-origin';
      frame.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0&playsinline=1';
      screen.replaceChildren(frame);
    };
  }
  async function youtube() {
    try {
      const data=await feed('youtube');
      if(data.channel!=='UC1FQ9wwShbtecjkbpC9zQFQ') throw Error();
      const items=data.videos.filter(v=>/^[\w-]{11}$/.test(v.id)).slice(0,6);
      if(!items.length) throw Error();
      for(const item of items) {
        item.title=item.title.split(' #')[0].trim();
        const row=tag('button');
        const text=tag('span');
        text.append(tag('strong',item.title),tag('small',date(item.date)));
        row.append(thumbnail(item.id,'mqdefault'),text);
        row.dataset.video=item.id;
        row.onclick=()=>showFilm(item);
        playlist.append(row);
      }
      showFilm(items[0]);
    } catch { find('.screen').textContent='Filmy znajdziesz na kanale Historia na patyku.' }
  }

  async function github(){
    const list=find('.repos');
    try {
      const projects=await feed('github');
      for(const project of projects.slice(0,3)){
        if(!/^[a-zA-Z0-9._-]+$/.test(project.name)) continue;
        const link=tag('a');
        link.href='https://github.com/zenyyys/'+project.name;
        const name=tag('strong',project.name);
        name.append(tag('span','↗'));
        link.append(name,tag('p',project.description || 'Zobacz projekt w GitHubie'));
        const line=tag('div');
        line.append(tag('small',project.language || 'Repozytorium'),tag('small',date(project.pushed_at)));
        link.append(line);
        list.append(link);
      }
      if(!list.children.length) throw Error();
    } catch { list.textContent='Aktualne projekty znajdziesz na GitHubie.' }
  }

  const live=find('#live'), status=find('#on-air'), embed=find('#twitch-player');
  const broadcast=find('.broadcast');
  let script, player, pending=false, loadNumber=0;
  function twitchAPI(){
    if(!script) script=new Promise((resolve,reject)=>{
      const s=tag('script');
      s.src='https://player.twitch.tv/js/embed/v1.js';
      s.onload=()=>window.Twitch?.Player ? resolve(window.Twitch.Player) : reject();
      s.onerror=reject;
      document.head.append(s);
    });
    return script;
  }
  function clearPlayer(){
    loadNumber++;
    player=null;
    pending=false;
    embed.replaceChildren();
    status.textContent='';
    delete status.dataset.confirmed;
    status.classList.remove('online');
    broadcast.classList.remove('playing');
  }
  async function twitch(){
    if(live.hidden) return;
    if(broadcast.clientWidth < 400 || !location.hostname) {
      if(player || pending) clearPlayer();
      return;
    }
    if(player || pending) return;
    pending=true;
    const generation=++loadNumber;
    status.textContent='Łączenie…';
    setTimeout(()=>{
      if(generation===loadNumber && !broadcast.classList.contains('playing')) status.textContent='';
    },12000);
    try {
      const Player=await twitchAPI();
      if(generation!==loadNumber) return;
      player=new Player('twitch-player',{channel:'thezenyx',parent:[location.hostname],width:'100%',height:'100%',autoplay:false,muted:true});
      const update=(label,online=false)=>{
        if(generation!==loadNumber) return;
        status.textContent=label;
        status.classList.toggle('online',online);
        broadcast.classList.add('playing');
      };
      player.addEventListener(Player.READY,()=>{if(!status.dataset.confirmed) update('')});
      player.addEventListener(Player.ONLINE,()=>{if(generation===loadNumber){status.dataset.confirmed='yes';update('Na żywo',true)}});
      player.addEventListener(Player.OFFLINE,()=>{if(generation===loadNumber){status.dataset.confirmed='yes';update('Offline')}});
      const frame=embed.querySelector('iframe');
      if(frame) frame.title='TheZenyx na Twitchu';
    } catch { if(generation===loadNumber){script=null;clearPlayer()} }
  }
  new ResizeObserver(twitch).observe(broadcast);
  for(const tab of tabs) tab.onclick=()=>{
    if(tab.getAttribute('aria-pressed')==='true') return;
    if(screen.querySelector('iframe')) showFilm(chosen);
    clearPlayer();
    for(const item of tabs) {
      item.setAttribute('aria-pressed',item===tab);
      document.getElementById(item.getAttribute('aria-controls')).hidden=item!==tab;
    }
    if(!live.hidden) twitch();
  };
  youtube();
  github();
})();
