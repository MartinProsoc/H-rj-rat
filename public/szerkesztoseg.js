(function(){
'use strict';

const $=id=>document.getElementById(id);
function el(tag,cls,text){
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  if(text)node.textContent=text;
  return node;
}
const roles={
  admin:'Adminisztrátor',
  editor:'Szerkesztő',
  moderator:'Moderátor',
  editor_moderator:'Szerkesztő és moderátor'
};
const dateFormat=new Intl.DateTimeFormat('hu-HU',{dateStyle:'long',timeZone:'Europe/Budapest'});
const profilePath=id=>'/szerkesztoseg?tag='+encodeURIComponent(id);

function arrow(){
  const icon=el('span','hj-team-arrow','→');
  icon.setAttribute('aria-hidden','true');
  return icon;
}
function avatar(profile){
  const initials=profile.name.split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]).join('').toLocaleUpperCase('hu');
  const fallback=el('span','hj-team-avatar',initials);
  fallback.setAttribute('aria-hidden','true');
  if(!profile.photo)return fallback;
  const image=el('img','hj-team-avatar');
  image.alt='';
  image.src=profile.photo;
  image.addEventListener('error',()=>image.replaceWith(fallback),{once:true});
  return image;
}
function profileCopy(profile,heading){
  const copy=el('div','hj-team-copy');
  const name=el(heading?'h1':'strong',heading?'':'hj-team-name',profile.name);
  if(heading)name.id='teamName';
  copy.append(name,el(heading?'p':'span','hj-team-role',roles[profile.role]||'Munkatárs'));
  return copy;
}
function staffCard(profile){
  const item=el('li');
  const link=el('a','hj-team-person');
  link.href=profilePath(profile.id);
  link.append(avatar(profile),profileCopy(profile,false),arrow());
  item.append(link);
  return item;
}

function articleDate(article){
  const date=new Date(article.publishedAt||article.date+'T12:00:00Z');
  if(!Number.isFinite(date.getTime()))return null;
  const time=el('time',null,dateFormat.format(date));
  time.dateTime=article.publishedAt?date.toISOString():article.date;
  return time;
}
function story(article){
  const item=el('li');
  const link=el('a','hj-team-story');
  link.href='/hirek/'+encodeURIComponent(article.month)+'/egyedi-'+encodeURIComponent(article.id);
  const title=el('h3',null,article.name);
  title.id='team-story-'+article.id;
  link.setAttribute('aria-labelledby',title.id);
  if(article.image){
    const image=el('img','hj-team-thumbnail');
    image.alt='';
    image.loading='lazy';
    image.decoding='async';
    image.addEventListener('error',()=>image.remove(),{once:true});
    image.src='/api/news-image/'+encodeURIComponent(article.image);
    link.append(image);
  }
  const copy=el('div','hj-team-story-copy');
  const meta=el('div','hj-team-story-meta');
  const time=articleDate(article);
  if(article.category)meta.append(el('span','hj-team-topic',article.category));
  if(time)meta.append(time);
  if(meta.childElementCount)copy.append(meta);
  copy.append(title);
  if(article.excerpt)copy.append(el('p','hj-team-excerpt',article.excerpt));
  link.append(copy,arrow());
  item.append(link);
  return item;
}

async function load(){
  const tag=new URLSearchParams(location.search).get('tag');
  const status=$('teamStatus');
  $('teamDirectory').hidden=tag!==null;
  $('teamBack').hidden=tag===null;
  try{
    if(tag===null){
      const {team}=await HJ.api('/api/team');
      $('teamGrid').append(...team.map(staffCard));
      status.textContent=team.length?'':'Jelenleg nincs nyilvános munkatársi profil.';
      return;
    }
    if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(tag))throw new Error('Ez a munkatársi profil nem található.');
    const {profile,articles}=await HJ.api('/api/team/'+encodeURIComponent(tag));
    document.title=profile.name+' · Hírjárat';
    $('teamPerson').append(avatar(profile),profileCopy(profile,true));
    $('teamArticleCount').textContent=articles.length?articles.length.toLocaleString('hu-HU')+' cikk':'';
    $('teamArticles').append(...articles.map(story));
    $('teamEmpty').hidden=articles.length>0;
    $('teamDetail').hidden=false;
    status.textContent='';
  }catch(error){
    status.textContent=error.message;
  }
}
load();
})();
