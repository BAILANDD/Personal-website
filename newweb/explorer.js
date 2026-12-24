(() => {
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const operations=window.operationsViews(esc);
 let current='', currentIndex, index=0,maxIndex=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const makeWorkspace=(root,label,projects,detail)=>window.createProjectWorkspace({
  root,label,projects,detail,esc,reduced,go,close:source=>close(root,source)
 });
 const workspaces={
  design:makeWorkspace('design','Design',window.PORTFOLIO_PROJECTS),
  operations:makeWorkspace('operations','Operations',window.OPERATIONS_CASES,operations.detail)
 };
 let routes={};

 function parse(hash){
  const [address,query]=hash.slice(1).split('?');
  const [root,slug]=address.split('/');
  if(!['design','operations'].includes(root))return null;
  let id=slug||null;
  try{if(id)id=decodeURIComponent(id);}catch{ id=null; }
  return {root,id,detail:root==='operations' && Boolean(id) && new URLSearchParams(query).get('view')==='detail'};
 }
 function save(){
  Object.values(workspaces).forEach(workspace=>workspace.save());
 }
 function navigate(target, next, source){
  maxIndex=++index;
  const fromGallery=!!(next.design && (source?.dataset?.project || (!source && history.state?.fromGallery)));
  history.pushState({explorerIndex:index,explorerMaxIndex:maxIndex,desktopRoutes:next,fromGallery},
   '',target||location.pathname+location.search);
  render(source);
 }
 function go(target,source){
  const route=parse(target);
  if(!route)return;
  if(routes[route.root]===target && !source?.dataset?.project){
   workspaces[route.root].raise();
   document.title=workspaces[route.root].title;
   return;
  }
  save();
  navigate(target,{...routes,[route.root]:target},source);
 }
 window.openExplorer=(root,projectId,source)=>{
  const key=root.toLowerCase();
  const trigger=document.querySelector('.tile[data-page="'+root+'"]');
  if(projectId){go('#'+key+'/'+encodeURIComponent(projectId),source);return;}
  go(routes[key]||'#'+key,trigger);
 };
 function close(root,source){
  save();
  const next={...routes};
  delete next[root];
  navigate(next.design||next.operations||'',next);
  if(source?.isConnected){source.focus({preventScroll:true});return;}
  document.querySelector('.tile[data-page="'+(root==='design'?'Design':'Operations')+'"]')?.focus({preventScroll:true});
 }

 function render(source){
  const route=parse(location.hash);
  routes=route?{...history.state?.desktopRoutes,[route.root]:location.hash}:{};
  index=history.state?.explorerIndex??0;
  maxIndex=Math.max(index,maxIndex,history.state?.explorerMaxIndex??0);
  current=location.hash;
  currentIndex=index;
  for(const [root,workspace] of Object.entries(workspaces)){
   const workspaceRoute=parse(routes[root]||'');
   if(workspaceRoute)workspace.render(workspaceRoute,{
    trigger:root===route?.root?source:null,fromGallery:root==='design' && !!history.state?.fromGallery,canBack:index>0,canForward:index<maxIndex
   });
   else workspace.hide();
  }
  if(route)workspaces[route.root].raise();
  document.title=route?workspaces[route.root].title:'Zhuanz · Personal Space';
 }

 function restoreRoute(){
  if(location.hash===current && (history.state?.explorerIndex??0)===currentIndex)return;
  save();
  render();
 }
 window.addEventListener('popstate',restoreRoute);
 window.addEventListener('hashchange',restoreRoute);
 render();
})();
