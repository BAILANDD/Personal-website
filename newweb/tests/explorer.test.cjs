const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
test('desktop explorer keeps Design and Operations open independently and preserves case history',()=>{
 const handlers={};
 const doc={querySelector:()=>({focus(){}})};
 const location={hash:'',pathname:'/index.html',search:''};let at=0;const entries=[{hash:'',state:null}];
 const history={state:null,replaceState(s){this.state=s;entries[at].state=s;},pushState(s,_,url){entries.splice(++at);location.hash=url.startsWith('#')?url:'';entries.push({hash:location.hash,state:s});this.state=s;},back(){travel(-1)},forward(){travel(1)}};
 function travel(d){at+=d;Object.assign(location,{hash:entries[at].hash});history.state=entries[at].state;handlers.popstate();handlers.hashchange();}
 const workspaces={};
 const window={createProjectWorkspace(options){
  const workspace={open:false,route:null,raises:0,options,save(){},raise(){this.raises++;},
   render(route,view){this.open=true;this.route=route;this.view=view;},hide(){this.open=false;}};
  workspaces[options.root]=workspace;
  return workspace;
 },addEventListener(n,f){handlers[n]=f;}};
 const context={window,document:doc,location,history,matchMedia:()=>({matches:false}),decodeURIComponent,URLSearchParams};
 vm.createContext(context);vm.runInContext(fs.readFileSync('newweb/projects.js','utf8'),context);vm.runInContext(fs.readFileSync('newweb/operations.js','utf8'),context);vm.runInContext(fs.readFileSync('newweb/explorer.js','utf8'),context);
 const {design,operations}=workspaces;
 window.openExplorer('Design');
 assert.equal(location.hash,'#design');assert.equal(design.open,true);assert.equal(operations.open,false);
 design.options.go('#design/tastoid?category=branding');
 assert.equal(design.route.id,'tastoid');
 window.openExplorer('Operations');
 assert.equal(design.open,true);assert.equal(operations.open,true);
 assert.equal(Object.keys(operations.options.projects).length,4);
 for(const id of Object.keys(operations.options.projects)){
  operations.options.go('#operations/'+id);
  assert.deepEqual([operations.route.id,operations.route.detail],[id,false]);
  operations.options.go('#operations/'+id+'?view=detail');
  assert.deepEqual([operations.route.id,operations.route.detail],[id,true]);
  const content=operations.options.detail(operations.options.projects[id]);
  assert.match(content,/Project Overview/);assert.match(content,/Gallery/);
 }
 history.back();assert.equal(operations.route.detail,false);
 history.forward();assert.equal(operations.route.detail,true);
 operations.options.close();
 assert.equal(location.hash,'#design/tastoid?category=branding');assert.equal(operations.open,false);assert.equal(design.open,true);
 history.back();assert.equal(operations.open,true);assert.equal(design.open,true);
 window.openExplorer('Design');assert.equal(operations.open,true);assert.equal(design.route.id,'tastoid');
 // A gallery launch must also switch presentation when the same project is already open.
 design.options.go('#design/tastoid');
 assert.equal(design.view.fromGallery,false);
 let focused=false;
 const card={dataset:{project:'tastoid'},isConnected:true,focus(options){focused=options.preventScroll;}};
 window.openExplorer('Design','tastoid',card);
 assert.equal(design.view.trigger,card);
 assert.equal(design.view.fromGallery,true);
 design.options.go('#design/laststop');
 assert.equal(design.view.fromGallery,true);
 design.options.close(card);
 assert.equal(focused,true);
 assert.equal(operations.open,true);
 history.back();
 assert.equal(design.view.fromGallery,true);
 history.back();history.back();
 assert.equal(design.view.fromGallery,false);
});
