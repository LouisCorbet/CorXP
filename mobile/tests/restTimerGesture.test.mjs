import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

// Render the real component across updates, with native UI and persistence boundaries stubbed.
function harness({width=360,height=800,position}={}){
  const slots=[],responders=[],saved=new Map(),calls=[];
  if(position)saved.set('rest-timer-position',position);
  const viewport={width,height};let cursor=0;
  const react={
    createElement:(type,props,...children)=>({type,props:{...props,children}}),
    useState:initial=>{const i=cursor++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;
      return [slots[i],v=>{slots[i]=typeof v==='function'?v(slots[i]):v}]},
    useRef:initial=>{const i=cursor++;if(!(i in slots))slots[i]={current:initial};return slots[i]},
    useEffect:()=>{}
  };
  const modules={
    react,
    'react-native':{View:'View',Text:'Text',Pressable:'Pressable',Alert:{alert:()=>{}},
      useWindowDimensions:()=>viewport,PanResponder:{create:handlers=>{responders.push(handlers);return {panHandlers:handlers}}}},
    '../data/draftStore':{loadDraft:key=>saved.get(key)??null,saveDraft:(key,value)=>saved.set(key,value)},
    '../services/restTimer':{ensureRestTimerPermissions:async()=>{},scheduleRestTimer:async deadline=>calls.push(deadline)}
  };
  const source=ts.transpileModule(fs.readFileSync(new URL('../src/components/RestTimer.tsx',import.meta.url),'utf8'),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.React,esModuleInterop:true}
  }).outputText;
  const exports={};
  vm.runInNewContext(source,{exports,require:name=>{assert.ok(modules[name],name);return modules[name]},Date});
  const render=(inline=false)=>{
    cursor=0;
    const timer=exports.useRestTimer();
    return exports.RestTimer({p:{card:'#fff',accent:'#345',text:'#123',raised:'#ddd',line:'#ccc'},timer,inline});
  };
  const activate=()=>{
    saved.set('rest-timer-deadline',Date.now()+60000);
    cursor=0;
    exports.useRestTimer().restore();
    const compact=render();
    compact.props.children[0].props.onPress();
    return render();
  };
  return {render,activate,responders,saved,calls,viewport};
}
const texts=node=>!node?[]:Array.isArray(node)?node.flatMap(texts):typeof node==='object'
  ?node.type==='Text'?node.props.children.flat():texts(node.props?.children):[];

test('le chrono reste sur une ligne de 40 px, sans texte explicatif',()=>{
  const h=harness();const tree=h.render(true);
  assert.equal(tree.props.style.width,'100%');assert.equal(tree.props.style.height,40);assert.equal(tree.props.style.flexDirection,'row');
  assert.deepEqual(texts(tree),['0:00','+1 min','+30 s','Reset']);
  assert.equal(tree.props.onMoveShouldSetPanResponderCapture,undefined);
  assert.equal(h.render(false),null);
});

test('un glissement sur la barre reste actif malgré les rafraîchissements et accroche le bord droit',()=>{
  const h=harness();h.activate();const responder=h.responders[0];
  assert.equal(responder.onMoveShouldSetPanResponderCapture({}, {dx:3,dy:2}),false);
  assert.equal(responder.onMoveShouldSetPanResponderCapture({}, {dx:15,dy:0}),true);
  responder.onPanResponderGrant();
  responder.onPanResponderMove({}, {dx:200,dy:150});
  h.render();h.render();
  assert.equal(h.responders.length,1);
  responder.onPanResponderRelease({}, {dx:200,dy:150});
  const compact=h.render(false);
  assert.equal(h.saved.get('rest-timer-position').edge,'right');
  assert.equal(compact.props.style.width,80);assert.equal(compact.props.style.height,40);
  assert.equal(compact.props.style.left,280);assert.deepEqual(texts(compact),['1:00']);
  assert.equal(responder.onMoveShouldSetPanResponderCapture({}, {dx:50,dy:0}),false);
  compact.props.children[0].props.onPress();
  assert.equal(h.render().props.style.width,310);
});

test('sur petit écran, les zones qui se chevauchent choisissent le bon bord',()=>{
  for(const [dx,edge] of [[100,'right'],[-100,'left']]){
    const h=harness({width:320});h.activate();const responder=h.responders[0];
    responder.onPanResponderGrant();responder.onPanResponderRelease({}, {dx,dy:0});
    assert.equal(h.saved.get('rest-timer-position').edge,edge);
  }
});

test('le geste lit la taille actuelle de l’écran et garde le chrono dans les limites',()=>{
  const h=harness();h.activate();const responder=h.responders[0];
  h.viewport.width=700;h.viewport.height=500;h.render();
  responder.onPanResponderGrant();responder.onPanResponderRelease({}, {dx:100,dy:1000});
  const tree=h.render();
  assert.equal(h.responders.length,1);assert.equal(tree.props.style.left,138);
  assert.equal(tree.props.style.top,425);assert.equal(h.saved.get('rest-timer-position').edge,null);
});

test('les boutons continuent de programmer et réinitialiser le minuteur après un simple toucher',async()=>{
  const h=harness();const tree=h.render(true);
  tree.props.children[1][0].props.onPress();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.calls.length,1);assert.ok(h.calls[0]>Date.now()+59000);
  const running=h.render(true);assert.deepEqual(texts(running),['1:00','+1 min','+30 s','Reset']);
  running.props.children[1][2].props.onPress();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.calls[1],null);assert.deepEqual(texts(h.render(true)),['0:00','+1 min','+30 s','Reset']);
});
