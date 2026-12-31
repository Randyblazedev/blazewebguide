(function(){
  var app=document.getElementById('app');
  var tutorThreads={};
  var state={view:'home',level:null,lesson:null,content:null,openAuth:false};

  function hash(){
    return (location.hash||'#/home').replace(/^#\/?/,'').split('/');
  }
  function go(view,level,id){
    var path='#/'+view+(level?'/'+level:'')+(id?'/'+id:'');
    if(location.hash===path){render();return;}
    location.hash=path;
  }
  function parseRoute(){
    var p=hash(),view=p[0]||'home';
    state.view=view;state.level=p[1]||null;state.lesson=p[2]||null;
    if(['home','paths','level','lesson','profile','certificates','cert','verify','admin'].indexOf(view)===-1)state.view='home';
  }
  function render(){
    parseRoute();
    var v=state.view;
    if(state.openAuth){app.innerHTML=(v==='home'?Views.home():Views.shell('home','<b>Overview</b>','<div class="hero"></div>'))+Views.auth();bind();return;}
    var html;
    if(v==='home')html=Views.home();
    else if(v==='paths')html=Views.paths();
    else if(v==='level')html=Views.level(state.level||'beginner');
    else if(v==='lesson'){
      if(!state.content){app.innerHTML=Views.shell('lesson','<b>Loading</b>','<p style="color:var(--muted)">Loading lesson…</p>');return;}
      html=Views.lesson(state.level||'beginner',state.lesson||'',state.content);
    }
    else if(v==='profile')html=Views.profile();
    else if(v==='certificates')html=Views.certificates();
    else if(v==='cert')html=Views.cert(state.level||'beginner');
    else if(v==='verify'){
      var id=(location.search.match(/[?&]verify=([^&]+)/)||[])[1]||state.lesson;
      app.innerHTML=Views.verify(id,{valid:false});
      if(id)Store.verifyCert(decodeURIComponent(id),function(d){app.innerHTML=Views.verify(decodeURIComponent(id),d);bind();});
      bind();return;
    }
    else if(v==='admin')html=Store.isAdmin()?Views.admin():Views.profile();
    else html=Views.home();
    app.innerHTML=html;
    bind();
    if(v==='lesson')seedEditor();
  }
  function seedEditor(){
    var ta=document.getElementById('chal-editor'),frame=document.getElementById('chal-preview');
    if(!ta)return;
    var found=Store.findLesson(state.level,state.lesson);
    var seed='<!DOCTYPE html>\n<html>\n<head>\n  <meta charset="utf-8">\n  <title>My page</title>\n</head>\n<body>\n  <h1>Hello, world</h1>\n  <p>Start here and build your answer.</p>\n</body>\n</html>';
    if(state.content&&found&&state.content[state.lesson]&&state.content[state.lesson].codeExample)seed=state.content[state.lesson].codeExample;
    ta.value=seed;
    if(frame)frame.srcdoc=seed;
  }
  function feedback(ok,msg){
    var el=document.getElementById('chal-feedback');if(!el)return;
    el.className='feedback show '+(ok?'ok':'err');
    el.innerHTML=msg;
  }
  function submitChallenge(){
    var ta=document.getElementById('chal-editor');if(!ta)return;
    var code=ta.value.trim(),lower=code.toLowerCase();
    var hasTags=/<[a-z][\s\S]*>/i.test(code);
    var text=code.replace(/<[^>]*>/g,'').replace(/<!doctype[^>]*>/gi,'').trim();
    var structure=/<(!doctype|html|head|body|h1|p|div|section|main)/i.test(code);
    if(hasTags&&text.length>8&&structure){
      Store.completeLesson(state.level,state.lesson,code,function(){
        feedback(true,'✓ Challenge passed. Nice work.');
        var next=Store.nextLesson(state.level,state.lesson);
        setTimeout(function(){next?go('lesson',state.level,next):go('level',state.level);},900);
      });
    }else{
      feedback(false,'Not quite. Write real HTML with opening and closing tags, some visible text, and a proper page structure.');
    }
  }
  function tutorContext(){
    var found=state.view==='lesson'&&state.level&&state.lesson?Store.findLesson(state.level,state.lesson):null;
    return {key:found?state.level+'/'+state.lesson:'general',title:found?found.lesson.title:'Web development',challenge:found?(found.lesson.challenge||''):''};
  }
  function tutorThread(key){
    if(!tutorThreads[key])tutorThreads[key]={messages:[],pending:false};
    return tutorThreads[key];
  }
  function paintTutor(){
    var ctx=tutorContext(),thread=tutorThread(ctx.key);
    var label=document.getElementById('ai-context'),msgs=document.getElementById('ai-msgs');
    if(label)label.textContent=ctx.title;
    if(!msgs)return;
    msgs.replaceChildren();
    function line(type,text){
      var el=document.createElement('div');el.className='msg '+type;el.textContent=text;msgs.appendChild(el);
    }
    if(!thread.messages.length)line('bot','Ask for an explanation, a hint, or a quick quiz.');
    thread.messages.forEach(function(msg){line(msg.type,msg.text);});
    if(thread.pending)line('bot','Thinking…');
    msgs.scrollTop=msgs.scrollHeight;
  }
  function sendAI(){
    var input=document.getElementById('ai-input');if(!input)return;
    var question=input.value.trim(),ctx=tutorContext(),thread=tutorThread(ctx.key);
    if(!question||thread.pending)return;
    input.value='';
    thread.messages.push({type:'user',text:question});
    thread.pending=true;paintTutor();
    var history=thread.messages.slice(-6).map(function(m){return (m.type==='user'?'Learner':'Tutor')+': '+m.text;}).join('\n');
    var prompt='Lesson: '+ctx.title+'\nExercise: '+(ctx.challenge||'General questions')+'\nConversation:\n'+history+'\nRespond to the latest learner question. Explain clearly and offer a small next step.';
    Store.askTutor(prompt,function(reply){
      thread.pending=false;
      thread.messages.push({type:'bot',text:reply});
      if(thread.messages.length>30)thread.messages=thread.messages.slice(-30);
      if(tutorContext().key===ctx.key)paintTutor();
    });
  }
  function bind(){
    paintTutor();
    var reflection=document.getElementById('lesson-reflection');
    if(reflection&&state.view==='lesson'){
      var draftKey='bwg_reflection_'+state.level+'_'+state.lesson;
      try{reflection.value=localStorage.getItem(draftKey)||'';}catch(e){}
      reflection.addEventListener('input',function(){try{localStorage.setItem(draftKey,reflection.value);}catch(e){}});
    }
    document.querySelectorAll('[data-go]').forEach(function(el){
      el.addEventListener('click',function(e){
        if(el.hasAttribute('disabled')||el.dataset.locked)return;
        var v=el.dataset.go,l=el.dataset.level,id=el.dataset.id;
        if(v==='auth'){state.openAuth=true;render();return;}
        go(v,l,id);
      });
    });
    document.querySelectorAll('[data-action]').forEach(function(el){
      el.addEventListener('click',function(e){
        e.stopPropagation();
        var a=el.dataset.action;
        if(a==='toggle-module'){
          var body=el.parentElement.querySelector('.module-body');
          el.parentElement.classList.toggle('open');
          body.style.display=body.style.display==='none'?'block':'none';
        }
        else if(a==='chal-run'){
          var ta=document.getElementById('chal-editor'),f=document.getElementById('chal-preview');
          if(ta&&f)f.srcdoc=ta.value;
        }
        else if(a==='chal-reset')seedEditor();
        else if(a==='chal-submit')submitChallenge();
        else if(a==='mark-done'){
          Store.completeLesson(el.dataset.level,el.dataset.id,'',function(){render();});
        }
        else if(a==='lesson-jump'){
          var target=document.getElementById(el.dataset.target);
          if(target)target.scrollIntoView({behavior:'smooth',block:'start'});
        }
        else if(a==='ai-reflection'){
          var note=document.getElementById('lesson-reflection');
          document.getElementById('ai-panel').classList.add('open');
          document.getElementById('ai-input').value=note&&note.value.trim()?'Review my explanation and point out one thing to improve: '+note.value.trim():'Ask me a question to check my understanding of this lesson.';
          document.getElementById('ai-input').focus();
        }
        else if(a==='ai-help'){
          document.getElementById('ai-panel').classList.add('open');
          document.getElementById('ai-input').value='Give me a hint for this exercise without giving away the answer.';
          document.getElementById('ai-input').focus();
        }
        else if(a==='ai-starter'){
          document.getElementById('ai-input').value=el.dataset.prompt;sendAI();
        }
        else if(a==='ai-toggle')document.getElementById('ai-panel').classList.toggle('open');
        else if(a==='ai-close')document.getElementById('ai-panel').classList.remove('open');
        else if(a==='ai-send')sendAI();
        else if(a==='auth-close'){state.openAuth=false;render();}
        else if(a==='auth-submit'){
          var name=document.getElementById('auth-name').value.trim(),msg=document.getElementById('auth-msg');
          if(name.length<2){msg.textContent='Use at least 2 characters.';return;}
          msg.textContent='Saving…';
          Store.register(name,function(ok,err){
            if(ok){state.openAuth=false;render();}
            else msg.textContent=err||'Could not sign in.';
          });
        }
        else if(a==='sign-out'){Store.signOut();go('home');}
        else if(a==='copy-verify'){
          var link=location.origin+location.pathname+'?verify='+el.dataset.id;
          if(navigator.clipboard)navigator.clipboard.writeText(link).catch(function(){});
          el.textContent='Copied ✓';
        }
      });
    });
    var aiInput=document.getElementById('ai-input');
    if(aiInput)aiInput.addEventListener('keydown',function(e){if(e.key==='Enter')sendAI();});
  }
  window.addEventListener('hashchange',render);
  if(typeof CURRICULUM==='undefined'){
    app.innerHTML='<div style="padding:40px;color:var(--muted)">Loading curriculum…</div>';
    setTimeout(function(){location.reload();},600);
    return;
  }
  var verifyId=(location.search.match(/[?&]verify=([^&]+)/)||[])[1];
  if(verifyId){location.hash='#/verify/'+encodeURIComponent(verifyId);}
  Store.loadContent(function(content){state.content=content;render();});
})();